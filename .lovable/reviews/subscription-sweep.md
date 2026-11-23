# Subscription renewal consistency sweep

Rule: an active or renewed subscription must not trap its owner on payment; an expired subscription still requires renewal, while account access stays available.

## Navigation follow-up
- Header return, all four bottom tabs, account links and setup payment entry were read. Links work, but the global expiry redirect previously undid each choice.
- Dashboard, orders, conversations, products, payment settings, contacts, offers, shipping and welcome now permit leaving payment after the reminder. Regression tests cover each destination.
- Direct payment entry is counted immediately, including leaving before the status request finishes; a failing regression reproduced this race before the fix.
- Customer storefront/order/chat restrictions and admin renewal remain unchanged. No database subscription routines or background jobs were found in the available schema sources.
- Mobile browser navigation was exercised without a configured account: orders, conversations and products opened; dashboard entered welcome through the existing setup flow. Real-account and published-site behavior remain unverified, and publishing is required to update the photographed live URL.

## Code inspected
- Global guard for dashboard, orders, products, conversations, contacts, offers, shipping, settings and welcome: fresh checks preserve expiry enforcement; active payment pages now exit with history replacement. Payment, account and welcome share periodic status refresh.
- Subscribe and receipt upload: active status hides payment and exits; failed status reads now offer retry and account access. Historical approved receipts are unchanged, and expired periods still allow a new receipt.
- Account: corrected the active/expired distinction and restored renewal and pending/rejected receipt access for expired subscribers.
- Welcome: replaced isolated one-time subscription state with the shared refreshed status; only a currently active period is presented as activated.
- Store-link visibility note: uses the authoritative expiry status and updates from the shared query cache.
- Merchant profile menu: current component only links to account; its unused AccountBody is not rendered, so it does not affect this flow.
- Admin console, activation toggle, renewal, receipt approval and billing edits: code reads fresh metadata and writes a future subscription end; console reloads after the action. Left unchanged, including existing approvals, amounts and permissions.
- Activation status/request and receipt functions: code reads the current user's metadata rather than old sign-in claims. Left unchanged.
- Storefront browsing, order submission and chat start: code calls the same fresh server-side access helper. Access after renewal is covered by a helper regression test. No purchase, order or chat history changes.
- Auth session/setup functions: no subscription-payment redirect found; unchanged.
- Awaiting-payment page: handles customers' order payments, not merchant subscription renewal; unchanged.
- Database migrations and schema directories: search found no subscription enforcement routines or background subscription jobs.

## Verification
- Redirect and renewal tests passed; access helper test checks expired-to-renewed transition without writes.
- Public preview renders. Mobile payment read failure offers retry, and the account link reaches /account in the browser.
- Real signed-in admin renewal, database reads/writes, storefront purchases and chat remain unverified: Cloud is not connected and required account configuration is missing.

No settled records, permissions, settings or example data were changed.