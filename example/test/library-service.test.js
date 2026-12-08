// Service tests for specs/001-lend-and-return-books.
// Each `describe` maps to one acceptance criterion (AC-n) of the spec.
const cds = require('@sap/cds')

const { GET, POST, PATCH, DELETE, expect } = cds.test(__dirname + '/..')

const BOOK = {
  PRIDE: 'b0000000-0000-4000-8000-000000000001', // 2 copies, 2 available
  FRANKENSTEIN: 'b0000000-0000-4000-8000-000000000002', // 1 copy, lent out
  MOBY_DICK: 'b0000000-0000-4000-8000-000000000003', // 1 copy, 1 available
  TIME_MACHINE: 'b0000000-0000-4000-8000-000000000004'
}
const MEMBER = {
  ADA: 'a0000000-0000-4000-8000-000000000001', // maxLoans 2, no open loans
  ALAN: 'a0000000-0000-4000-8000-000000000002', // maxLoans 3, no open loans
  GRACE: 'a0000000-0000-4000-8000-000000000003' // maxLoans 1, one overdue loan
}
const LOAN = {
  GRACE_OVERDUE: 'c0000000-0000-4000-8000-000000000001',
  ALAN_RETURNED: 'c0000000-0000-4000-8000-000000000002'
}

const api = '/odata/v4/library'
const lend = (book_ID, member_ID, headers) =>
  POST(`${api}/Loans`, { book_ID, member_ID }, headers && { headers })
const returnBook = loanID => POST(`${api}/Loans(${loanID})/LibraryService.returnBook`, {})
const availableOf = async bookID => (await GET(`${api}/Books(${bookID})`)).data.available

/** Runs `request`, expects it to fail, and returns `{ status, message }`. */
async function failure(request) {
  try {
    await request
  } catch (err) {
    return { status: err.response?.status ?? err.status, message: err.response?.data?.error?.message }
  }
  throw new Error('Expected the request to fail, but it succeeded')
}

describe('LibraryService', () => {
  beforeEach(async () => {
    await cds.test.data.reset()
  })

  describe('AC-1: lend an available book', () => {
    it('creates an open loan due in 14 days and takes one copy off the shelf', async () => {
      const { status, data: loan } = await lend(BOOK.PRIDE, MEMBER.ADA)

      expect(status).to.equal(201)
      expect(loan.returnedAt).to.equal(null)
      const days = (Date.parse(loan.dueDate) - Date.parse(loan.loanDate)) / 86_400_000
      expect(days).to.equal(14)
      expect(await availableOf(BOOK.PRIDE)).to.equal(1)
    })

    it('ignores client-supplied dates', async () => {
      const { data: loan } = await POST(`${api}/Loans`, {
        book_ID: BOOK.PRIDE,
        member_ID: MEMBER.ADA,
        dueDate: '2999-12-31'
      })
      expect(loan.dueDate).to.not.equal('2999-12-31')
    })
  })

  describe('AC-2: no copy available', () => {
    it('rejects with 409 and leaves stock unchanged', async () => {
      const { status, message } = await failure(lend(BOOK.FRANKENSTEIN, MEMBER.ADA))

      expect(status).to.equal(409)
      expect(message).to.match(/No copy of this book is available/)
      expect(await availableOf(BOOK.FRANKENSTEIN)).to.equal(0)
    })

    it('lets only one of two simultaneous requests take the last copy', async () => {
      const results = await Promise.allSettled([
        lend(BOOK.MOBY_DICK, MEMBER.ADA),
        lend(BOOK.MOBY_DICK, MEMBER.ALAN)
      ])

      expect(results.filter(r => r.status === 'fulfilled')).to.have.length(1)
      expect(await availableOf(BOOK.MOBY_DICK)).to.equal(0)
    })
  })

  describe('AC-3: member loan limit', () => {
    it('rejects with 409 when the member already holds maxLoans open loans', async () => {
      const { status, message } = await failure(lend(BOOK.PRIDE, MEMBER.GRACE))

      expect(status).to.equal(409)
      expect(message).to.match(/already has 1 open loans/)
      expect(await availableOf(BOOK.PRIDE)).to.equal(2)
    })

    it('does not count returned loans towards the limit', async () => {
      await lend(BOOK.PRIDE, MEMBER.ADA)
      const { data: second } = await lend(BOOK.TIME_MACHINE, MEMBER.ADA)
      await returnBook(second.ID)

      const { status } = await lend(BOOK.TIME_MACHINE, MEMBER.ADA)
      expect(status).to.equal(201)
    })
  })

  describe('AC-4: return a book', () => {
    it('closes the loan and puts the copy back', async () => {
      const { data: loan } = await returnBook(LOAN.GRACE_OVERDUE)

      expect(loan.returnedAt).to.be.a('string')
      expect(await availableOf(BOOK.FRANKENSTEIN)).to.equal(1)
    })

    it('rejects a second return with 409', async () => {
      const { status, message } = await failure(returnBook(LOAN.ALAN_RETURNED))

      expect(status).to.equal(409)
      expect(message).to.match(/already been returned/)
    })
  })

  describe('AC-5: overdue flag', () => {
    it('flags open loans past their due date, not returned or current ones', async () => {
      const { data: fresh } = await lend(BOOK.PRIDE, MEMBER.ADA)
      const { data } = await GET(`${api}/Loans?$select=ID,dueDate,returnedAt,isOverdue`)
      const flag = id => data.value.find(l => l.ID === id).isOverdue

      expect(flag(LOAN.GRACE_OVERDUE)).to.equal(true)
      expect(flag(LOAN.ALAN_RETURNED)).to.equal(false)
      expect(flag(fresh.ID)).to.equal(false)
    })
  })

  describe('AC-6: loans are not edited or deleted', () => {
    it('rejects PATCH and DELETE', async () => {
      const patch = await failure(PATCH(`${api}/Loans(${LOAN.GRACE_OVERDUE})`, { dueDate: '2999-01-01' }))
      const del = await failure(DELETE(`${api}/Loans(${LOAN.GRACE_OVERDUE})`))

      expect(patch.status).to.equal(405)
      expect(del.status).to.equal(405)
    })
  })

  describe('AC-7: messages follow the user language', () => {
    it('answers in Portuguese for Accept-Language: pt', async () => {
      const { message } = await failure(lend(BOOK.FRANKENSTEIN, MEMBER.ADA, { 'Accept-Language': 'pt' }))
      expect(message).to.match(/Nenhum exemplar/)
    })
  })
})
