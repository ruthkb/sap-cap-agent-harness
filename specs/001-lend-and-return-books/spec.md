# 001 — Lend and return books

- **Status:** Approved
- **Author / date:** harness example, 2026-12

## Problem

A small community library tracks loans on paper. Staff cannot see which books are out, who has them, or which loans are late, and members sometimes take more books than the rules allow. Two volunteers at the desk can also lend the last copy of a book twice.

## Users

Desk volunteers, who lend books to members and take them back. Members do not use the system themselves.

## User stories

- As a desk volunteer, I want to lend a book to a member in a few clicks, so that the queue at the desk stays short.
- As a desk volunteer, I want the system to refuse loans that break the rules, so that I do not have to remember them.
- As a desk volunteer, I want to see all open loans and which ones are late, so that I can remind members.
- As a desk volunteer, I want to record a return with one click, so that the book is available again right away.

## Acceptance criteria

- **AC-1: Lend an available book** — Given a book with at least one copy on the shelf and a member below their loan limit, when a volunteer lends the book to the member, then an open loan is created with today's loan date and a due date 14 days later, and the book has one copy fewer on the shelf. Dates sent by the client are ignored.
- **AC-2: No copy available** — Given a book with no copy on the shelf, when a volunteer tries to lend it, then the loan is refused with "No copy of this book is available right now." and nothing changes. When two volunteers lend the last copy at the same moment, exactly one loan succeeds.
- **AC-3: Member loan limit** — Given a member whose open loans equal their personal limit (default 3), when a volunteer lends them another book, then the loan is refused with "This member already has N open loans, the maximum allowed." Returned loans do not count towards the limit.
- **AC-4: Return a book** — Given an open loan, when a volunteer records the return, then the loan is closed with the return time and the copy is back on the shelf. Returning an already returned loan is refused with "This book has already been returned."
- **AC-5: Overdue flag** — Given loans with different due dates, when anyone lists loans, then each open loan whose due date has passed is flagged as overdue; returned and current loans are not.
- **AC-6: Loans are a record** — When anyone tries to edit or delete a loan directly, the request is refused (405). Loans change only through lending and returning.
- **AC-7: Messages in the user's language** — Error messages are shown in English by default and in Portuguese for users whose browser language is Portuguese.
- **AC-8: Desk screen** — The desk screen lists open loans (book, author, member, due date, status), oldest due date first. The status reads "Due in N days", "Due today" or "N days overdue", the last one highlighted as an error.
- **AC-9: New loan dialog** — A "New loan" dialog lets the volunteer pick a member and a book from searchable lists; the book list shows how many copies are available. "Lend" is enabled only when both are picked. If the server refuses the loan, its message is shown and the dialog stays open.

## Out of scope

- Managing the catalog and members (they come from seed data for now).
- Renewals, reservations, fines, reminders by e-mail.
- Authentication and roles: every desk user may lend and return.

## Open questions

- ~~Should the loan period depend on the book?~~ No, 14 days for all books for now.
- ~~What is the default limit for new members?~~ 3, adjustable per member.
