# AGENTS.md

Instructions for coding agents working in this repository. Humans: see [README.md](README.md).

## Project

- **Stack:** SAP CAP (Node.js) + SAPUI5 freestyle (JavaScript), OData V4, SQLite in development.
- **Layout:** the CAP project lives in `example/` (`db/` model, `srv/` services, `app/<name>/webapp/` UI5 apps, `test/` service tests, `_i18n/` server messages). Specs live in `specs/`.
- **Run:** `cd example && npm run watch` serves the API and the UI at http://localhost:4004.
- **Check:** `cd example && npm run gates` (model compiles, CDS + UI5 lint, service tests, UI tests).

> Adopting this harness elsewhere? Update the three bullets above, nothing else.

## Process: spec first

1. **No behaviour change without a spec.** For a new feature or a change in behaviour, write `specs/NNN-short-name/spec.md` from `specs/_templates/`, then **stop and ask for approval**.
2. After approval, write `plan.md`, then **stop and ask again**.
3. After approval, write `tasks.md` and work through it in order, ticking each task as it passes its check.
4. Bug fixes and refactors that keep behaviour need no spec, but do need a test that fails before the fix.

The `sdd-workflow` skill has the details. Never skip an approval stop, even if the change looks small.

## Ground truth

- When unsure about a CAP or UI5 API, look it up before writing code: `search_docs` / `search_model` (cds-mcp) and `get_api_reference` (ui5 MCP). Do not invent annotations, handler signatures or control properties.
- Prefer the patterns already used in `example/` over new ones.

## CAP rules

- Model in `db/`, services in `srv/` as **projections** on the model. Use `cuid`, `managed` from `@sap/cds/common`.
- **Declarative first:** `@mandatory`, `@assert.range`, `@assert.format`, `@assert.target`, `@readonly`, `@Capabilities` before writing handler code. Handlers only for rules CDS cannot express.
- Handler phases: **`before`** validates and fills defaults (no writes), **`on`** does the work, **`after`** enriches results. Implement services as `class extends cds.ApplicationService` and end `init()` with `return super.init()`.
- Business errors: `req.reject(status, 'MESSAGE_KEY', [args])` with the key in `_i18n/messages*.properties` (every locale). Never `throw new Error('some text')` for a business rule.
- Queries: CQL only (`SELECT`, `UPDATE`, ... with objects or tagged templates). Never build SQL or CQL by string concatenation.
- Transactions: a request already runs in one transaction. Do not `commit`, do not open `cds.tx()` inside a handler. Guard races with conditional updates (`UPDATE ... where stock > 0`) and check the affected row count.

## SAPUI5 rules

- `sap.ui.define` with explicit dependencies; **no globals** (`sap.m.Button` in code is a lint error). In XML, import types and formatters with `core:require`.
- Every visible text comes from `i18n/i18n.properties`; add each key to **all** `i18n_*.properties` files.
- OData V4 model from `manifest.json`; bind in XML views. Formatters are pure functions in `model/formatter.js`.
- With OData V4, a formatter receives the **type-formatted** value; add `targetType: 'any'` to get the raw value.
- Value helps are fragments (`SelectDialog`) loaded with `this.loadFragment`. Forms use `sap.ui.layout.form.Form` + `ColumnLayout`.
- Show backend error messages to the user; never swallow them.

## Definition of done

- `npm run gates` passes in `example/` with no new warnings.
- Every acceptance criterion in the spec has at least one test, named after it (`AC-n`).
- `tasks.md` is fully ticked and matches what was built.

## Boundaries

- Do not add or upgrade dependencies, or change `package.json` scripts, without asking.
- Never delete, skip or weaken a test or a lint rule to make a gate pass. Fix the cause or ask.
- Do not commit or push. A human reviews and commits.
- No secrets, credentials or customer data in code, tests or seed files.
