const cds = require('@sap/cds')

/** Days a member may keep a book (spec 001, AC-1). */
const LOAN_PERIOD_DAYS = 14

/** Returns `date` as an ISO calendar date (YYYY-MM-DD, UTC). */
const isoDate = date => date.toISOString().slice(0, 10)

const addDays = (date, days) => new Date(date.getTime() + days * 24 * 60 * 60 * 1000)

class LibraryService extends cds.ApplicationService {
  init() {
    const { Books, Members, Loans } = this.entities

    // BEFORE: validate the request and fill server-owned fields. No writes here.
    this.before('CREATE', Loans, async req => {
      const { book_ID, member_ID } = req.data

      const member = await SELECT.one.from(Members, member_ID).columns('maxLoans')
      if (!member) return req.reject(404, 'MEMBER_NOT_FOUND')

      const { count } = await SELECT.one
        .from(Loans)
        .columns('count(1) as count')
        .where({ member_ID, returnedAt: null })
      if (count >= member.maxLoans) {
        return req.reject(409, 'LOAN_LIMIT_REACHED', [member.maxLoans])
      }

      const book = await SELECT.one.from(Books, book_ID).columns('available')
      if (!book) return req.reject(404, 'BOOK_NOT_FOUND')
      if (book.available < 1) return req.reject(409, 'BOOK_NOT_AVAILABLE')

      const today = new Date()
      req.data.loanDate = isoDate(today)
      req.data.dueDate = isoDate(addDays(today, LOAN_PERIOD_DAYS))
    })

    // ON: do the work. The decrement is conditional, so two concurrent loans of the
    // last copy cannot both succeed; both writes share the request's transaction.
    this.on('CREATE', Loans, async (req, next) => {
      const taken = await UPDATE(Books)
        .set`available = available - 1`
        .where`ID = ${req.data.book_ID} and available > 0`
      if (taken !== 1) return req.reject(409, 'BOOK_NOT_AVAILABLE')
      return next()
    })

    this.on('returnBook', Loans, async req => {
      const loan = await SELECT.one.from(req.subject).columns('ID', 'book_ID', 'returnedAt')
      if (!loan) return req.reject(404, 'LOAN_NOT_FOUND')
      if (loan.returnedAt) return req.reject(409, 'LOAN_ALREADY_RETURNED')

      // Conditional again: a second, concurrent return finds nothing to update.
      const closed = await UPDATE(Loans)
        .set({ returnedAt: new Date().toISOString() })
        .where({ ID: loan.ID, returnedAt: null })
      if (closed !== 1) return req.reject(409, 'LOAN_ALREADY_RETURNED')

      await UPDATE(Books, loan.book_ID).set({ available: { '+=': 1 } })
      return SELECT.one.from(Loans, loan.ID)
    })

    // AFTER: enrich results. `isOverdue` depends on "today", so it is computed per
    // read, and only when the fields it needs were selected.
    this.after('each', Loans, loan => {
      if (!('dueDate' in loan) || !('returnedAt' in loan)) return
      loan.isOverdue = !loan.returnedAt && !!loan.dueDate && loan.dueDate < isoDate(new Date())
    })

    return super.init()
  }
}

module.exports = LibraryService
