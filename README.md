# sap-cap-agent-harness

Rules, skills, a spec-driven workflow and automatic feedback loops that make coding agents (Claude Code and any tool that reads `AGENTS.md`) productive on **SAP CAP (Node.js) + SAPUI5** projects. Includes a small example app built with the harness, with all checks passing.

[![gates](https://github.com/ruthkb/sap-cap-agent-harness/actions/workflows/ci.yml/badge.svg)](.github/workflows/ci.yml)

## Why

Coding agents write plausible CAP and UI5 code that fails in predictable ways: validation in the wrong handler phase, read-then-write races, untranslated error texts, UI5 globals and deprecated APIs, no tests for the unhappy paths. Better prompts do not fix this. **Checks the agent runs on its own work do**, together with a process that makes it write down what it is going to build before building it.

## What is a harness?

The model is the engine. The harness is everything around it in your repository:

| Part | What it does | Where |
|---|---|---|
| **Rules** | Project conventions the agent reads at the start of every session | [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md) |
| **Knowledge** | How to do each kind of task well, loaded only when needed | [`.claude/skills/`](.claude/skills) |
| **Process** | Spec → plan → tasks, with human approval in between | [`specs/`](specs), skill `sdd-workflow` |
| **Tools** | Official SAP docs and API reference instead of the model's memory | [`.mcp.json`](.mcp.json) (CAP and UI5 MCP servers) |
| **Feedback** | Every edit is compiled or linted at once; every change ends with the full gates | [`.claude/hooks/`](.claude/hooks), `npm run gates`, [CI](.github/workflows/ci.yml) |

## Quick start (2 minutes)

Requires Node.js 22+.

```sh
git clone https://github.com/ruthkb/sap-cap-agent-harness.git
cd sap-cap-agent-harness/example
npm install
npm run watch          # open http://localhost:4004/loans/webapp/index.html
npm run gates          # model, CDS lint, UI5 lint, service tests, UI tests
```

The example is a lending desk for a small library: lend a book, return it, see what is overdue. It is the output of [spec 001](specs/001-lend-and-return-books).

## Use it in your project

Copy these into the root of your CAP project:

```
AGENTS.md  CLAUDE.md  .mcp.json  .claude/  specs/_templates/
```

Then:

1. Edit the **Project** section of `AGENTS.md` (layout, run and check commands). The rest is generic.
2. Add the gate scripts from [`example/package.json`](example/package.json) (`check:model`, `lint:cds`, `lint:ui5`, `test`, `test:ui`, `gates`) and the dev dependencies they use.
3. Start your agent in the project root. Claude Code picks up `CLAUDE.md`, the skills, the hook and the MCP servers; it asks you once to approve the MCP servers.

Other agents (Codex, Cursor, Copilot, Gemini CLI, ...) read `AGENTS.md`. The skills are plain Markdown in the open *Agent Skills* format; point your tool at them if it does not load them itself. The edit hook is specific to Claude Code; elsewhere, `npm run gates` gives the same feedback, just later.

## How a feature flows

```
 request ──▶ spec.md ──▶ [you approve] ──▶ plan.md ──▶ [you approve] ──▶ tasks.md
                                                                            │
          ┌──────────────── for each task ──────────────────────────────────┘
          ▼
   edit file ──▶ hook: CDS compiles? ui5lint clean? ──▶ fix now if not
          │
          ▼
   task check (test / gate) ──▶ tick task ──▶ ... ──▶ npm run gates ──▶ you review and commit
```

The spec holds **what and why** (acceptance criteria, each one becomes a test). The plan holds **how** (model, API, which handler phase, UI, test map). Tasks are small steps that each end with a check. See the complete example in [`specs/001-lend-and-return-books`](specs/001-lend-and-return-books).

## Try it

[`specs/002-renew-a-loan`](specs/002-renew-a-loan/spec.md) is approved but not implemented. Open your agent in the repository root and ask:

> Implement specs/002-renew-a-loan.

Watch it write the plan and stop, then work task by task while the hook keeps it honest, and finish with green gates.

## Before / after

| Without the harness | With the harness |
|---|---|
| Codes immediately, guesses open questions | Spec and plan first, approved by you |
| Validation and writes mixed in one handler | `before` validates, `on` writes, `after` enriches |
| Read-then-write: two clicks break the limit | Conditional update with row-count check |
| `throw new Error('...')`, English only | `req.reject(409, 'KEY')`, every locale |
| UI5 globals, deprecated APIs, hard-coded texts | Caught by ui5lint seconds after the edit |
| One happy-path test | One test per acceptance criterion |

While this repository's own example was being built, the gates caught six real problems in the agent's first draft, from deprecated APIs to a UI5 formatter subtlety that then became a rule. Details and the honest caveats: [`docs/before-after.md`](docs/before-after.md).

## What's inside

| Skill | Use it for |
|---|---|
| [`sdd-workflow`](.claude/skills/sdd-workflow/SKILL.md) | Any new feature or behaviour change: spec, plan, tasks, approval stops |
| [`cap-service`](.claude/skills/cap-service/SKILL.md) | `.cds` modelling, handler phases, actions, errors, transactions, CQL |
| [`ui5-freestyle-app`](.claude/skills/ui5-freestyle-app/SKILL.md) | Views, controllers, OData V4 binding, value helps, i18n, formatters |
| [`cap-ui5-testing`](.claude/skills/cap-ui5-testing/SKILL.md) | `cds.test` + Jest service tests, QUnit with the Test Starter |
| [`quality-gates`](.claude/skills/quality-gates/SKILL.md) | What each gate checks and how to fix its findings |

| Gate (`example/`) | Tool |
|---|---|
| `check:model` | CDS compiler |
| `lint:cds` | ESLint + `@sap/eslint-plugin-cds` (warnings fail) |
| `lint:ui5` | `@ui5/linter` |
| `test` | Jest + `@cap-js/cds-test` |
| `test:ui` | QUnit via `ui5-test-runner` (headless Chrome) |

## Design choices

- **Small and local.** SQLite in memory, UI5 from the CDN, no BTP account needed. Deployment (MTA, XSUAA, HANA), Fiori elements, CAP Java and TypeScript are out of scope.
- **Declarative before imperative.** The rules push validation into CDS annotations and keep handlers for what CDS cannot express.
- **Every mistake becomes a check or a rule.** When something slips through, add a test, a lint rule or a line in `AGENTS.md`, not a longer prompt.
- **Humans approve and commit.** The agent stops after the spec and after the plan, and never commits or pushes.

## Sources

Written from public documentation only: [CAP documentation (capire)](https://cap.cloud.sap/docs/), [SAPUI5 SDK](https://ui5.sap.com/), [UI5 linter](https://github.com/UI5/linter), [CAP MCP server](https://github.com/cap-js/mcp-server), [UI5 MCP server](https://github.com/UI5/mcp-server), [AGENTS.md](https://agents.md/), and the [Claude Code documentation](https://docs.claude.com/en/docs/claude-code/overview) on memory, skills and hooks.

SAP, SAPUI5 and SAP Fiori are trademarks of SAP SE. This is an independent community project, not affiliated with or endorsed by SAP.

## License

[MIT](LICENSE) © Ruth Keglevich
