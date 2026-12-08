---
name: ui5-freestyle-app
description: How to build SAPUI5 freestyle (JavaScript, MVC) apps on top of a CAP OData V4 service - project layout, manifest, BaseController, XML views and fragments, OData V4 binding, creating entries and calling actions, value helps, i18n, formatters and backend messages. Use before creating or changing any view, controller, fragment, formatter, manifest.json or i18n file under app/*/webapp.
---

# SAPUI5 freestyle app on CAP

Run `get_guidelines` (ui5 MCP) once per session and look up every control or API you are not sure about with `get_api_reference`.

## Layout (inside the CAP project)

```
app/<app>/
├── ui5.yaml                 # framework + version: used by ui5lint and tooling
├── package.json             # name only; dependencies live in the CAP project
└── webapp/
    ├── index.html           # bootstrap with ComponentSupport, no inline script
    ├── manifest.json        # _version 2.x, i18n, OData V4 dataSource "/odata/v4/<service>/"
    ├── Component.js         # UIComponent + IAsyncContentCreation
    ├── controller/          # BaseController.js + one controller per view
    ├── view/                # XML views
    ├── fragment/            # dialogs, value helps
    ├── model/formatter.js   # pure functions
    ├── i18n/i18n.properties # + i18n_<lang>.properties
    └── test/                # QUnit (see cap-ui5-testing)
```

`cds watch` serves `app/` from the same origin as the service: no proxy, no `ui5 serve`. Open `http://localhost:4004/<app>/webapp/index.html`.

## Rules

1. **Modules, not globals.** `sap.ui.define([...deps], (...) => ...)` in JS. In XML, controls load by tag; types and formatters need `core:require="{ EdmDate: 'sap/ui/model/odata/type/Date' }"`.
2. **Texts from i18n only.** `{i18n>key}` in views, `this.getText('key', [args])` in controllers. Add each key to every locale file.
3. **Bind, don't copy.** Views bind to the OData V4 model; controllers read contexts (`getBindingContext().getObject()`), they do not copy data into JSON models. Use a small JSON model only for UI state (dialog input, flags).
4. **Formatters** are pure functions in `model/formatter.js`, exposed on the controller (`formatter` property) and referenced as `.formatter.fn`. They take only bound values; read the clock or other context through a replaceable helper so tests can fix it.
5. **OData V4 types:** with a V4 model, bound values are already typed and formatted. A formatter on an `Edm.Date` or `Edm.Boolean` property gets the **display string** unless the binding says `targetType: 'any'`.
6. **Prefer built-in types** (`sap/ui/model/odata/type/*` with `formatOptions`) over formatters for dates and numbers.
7. **Forms:** `sap.ui.layout.form.Form` with `ColumnLayout`; not `SimpleForm`.
8. **Async fragments:** `this.loadFragment({ name })` (adds the dialog to the view, so it gets models and i18n), cache the result.
9. **No deprecated APIs.** ui5lint is the judge; the edit hook runs it on every file you touch.

## OData V4 patterns

Create through the list binding, in a deferred group, so a rejected POST can be discarded instead of retried:

```xml
items="{ path: '/Loans', parameters: { $expand: 'book,member', $$updateGroupId: 'newLoan' } }"
```
```js
const context = binding.create({ member_ID, book_ID }, true)
await this.getModel().submitBatch('newLoan')
if (context.isTransient()) {          // backend said no
  this._showLastBackendError()        // message from sap/ui/core/Messaging
  await context.delete()
}
```

Call a bound action:

```js
const action = this.getModel().bindContext('LibraryService.returnBook(...)', rowContext)
await action.invoke()                 // rejects with the backend message on error
```

More: [references/odata-v4-binding.md](references/odata-v4-binding.md).

## Value help

A `SelectDialog` fragment per entity, bound to the entity set with `$select` and a sorter; one shared `search` handler applies a case-insensitive `Contains` filter; `confirm` writes key and text into the UI-state model. Details and example: [references/value-help.md](references/value-help.md).

## Backend messages

Every failed request must tell the user why. CAP already sends translated texts: show them (`MessageBox.error(error.message)` for actions, the `Messaging` message model for batch requests), then clear processed messages.

## Checklist

- [ ] `npm run lint:ui5` clean.
- [ ] No hard-coded user-facing text; all keys in all locales.
- [ ] Every control has a stable `id` (tests and personalization rely on it).
- [ ] Error paths tried in the browser: the user sees the backend message.
- [ ] New formatter logic has QUnit tests.
