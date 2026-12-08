---
name: quality-gates
description: The automated checks a CAP + SAPUI5 change must pass before it is done (CDS model compile, ESLint with @sap/eslint-plugin-cds, ui5lint, Jest service tests, QUnit headless), how to read their output and fix the usual findings. Use before reporting any task as finished, and whenever a gate or the edit hook fails.
---

# Quality gates

```
cd example
npm run gates
```

runs, in order, stopping at the first failure:

| Gate | Script | Catches |
|---|---|---|
| Model | `check:model` | CDS syntax errors, unknown types or targets, broken `using` |
| CDS lint | `lint:cds` (`eslint . --max-warnings 0`) | CAP model rules (invalid CSV headers, ambiguous keys on to-many associations, invalid `@restrict`/`@requires`) plus ESLint's recommended JS rules for `srv/`, `test/` and `webapp/` |
| UI5 lint | `lint:ui5` (`ui5lint` in `app/<app>`) | globals, deprecated APIs, outdated manifest, CSP problems, missing `core:require` |
| Service tests | `test` (Jest) | behaviour of the API, one test per acceptance criterion |
| UI tests | `test:ui` (ui5-test-runner) | formatter and UI logic in a real browser |

The edit hook already runs the first and third gates **per file** while you work; `npm run gates` is the full run before you say "done". CI runs the same command.

## Reading failures

- **Model:** the line `db\x.cds:12:5: Error: ...` points at the file and position. Fix the first error first; later ones are often consequences.
- **CDS lint:** `@sap/cds/<rule>` names the rule; search it with `search_docs` for the explanation.
- **ui5lint:** `no-globals` → add the module to `sap.ui.define` or `core:require`; `no-deprecated-api` → `get_api_reference` shows the replacement or says there is none; `no-outdated-manifest-version` → move `manifest.json` to `_version` 2 and follow the migration notes. `ui5lint --details` adds explanations; `ui5lint --fix` fixes some findings (ask before running it on many files).
- **Jest:** read the `expected ... to equal ...` line and the request log above it; a 500 means a bug in a handler, look for the stack trace in the log (run without `--silent` to see it: `npx jest`).
- **QUnit headless:** the summary shows `passed/total` per page; open the page in the browser to debug.

## Never

- Disable, downgrade or ignore a lint rule to get green.
- Delete, skip or loosen a test.
- Change gate scripts or tool versions without asking.
- Report "done" with a red gate, or without having run the gates.

If a finding looks wrong (false positive), say so, show the line, and ask.
