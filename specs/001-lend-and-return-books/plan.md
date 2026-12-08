# 001 — Plan

- **Spec:** [spec.md](spec.md)
- **Status:** Approved

## Summary

Three entities (`Books`, `Members`, `Loans`) in `db/schema.cds`, exposed by `LibraryService` at `/odata/v4/library`. Validation that CDS can express is declarative; the loan limit, availability and due date live in a `before CREATE` handler; the stock decrement is a conditional update in `on CREATE`, so concurrent loans cannot oversell. Returning is a bound action. The overdue flag is a virtual element computed in an `after` handler, because it depends on today's date. A SAPUI5 freestyle app `app/loans` shows open loans and creates/returns them.

## Data model (`db/`)

- `Books : cuid, managed` — `title` and `author` (`@mandatory`), `copies` and `available` (`Integer`, `@assert.range: [0, 999]`).
- `Members : cuid, managed` — `name` and `email` (`@mandatory`, `@assert.format` for e-mail), `maxLoans` (default 3, `@assert.range: [1, 10]`), `loans` (association to many).
- `Loans : cuid, managed` — `book`, `member` (`@mandatory @assert.target`), `loanDate`, `dueDate` (`Date`), `returnedAt` (`Timestamp`, null while open).
- Seed data in `db/data/`: 5 books (one fully lent), 3 members with different limits, one overdue open loan, one returned loan.

## Service API (`srv/`)

- `Books`, `Members`: `@readonly` projections.
- `Loans`: projection with `virtual isOverdue : Boolean`; `loanDate`, `dueDate`, `returnedAt` are `@readonly` (AC-1: client dates ignored); `@Capabilities` forbid update and delete (AC-6).
- Bound action `Loans.returnBook() returns Loans`.

### Errors

| Situation | HTTP | Message key |
|---|---|---|
| member does not exist | 404 | `MEMBER_NOT_FOUND` |
| book does not exist | 404 | `BOOK_NOT_FOUND` |
| no copy on the shelf (also lost race) | 409 | `BOOK_NOT_AVAILABLE` |
| member at their limit | 409 | `LOAN_LIMIT_REACHED` {0}=limit |
| loan does not exist | 404 | `LOAN_NOT_FOUND` |
| loan already returned (also lost race) | 409 | `LOAN_ALREADY_RETURNED` |
| update/delete a loan | 405 | framework |

Texts in `_i18n/messages.properties` and `_i18n/messages_pt.properties` (AC-7).

## Handler logic

| Event | Phase | Logic |
|---|---|---|
| CREATE Loans | before | member exists; count open loans `< maxLoans`; book exists and `available > 0`; set `loanDate` = today, `dueDate` = today + 14 |
| CREATE Loans | on | `UPDATE Books set available = available - 1 where ID = ? and available > 0`; if 0 rows → reject 409; else `next()` |
| returnBook | on | read loan; reject if missing or returned; conditional `UPDATE Loans set returnedAt = now where returnedAt is null` (0 rows → 409); `available + 1`; return the loan |
| READ Loans | after (`each`) | `isOverdue = !returnedAt && dueDate < today`, only if both fields were selected |

### Concurrency and transactions

- Two loans of the last copy: both may pass the `before` check, but only one conditional decrement changes a row; the other is rejected and its transaction rolls back (AC-2).
- Two returns of the same loan: the conditional update on `returnedAt is null` lets only one through, so the stock is not incremented twice.
- All writes of a request share the request's transaction; no manual commit.

## UI (`app/loans`)

- `view/Loans.view.xml`: `sap.m.Table` bound to `/Loans` with `$expand` of book and member, `$filter: returnedAt eq null`, `$orderby: dueDate`, deferred group `newLoan`; status cell is an `ObjectStatus` with `formatter.dueText` / `formatter.dueState` (`targetType: 'any'`); "Return" button per row (AC-8).
- `fragment/NewLoanDialog.fragment.xml`: `Form` + `ColumnLayout`, two inputs with value help; "Lend" enabled when both keys are set (AC-9).
- `fragment/MemberValueHelp`, `fragment/BookValueHelp`: `SelectDialog`s; the book list shows "N of M available" (AC-9).
- `controller/Loans.controller.js`: create via list binding + `submitBatch`; on failure show the backend message and discard the transient row; return via `bindContext(...).invoke()`.
- i18n keys in `i18n.properties` and `i18n_pt.properties`.

## Tests

| Acceptance criterion | Test (file › name) |
|---|---|
| AC-1 | `test/library-service.test.js` › AC-1 › creates an open loan due in 14 days...; ignores client-supplied dates |
| AC-2 | › AC-2 › rejects with 409 and leaves stock unchanged; lets only one of two simultaneous requests take the last copy |
| AC-3 | › AC-3 › rejects with 409 when the member already holds maxLoans...; does not count returned loans |
| AC-4 | › AC-4 › closes the loan and puts the copy back; rejects a second return with 409 |
| AC-5 | › AC-5 › flags open loans past their due date... |
| AC-6 | › AC-6 › rejects PATCH and DELETE |
| AC-7 | › AC-7 › answers in Portuguese for Accept-Language: pt |
| AC-8 | `webapp/test/unit/model/formatter.qunit.js` (status text and state) + manual check in the browser |
| AC-9 | manual check in the browser (happy path and refused loan) |

## Risks and alternatives considered

- **Calculated element for `isOverdue`** instead of an `after` handler: rejected because "today" would come from the database clock and the value could not be controlled in tests.
- **`@restrict` to forbid update/delete:** works, but answers 401/403 (an authorization error) for what is really "operation not supported"; `@Capabilities` answers 405.
- **Decrement in `before`:** would write before all validations ran and before the insert; kept in `on` so the decrement and the insert are one unit.
- UI tests stop at formatters; OPA5 journeys would cover AC-9 automatically but are out of scope for the example.
