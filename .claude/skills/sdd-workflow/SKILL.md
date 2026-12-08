---
name: sdd-workflow
description: Spec-driven workflow for any new feature or behaviour change in a CAP/SAPUI5 project - write the spec, stop for approval, write the plan, stop for approval, then break it into tasks and implement them one by one. Use whenever the user asks to add, change or remove behaviour ("add a feature", "users should be able to...", "implement specs/NNN"), before writing any code.
---

# Spec-driven development (SDD)

Three documents per feature, in `specs/NNN-short-name/`, each from `specs/_templates/`:

| File | Answers | Written by | Approved by |
|---|---|---|---|
| `spec.md` | **What** and **why**: problem, users, acceptance criteria | agent, from the request | human |
| `plan.md` | **How**: model, API, handler phases, UI, test map | agent, from the spec | human |
| `tasks.md` | **In which order**: small, checkable steps | agent, from the plan | (no stop) |

`specs/001-lend-and-return-books/` is a complete, real example. Read it once before writing your first spec.

## Steps

1. **Find the number.** Next free `NNN` in `specs/`. Name the folder after the user outcome (`003-reserve-a-book`), not the implementation (`003-new-entity`).
2. **Write `spec.md`.** No technical decisions in it: no entity names, no handler phases, no controls. If the request is ambiguous, list the question under *Open questions* instead of guessing.
3. **STOP.** Show the spec, ask for approval. Apply feedback and ask again until approved. Mark `Status: Approved`.
4. **Write `plan.md`.** Check the current model and service first (`search_model` or read `db/` and `srv/`). Map every acceptance criterion to at least one test.
5. **STOP.** Ask for approval of the plan.
6. **Write `tasks.md`.** Each task is one step you can finish and check alone, ends with a check (a gate or a test), and is ordered so that the project builds after every task. Typical order: model → service + tests → messages → UI → UI tests → docs.
7. **Implement** task by task. Tick `[x]` only after its check passed. If reality differs from the plan, update `plan.md` and say so; do not drift silently.
8. **Finish** with `npm run gates`, then summarize: what was built, which tests prove each criterion, what was left out.

## Writing good acceptance criteria

- One observable behaviour each, numbered `AC-1`, `AC-2`, ...
- Given / When / Then, with concrete values: *Given a member with 2 open loans and a limit of 2, when they borrow a third book, then the request is rejected with "already has 2 open loans" and no copy is taken.*
- Cover the unhappy paths: limits, missing data, concurrent use, repeated actions, permissions, language.
- If a criterion cannot be tested, rewrite it until it can.

## Anti-patterns

- Coding "just a quick prototype" before the spec is approved.
- A plan that restates the spec without naming files, entities and handler phases.
- Tasks like "implement the backend" (too big) or "add import" (too small).
- Ticking a task whose test was not run.
