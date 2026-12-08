---
name: cap-service
description: How to model and implement SAP CAP (Node.js) services - CDS entities and projections, declarative validation, before/on/after handlers, bound and unbound actions, business errors with i18n messages, transactions and safe CQL. Use before creating or changing any .cds file or service handler in srv/, and when deciding where a piece of server logic belongs.
---

# CAP service (Node.js)

## 1. Model first (`db/*.cds`)

- One namespace per project; entity names in plural (`Books`, `Loans`).
- Reuse aspects from `@sap/cds/common`: `cuid` (UUID key), `managed` (created/modified by/at).
- `Association to` for references, `Composition of many` for owned children (deleted with the parent).
- Put validation in the model whenever CDS can express it:

| Rule | Annotation |
|---|---|
| required | `@mandatory` |
| numeric/date range | `@assert.range: [0, 999]` |
| pattern | `@assert.format: '<regex>'` |
| referenced row must exist | `@assert.target` |
| set by the server only | `@readonly` (element) |
| no update / no delete | `@Capabilities.UpdateRestrictions.Updatable: false`, `...DeleteRestrictions.Deletable: false` |
| read-only entity | `@readonly` (entity) |

Seed data: `db/data/<namespace>-<Entity>.csv`, `;` separated, header = element names (`book_ID` for associations).

## 2. Service (`srv/*.cds`)

- Expose **projections**, not the db entities: `entity Books as projection on db.Books;`
- Give each service an explicit path: `service LibraryService @(path: '/odata/v4/library')`.
- Fields computed at read time: `virtual null as isOverdue : Boolean` in the projection.
- Bound actions in an `actions { ... }` block of the projection; unbound actions in the service body.

## 3. Handlers (`srv/<service>.js`, same name as the `.cds`)

```js
const cds = require('@sap/cds')

class LibraryService extends cds.ApplicationService {
  init() {
    const { Books, Loans } = this.entities
    this.before('CREATE', Loans, req => { /* validate, fill defaults */ })
    this.on('CREATE', Loans, async (req, next) => { /* work */ return next() })
    this.on('returnBook', Loans, async req => { /* bound action, req.subject = the row */ })
    this.after('each', Loans, loan => { /* enrich one row, sync only */ })
    return super.init()
  }
}
module.exports = LibraryService
```

Where does the logic go? See [references/handler-phases.md](references/handler-phases.md). Short version:

- **before**: checks that read data and may reject; fill server-owned fields in `req.data`. No writes.
- **on**: the actual change. Call `next()` to let the generic handler do the default CRUD.
- **after**: shape results (computed fields). Must not change data. `'each'` handlers must be synchronous.

## 4. Errors

- Business rule violated → `return req.reject(409, 'LOAN_LIMIT_REACHED', [max])`. Key in `_i18n/messages.properties` and every `messages_<lang>.properties`.
- Several input problems at once → `req.error(...)` for each, the framework rejects after the phase.
- Programming errors (bugs, unreachable states) → let them throw; they become 500s and are logged.
- Status codes: 400 bad input, 404 missing referenced row, 409 state conflict (limit, stock, already done), 403 not allowed for this user.

Details and examples: [references/errors-and-messages.md](references/errors-and-messages.md).

## 5. Transactions and concurrency

- Each request runs in one transaction; all `SELECT`/`UPDATE` in its handlers join it. It commits when the request succeeds and rolls back on any rejection or error.
- Never call `commit`/`rollback`, never open `cds.tx()` inside a request handler.
- Read-then-write is a race. Make the write conditional and check the count:

```js
const taken = await UPDATE(Books).set`available = available - 1`.where`ID = ${id} and available > 0`
if (taken !== 1) return req.reject(409, 'BOOK_NOT_AVAILABLE')
```

## 6. Queries

Use CQL with objects or tagged templates; values in `${}` become bound parameters. Never concatenate strings into a query. Cheat sheet: [references/cql-cheatsheet.md](references/cql-cheatsheet.md).

## Checklist before you say "done"

- [ ] Model compiles (`npm run check:model`), `npm run lint:cds` clean.
- [ ] Every rule CDS can express is an annotation, not handler code.
- [ ] Every rejection has a message key in all locales and a test.
- [ ] No write in `before`, no data change in `after`, `super.init()` returned.
- [ ] Concurrent requests cannot break an invariant (conditional update + count check).
