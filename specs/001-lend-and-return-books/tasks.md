# 001 — Tasks

- **Plan:** [plan.md](plan.md)

- [x] **T1 — Data model and seed data**
  `db/schema.cds` with `Books`, `Members`, `Loans` and their annotations; CSV files in `db/data/`.
  Done when: `npm run check:model` passes and `npm run lint:cds` reports no CSV header warnings.
- [x] **T2 — Service definition**
  `srv/library-service.cds`: projections, `@readonly`, `@Capabilities`, virtual `isOverdue`, action `returnBook`.
  Done when: `npm run check:model` passes.
- [x] **T3 — Service test skeleton**
  `test/library-service.test.js` with seed constants, `failure()` helper and one `describe` per AC-1..AC-7.
  Done when: `npm test` runs (failing tests expected).
- [x] **T4 — Lending rules (`before CREATE`)**
  Member/book existence, loan limit, availability, loan and due dates.
  Done when: AC-1, AC-3 tests and the first AC-2 test pass.
- [x] **T5 — Safe stock decrement (`on CREATE`)**
  Conditional `UPDATE`, count check, `next()`.
  Done when: the AC-2 concurrency test passes.
- [x] **T6 — Return action**
  `on returnBook` with conditional close and stock increment.
  Done when: AC-4 tests pass.
- [x] **T7 — Overdue flag and loan protection**
  `after 'each' READ`; `@Capabilities` checked.
  Done when: AC-5 and AC-6 tests pass.
- [x] **T8 — Messages**
  All keys in `_i18n/messages.properties` and `_i18n/messages_pt.properties`.
  Done when: AC-7 test passes; `npm test` fully green.
- [x] **T9 — UI app skeleton**
  `app/loans`: `ui5.yaml`, `index.html`, `manifest.json` (v2, OData V4), `Component.js`, `BaseController`, i18n (en, pt).
  Done when: `npm run lint:ui5` clean and the empty page opens under `cds watch`.
- [x] **T10 — Open loans table**
  `Loans.view.xml` and `formatter.js` (`daysUntil`, `dueState`, `dueText`).
  Done when: ui5lint clean; the table shows the seeded overdue loan as "N days overdue" in red (AC-8).
- [x] **T11 — New loan dialog and value helps**
  Fragments + controller logic for create (deferred group, discard on error) and return (`invoke`).
  Done when: ui5lint clean; in the browser a refused loan shows the server message and a valid loan appears in the table (AC-9).
- [x] **T12 — UI unit tests**
  Test Starter files and `unit/model/formatter.qunit.js`.
  Done when: `npm run test:ui` passes.
- [x] **T13 — Full gates**
  Done when: `npm run gates` is green and every AC has a passing test or a recorded manual check.
