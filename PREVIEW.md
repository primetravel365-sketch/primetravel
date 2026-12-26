# PrimeTravel365 V2 – experimental metasearch

This branch does not sell tickets, accept payments or modify the production database.
Existing layout is retained. The new flight flow uses SerpApi Google Flights for
one-way, outbound selection then return selection for round-trip, and booking
options from the provider. No fabricated carrier fares, agent counts, or price
markups appear in the new flow. The provider can return no results or links.
No live data has been tested yet.

## Deploy safely
- Do not merge into main. Create a **protected Vercel Preview** (not production).
- Add `LIVE_FLIGHTS_ENABLED=true` and `SERPAPI_KEY` for Preview only. Confirm
  display and redirection rights before testing. The new API rejects production.
- Verify SerpApi account quota on each request; it stops at 10 remaining.
  This is not an atomic distributed rate limiter. Before any public launch add
  a shared quota/rate limit; keep preview protected to prevent credit misuse.
- Existing public endpoints are legacy; they must be reviewed separately.
- Use a separate Supabase project/schema and credentials for testing. Auth,
  dashboard and DB writes for these UI flows remain disabled in this preview.
- Do not send secret keys in chat or store them in source. Set in Vercel.
- Round-trip uses two search requests plus one optional booking-options lookup;
  one-way uses one search plus one optional lookup. Google redirect options are
  not automatically affiliate-tracked; verify affiliate terms before monetizing.
- Hotels, corporate bookings, featured fixed-price deals disabled/hidden for now.
- Existing historical calendar is not a live quote. Revisit all legacy
  components/routes before any production merge, including price alerts,
  admin RLS, tracking, currency and partner attribution.
- New price cards keep the requested currency, and only the quote for all
  passengers; do not claim taxes/bags included beyond provider information.
- Testing: `node --test tests/live-flights.test.cjs` and `node --check live-preview.js`.
  Test UAE/Egypt/Saudi round-trip, one-way, classes, passenger counts, no results,
  quota errors and agent redirects against a live preview before launch.
