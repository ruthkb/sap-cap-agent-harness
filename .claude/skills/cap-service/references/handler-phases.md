# Handler phases: where does this logic go?

CAP runs handlers for an event in three phases. A phase starts only if the previous one finished without errors.

| Phase | Runs | Use it to | Do not |
|---|---|---|---|
| `before` | all matching handlers, concurrently | validate input against data; fill defaults and server-owned fields in `req.data`; reject early | write to the database; depend on another `before` handler's result |
| `on` | in registration order until one returns a result | perform the change; call `next()` for the generic CRUD; implement actions/functions | enrich read results for display |
| `after` | all matching handlers, concurrently | compute display fields; mask or trim output | change data; run slow queries per row |

## Decision guide

| Requirement | Phase / tool |
|---|---|
| "Field X is required / within range / must match a pattern" | annotation (`@mandatory`, `@assert.*`), no handler |
| "Cannot borrow more than N books" | `before CREATE` (read count, reject) |
| "Due date is 14 days after loan date" | `before CREATE` (set `req.data.dueDate`) |
| "Taking a copy must never go below zero, even under load" | `on CREATE`: conditional `UPDATE`, check count, then `next()` |
| "Return a book" | `on` bound action |
| "Show whether a loan is overdue" | `after 'each' READ` (virtual element), or a calculated element if it does not depend on the current time |
| "Send an email after an order" | `after CREATE` emitting an event, or the outbox; never block the response on it |

## Notes

- `after('each', ...)` handlers receive one row and must be synchronous.
- In `after` handlers, check that the fields you need were selected (`'dueDate' in row`): clients may use `$select`.
- `req.data` in `before CREATE` is the payload; `@readonly` elements were already removed from it, so values you set there are the only ones written.
- For bound actions, `req.subject` is a query target for the addressed row: `SELECT.one.from(req.subject)`.
- `next()` in an `on` handler hands over to the next handler, usually the generic database handler.
