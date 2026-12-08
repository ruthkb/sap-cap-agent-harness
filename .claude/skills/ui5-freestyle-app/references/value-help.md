# Value help with SelectDialog

Use it when the user must pick one row of an entity (a member, a book). For a handful of fixed values use `Select`; for complex multi-field search consider `sap.ui.comp` or `sap.ui.mdc` value helps instead.

## Fragment (one per entity)

```xml
<core:FragmentDefinition xmlns="sap.m" xmlns:core="sap.ui.core">
  <SelectDialog
    id="memberValueHelp"
    title="{i18n>selectMember}"
    search=".onValueHelpSearch"
    confirm=".onMemberSelected"
    items="{ path: '/Members', parameters: { $select: 'ID,name,email' }, sorter: { path: 'name' } }">
    <StandardListItem id="memberValueHelpItem" title="{name}" description="{email}" type="Active"/>
  </SelectDialog>
</core:FragmentDefinition>
```

## Input

```xml
<Input id="memberInput" value="{newLoan>/memberName}" showValueHelp="true"
       liveChange=".onMemberTyped" valueHelpRequest=".onMemberValueHelp"/>
```

`valueHelpOnly` is deprecated: let the user type, and treat typed text as a search term. Typing clears the picked key, so the form cannot be submitted with a name that does not match a row.

## Controller

```js
const searchFilter = (path, query) =>
  query ? [new Filter({ path, operator: FilterOperator.Contains, value1: query, caseSensitive: false })] : []

async _openValueHelp(cacheKey, fragmentName, searchField, query) {
  this[cacheKey] ??= await this.loadFragment({ name: fragmentName })
  this[cacheKey].getBinding('items').filter(searchFilter(searchField, query))
  this[cacheKey].open(query)
},

onValueHelpSearch(event) {
  const field = event.getSource() === this._memberValueHelp ? 'name' : 'title'
  event.getParameter('itemsBinding').filter(searchFilter(field, event.getParameter('value')))
},

onMemberSelected(event) {
  const member = event.getParameter('selectedItem')?.getBindingContext().getObject()
  if (member) this.getModel('newLoan').setData({ ...this.getModel('newLoan').getData(), memberId: member.ID, memberName: member.name })
}
```

`caseSensitive: false` makes the V4 model send `tolower(...)` in `$filter`, which CAP supports.

Show extra context in the list (`info`, `infoState`) when it helps the choice, e.g. "0 of 1 available" in red for a book that cannot be lent.
