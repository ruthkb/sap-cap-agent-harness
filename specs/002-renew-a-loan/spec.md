# 002 — Renew a loan

- **Status:** Approved
- **Author / date:** harness example, 2026-12

> **Try the harness with this spec.** It is approved but not implemented. Open your agent in the repository root and ask: *"Implement specs/002-renew-a-loan."* The agent should write `plan.md`, stop for your approval, then `tasks.md`, and finish with `npm run gates` green.

## Problem

Members often ask at the desk for more time with a book. Today volunteers have to return the book and lend it again, which loses the loan history and briefly puts the copy "on the shelf" where another volunteer may lend it.

## Users

Desk volunteers, on behalf of a member standing at the desk or calling the library.

## User stories

- As a desk volunteer, I want to extend an open loan by one loan period, so that the member keeps the book without a return-and-lend round trip.
- As a desk volunteer, I want the system to stop endless renewals, so that popular books come back.

## Acceptance criteria

- **AC-1: Renew an open loan** — Given an open loan that is not overdue and has not been renewed yet, when a volunteer renews it, then its due date moves 14 days later than the current due date, the loan records that it was renewed once, and the book's available copies do not change.
- **AC-2: Renewal limit** — Given an open loan that has already been renewed twice, when a volunteer renews it again, then the renewal is refused with "This loan has already been renewed 2 times, the maximum allowed." and the due date does not change.
- **AC-3: No renewal when overdue** — Given an open loan whose due date has passed, when a volunteer renews it, then the renewal is refused with "Overdue loans cannot be renewed. Return the book first." and nothing changes.
- **AC-4: No renewal after return** — Given a returned loan, when a volunteer renews it, then the renewal is refused with "This book has already been returned."
- **AC-5: Messages in the user's language** — The new messages exist in English and Portuguese.
- **AC-6: Renew from the desk screen** — Each open loan on the desk screen has a "Renew" action next to "Return". After a successful renewal the new due date and status are shown and a confirmation appears; a refused renewal shows the server's message.
- **AC-7: Renewal count visible** — The desk screen shows how many times each open loan was renewed (for example "Renewed 1 of 2").

## Out of scope

- Renewals requested by members themselves (online).
- Blocking renewals when another member is waiting for the book (no reservations yet).
- Changing the loan period or the renewal limit per member or per book.

## Open questions

- None. The limit of 2 renewals and the 14-day extension apply to all loans.
