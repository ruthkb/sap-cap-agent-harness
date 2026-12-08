---
name: cap-ui5-testing
description: How to test a CAP + SAPUI5 project - service tests with cds.test and Jest (requests, actions, error paths, concurrency, i18n) and QUnit unit tests for UI5 formatters and controller logic run with the Test Starter, in the browser and headless. Use when writing, fixing or reviewing tests, and when mapping spec acceptance criteria to tests.
---

# Testing CAP + SAPUI5

**One acceptance criterion → at least one test, named after it.** The spec says what to test; this skill says how.

## Service tests (`test/*.test.js`, Jest + `@cap-js/cds-test`)

```js
const cds = require('@sap/cds')
const { GET, POST, expect } = cds.test(__dirname + '/..')   // boots the whole app, in-memory SQLite

describe('AC-3: member loan limit', () => {
  beforeEach(() => cds.test.data.reset())                  // back to the CSV seed data

  it('rejects with 409 when the member already holds maxLoans open loans', async () => {
    const { status, message } = await failure(POST('/odata/v4/library/Loans', { book_ID, member_ID }))
    expect(status).to.equal(409)
    expect(message).to.match(/already has 1 open loans/)
  })
})
```

- `cds.test()` returns HTTP helpers (`GET`, `POST`, `PATCH`, `DELETE`) and a **portable `expect`** (chai). Use it instead of Jest's `expect` so tests run under any runner.
- Requests that fail throw. Wrap them once in a helper that returns `{ status, message }`, see `example/test/library-service.test.js`.
- Test through HTTP, not by calling handlers: you also cover annotations, the OData adapter and i18n.
- Seed data lives in `db/data/*.csv`. Give rows fixed UUIDs and name them in a constant map at the top of the test file (`BOOK.FRANKENSTEIN`). Describe each row's purpose in a comment.
- Each test starts from `cds.test.data.reset()`; never depend on test order.

### What to cover per feature

| Case | Example |
|---|---|
| happy path + side effects | loan created **and** stock decremented |
| each business rule | limit reached, nothing available, already returned |
| no change on rejection | stock unchanged after a rejected loan |
| server-owned fields ignore client input | `dueDate` sent by the client is ignored |
| concurrency | two simultaneous requests for the last copy, only one succeeds |
| forbidden operations | `PATCH`/`DELETE` answer 405 |
| language | `Accept-Language: pt` returns the Portuguese text |
| read-time computed fields | `isOverdue` true/false for the right rows |

Time-dependent logic: use seed rows far in the past, and create "current" rows inside the test.

## UI tests (QUnit, `webapp/test/`)

Use the **Test Starter**: `testsuite.qunit.html` + `testsuite.qunit.js` list the tests; `Test.qunit.html` runs one. A unit test is a module:

```js
sap.ui.define(['lending/loans/model/formatter'], (formatter) => {
  QUnit.module('formatter.dueText', {
    beforeEach() { this.realNow = formatter.now; formatter.now = () => NOW },
    afterEach() { formatter.now = this.realNow }
  })
  QUnit.test('picks the text for future, today and past due dates', (assert) => {
    const dueText = formatter.dueText.bind({ getText: (key, args = []) => `${key}:${args.join(',')}` })
    assert.strictEqual(dueText('2026-03-13'), 'dueInDays:3')
  })
})
```

- Test formatters and pure helpers first: they hold the UI logic and need no rendering.
- Stub the controller (`getText`) and the clock; never depend on today's date or the browser language.
- Add every new test file to `testsuite.qunit.js`.
- Run in the browser: `http://localhost:4004/<app>/webapp/test/testsuite.qunit.html` (with `cds watch`).
- Run headless: `npm run test:ui` (ui5-test-runner + Puppeteer), part of `npm run gates`.

Integration tests (OPA5) are out of scope for this harness; add them when a flow is too risky to check by hand.

## Rules

- A test you did not see fail could be testing nothing: for a bug fix, run the new test before the fix.
- Never delete, skip (`.skip`, `.only`) or loosen a test to get green; fix the code or ask.
- Keep tests readable: arrange / act / assert, one behaviour per `it`.
