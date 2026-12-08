# Before and after

Two parts: an **illustrative** comparison of what the harness changes, and a short log of **real** problems the harness caught while the example app in this repository was being built by an agent.

## 1. Illustrative: the same request, with and without the harness

Request: *"Members should be able to renew a loan, at most twice."* (spec [002](../specs/002-renew-a-loan/spec.md))

> This comparison is illustrative, written from failure patterns commonly seen when coding agents work on CAP/UI5 without project context. It is not a measured benchmark.

| Aspect | Typical result without a harness | With the harness |
|---|---|---|
| **Start** | Writes code immediately | Writes `plan.md` for the approved spec and stops for review |
| **Open questions** | Guesses (can overdue loans be renewed?) | Asks, or finds the answer in the spec (AC-3: no) |
| **Validation** | Mix of `if`s in an `on` handler, sometimes after the write | Rules in `before`; conditional update in `on`; annotations where possible |
| **Errors** | `throw new Error('Cannot renew')`, English only, status 500 | `req.reject(409, 'RENEWAL_LIMIT_REACHED', [2])`, key in every locale |
| **Concurrency** | Read count, then write: two clicks renew three times | `UPDATE ... where renewals < 2`, row count checked |
| **Queries** | String-built `$filter` or SQL | CQL with bound parameters |
| **UI code** | `sap.m.MessageBox` globals, `execute()` (deprecated), hard-coded labels | `sap.ui.define` imports, `invoke()`, i18n keys in all locales |
| **Feedback** | Problems found by the reviewer, days later | Edit hook reports compile/lint errors seconds after the edit; agent fixes them before moving on |
| **Tests** | One happy-path test, or none | One test per acceptance criterion, including the race and the Portuguese message |
| **Done means** | "It should work now" | `npm run gates` green, `tasks.md` ticked, criteria mapped to tests |

## 2. Real: what the harness caught while building this repository

The example app (`example/`) was written by an agent following this harness. These are problems that slipped into the first draft and were caught by a gate, not by a human:

| # | Problem in the first draft | Caught by | Fix |
|---|---|---|---|
| 1 | `Input` used `valueHelpOnly`, deprecated since UI5 1.119 | ui5lint `no-deprecated-api` | Typing allowed; typed text clears the picked key and pre-filters the value help |
| 2 | `manifest.json` used `_version` 1.x | ui5lint `no-outdated-manifest-version` | Moved to manifest version 2 |
| 3 | Binding used `type: 'sap.ui.model.odata.type.Date'` (a global name) | ui5lint `no-globals` | `core:require` of the type in the view |
| 4 | QUnit test files used `QUnit` without declaring it | ESLint `no-undef` | Global declared for `webapp/test/**` in `eslint.config.mjs` |
| 5 | `PATCH`/`DELETE` on loans answered 401 instead of a clear "not supported" | AC-6 service test | `@Capabilities` instead of `@restrict` → 405 |
| 6 | Status column showed "NaN days overdue" and green/red was wrong | Manual check in the browser (AC-8) | OData V4 passes **formatted** values to formatters: `targetType: 'any'`. Turned into a rule in `AGENTS.md` and the `ui5-freestyle-app` skill, so the next feature does not repeat it |

Item 6 is the loop the harness is built for: a human (or a test) finds a mistake once, and the fix becomes a rule the agent reads every time.
