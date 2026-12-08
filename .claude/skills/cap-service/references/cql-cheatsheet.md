# CQL cheat sheet (Node.js)

`SELECT`, `INSERT`, `UPSERT`, `UPDATE`, `DELETE` are globals in CAP handlers. Pass entity definitions from `this.entities` (or `cds.entities`), not table names.

## Read

```js
const book  = await SELECT.one.from(Books, id)                        // by key, or undefined
const title = await SELECT.one.from(Books, id).columns('title')
const open  = await SELECT.from(Loans).where({ member_ID, returnedAt: null })
const late  = await SELECT.from(Loans).where`dueDate < ${today} and returnedAt is null`
const { count } = await SELECT.one.from(Loans).columns('count(1) as count').where({ member_ID })
const withBook = await SELECT.from(Loans, l => { l.ID, l.book(b => { b.title }) })
```

## Write

```js
await INSERT.into(Books).entries({ title, author })
await UPDATE(Books, id).set({ title })                                  // by key
await UPDATE(Books, id).set({ available: { '+=': 1 } })                 // relative change
const n = await UPDATE(Books).set`available = available - 1`
                             .where`ID = ${id} and available > 0`       // conditional; n = rows changed
await DELETE.from(Loans).where({ returnedAt: { '<': cutoff } })
```

## Rules

- Values go in objects or in `${}` of tagged templates: both become bound parameters. Never build a query string with `+` or `` `...${}` `` passed as a plain string.
- `SELECT.one` returns a row or `undefined`; `SELECT` returns an array.
- `UPDATE`/`DELETE` resolve to the number of affected rows: use it to detect lost races.
- Inside a request handler, queries run in the request's transaction automatically.
- To query another service (or the database explicitly): `await cds.connect.to('db')` and `srv.run(query)`.
