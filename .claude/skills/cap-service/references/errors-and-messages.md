# Errors and messages

## Three kinds of failure

| Kind | Example | How |
|---|---|---|
| Invalid input the model can describe | missing title, negative copies | annotation; the framework answers 400 with a translated message |
| Business rule | loan limit reached, already returned | `req.reject(status, 'KEY', [args])` or `req.error(...)` |
| Bug / unexpected state | undefined access, broken invariant | let it throw; the client gets 500, details go to the log |

## `req.reject` vs `req.error`

```js
// Stop now: the first problem is enough.
if (count >= member.maxLoans) return req.reject(409, 'LOAN_LIMIT_REACHED', [member.maxLoans])

// Collect several problems, then let the framework reject after the phase.
if (!req.data.title) req.error({ status: 400, message: 'TITLE_MISSING', target: 'title' })
if (req.data.copies < 0) req.error({ status: 400, message: 'COPIES_NEGATIVE', target: 'copies' })
```

Always `return` the result of `req.reject` so no code runs after it.

## Message texts

`_i18n/messages.properties` (default) plus one file per language, e.g. `messages_pt.properties`:

```properties
LOAN_LIMIT_REACHED = This member already has {0} open loans, the maximum allowed.
```

- Keys are UPPER_SNAKE_CASE and describe the situation, not the code location.
- Placeholders `{0}`, `{1}` are filled from the array argument.
- The client's `Accept-Language` picks the file. Add every new key to every locale.
- You can override framework texts (`ASSERT_RANGE`, `ASSERT_MANDATORY`, ...) in the same files.

## Testing errors

Assert the status **and** the text, and that nothing changed:

```js
const { status, message } = await failure(lend(BOOK.FRANKENSTEIN, MEMBER.ADA))
expect(status).to.equal(409)
expect(message).to.match(/No copy of this book is available/)
expect(await availableOf(BOOK.FRANKENSTEIN)).to.equal(0)
```
