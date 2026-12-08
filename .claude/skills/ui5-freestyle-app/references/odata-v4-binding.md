# OData V4 binding notes

## Model setup (manifest.json)

```json
"dataSources": {
  "mainService": { "uri": "/odata/v4/library/", "type": "OData", "settings": { "odataVersion": "4.0" } }
},
"models": {
  "": { "dataSource": "mainService", "preload": true, "settings": { "operationMode": "Server" } }
}
```

The URI is relative to the host, so the same app works under `cds watch` and behind an approuter.

## List binding parameters

| Need | Parameter |
|---|---|
| related data | `$expand: 'book($select=ID,title),member($select=ID,name)'` |
| fixed filter | `$filter: 'returnedAt eq null'` (or `filters` with `sap/ui/model/Filter`) |
| order | `$orderby: 'dueDate'` or `sorter` |
| deferred writes | `$$updateGroupId: 'groupName'`, sent by `model.submitBatch('groupName')` |
| fewer columns | `$select: 'ID,title'` |

## Reading data in a controller

```js
const row = event.getSource().getBindingContext()   // sap/ui/model/odata/v4/Context
row.getProperty('book/title')                        // single value
row.getObject()                                      // plain object, only already-loaded data
await row.requestObject()                           // loads if needed
```

## Writes

- **Create:** `listBinding.create(data, true)`; with an API group, call `submitBatch`; check `context.isTransient()` afterwards. A transient context whose POST failed is retried on the next submit unless you `delete()` it.
- **Update:** two-way binding on an input, or `context.setProperty(path, value)`; the model sends a PATCH.
- **Delete:** `context.delete()`.
- **Bound action:** `model.bindContext('<Service>.<action>(...)', context).invoke()`. `execute()` is deprecated.
- **Unbound action:** `model.bindContext('/<action>(...)')`, `setParameter(name, value)`, `invoke()`.

After a change that affects other rows (stock, counts), `refresh()` the affected list binding.

## Messages

The V4 model reports backend errors to `sap/ui/core/Messaging`. Bound messages appear on the controls (value state); unbound ones end up in `Messaging.getMessageModel()`. Show them with a `MessageBox`, `MessagePopover` or `MessageStrip`, then `Messaging.removeAllMessages()` or remove the ones you processed.
