# Project copy

## Subscription redirect repair
- [x] Reproduced and fixed quick navigation before payment status loads; tested all nine guarded merchant destinations.
- [x] Reproduced repeated redirects on five merchant destinations; limit the expiry reminder to once per period per open visit. All 14 regression tests pass; mobile navigation leaves payment (dashboard opens welcome in the unconfigured preview).
- [x] Read all subscription surfaces; correct account/welcome status refresh and add payment-error escape controls without changing records or permissions.
- [x] Refresh payment status and leave the renewal page when the subscription becomes active.
- [x] Verify redirect, renewal and storefront-access regression tests (9 passing), plus public/mobile preview and payment-error account exit.
- [ ] Verify renewal with a real signed-in account — blocked: Cloud is not connected, so account status cannot be read.

## Storefront presentation
- [ ] Refine the customer-facing merchant store with an orderly fashion retail design.
- [ ] Verify product browsing and existing purchase controls on desktop and mobile.

- [x] Copy complete application source and assets, retaining the supported runtime.
- [x] Verify public preview and selected source behavior tests; data-backed verification remains blocked below.
- [x] Fix all build/type errors (75 files) — typecheck passes clean.
- [ ] Restore schema and existing records — deferred by user: they will provide database exports/credentials later.
- [ ] Verify authenticated flows and retained providers — blocked: awaiting user-provided keys and provider configuration.
