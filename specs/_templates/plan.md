# NNN — Plan

- **Spec:** [spec.md](spec.md)
- **Status:** Draft | Approved

## Summary

<!-- The approach in three to five sentences. -->

## Data model (`db/`)

<!-- New or changed entities, elements, associations, annotations. Seed data changes. -->

## Service API (`srv/`)

<!-- Exposed entities/projections, actions/functions with parameters and return types,
     restrictions (@readonly, @Capabilities, @restrict). -->

### Errors

| Situation | HTTP | Message key |
|---|---|---|
|  |  |  |

## Handler logic

<!-- Which rule goes in which phase and why. Prefer annotations; handlers only for what CDS cannot express. -->

| Event | Phase | Logic |
|---|---|---|
|  | before |  |
|  | on |  |
|  | after |  |

### Concurrency and transactions

<!-- Which invariants could break under parallel requests and how the plan prevents it. -->

## UI (`app/`)

<!-- Views, fragments, controls, bindings, value helps, new i18n keys (all locales). -->

## Tests

| Acceptance criterion | Test (file › name) |
|---|---|
| AC-1 |  |

## Risks and alternatives considered

<!-- What could go wrong; which other designs were rejected and why. -->
