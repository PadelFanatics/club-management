# Chilli Padel pilot: implementation status

**16 December 2026 · Rob Agency · Asia/Bangkok**

## Delivery status

The first club operations review and backend foundation are implemented in the existing Padel Fanatics repository. The review uses fictional records and local browser storage. It does not connect to a club, payment service, external ranking service or watch.

The intended destination is Rob’s ScaleGG account. The available Scale cloud session identifies Cari Leyshon / CQify Agency, with no Rob workspace in its visible account menu. The desktop CRS connection is unavailable from this mobile-originated turn. No AppBuilder project has been created in that session. No migration, live deployment, customer message, payment or DNS change has been made.

Source branch: `build/chilli-pilot-2026-12-16`, based on main commit `4e23494570d3b14a067f7f4ac6345060b104904b`. Keep this work separate from main until the native Scale runtime and real club flow have been tested.

## Implemented review screens

| Screen | Working review behavior | Live work pending |
|---|---|---|
| Club overview | Test bookings, check-in counts, service queue, event progress and local activity | Read from the authenticated club database |
| Court bookings | Add reservations, reject overlaps, check in and cancel sample bookings | Real court configuration, provider reconciliation, staff identity and server persistence |
| Food and drinks | Build a sample order, calculate integer-currency totals, progress accepted/preparing/ready/collected | Approved menu, real kitchen devices, payment and stock updates |
| Americano | Eight players, two test courts, seven rounds, score review, confirmation, dispute and event standings | Real roster, host identity, publication controls and court assignment |
| Players and scores | Fictional member register, labelled external levels, manual standard-padel watch log import | Player account link, native device transport, score confirmation and authorised rating feeds |
| Referrals | Separate player and club controls, replay-safe example receipts, full refund reversal | Verified payment events, trusted transactional persistence, agreed commercial terms and payouts |
| Connections | Clear connection status, export/reset test data and the 16–22 December test plan | Native Scale setup and acceptance checks |

The two test courts, eight names, menu and prices are fictional. They are not Chilli’s inventory or approved pricing. The visual style is a draft using the existing source as a starting point; no approved complete Brand Kit or Brand Base was located.

## Backend foundation

The additive migration creates a separate `padel_pilot` namespace with 17 tables. It preserves the legacy tables. Tables cover staff membership, courts, players, reservations, menu, orders, event rosters, fixtures, score sessions/events, ranking sources, referral settings/receipts/ledger and audit history.

Same-club foreign keys prevent mixed-club court, player, event and menu references. A PostgreSQL exclusion constraint blocks overlapping active court reservations. Expired holds release during the reservation transaction. Client-supplied menu prices are ignored; the order RPC reads the club menu.

Authenticated clients have no direct table-write permission. Narrow server functions check the caller’s role. Kitchen staff read preparation fields without player identity or payment totals. Assigned event hosts can read their roster names. A signed-in assigned scorer must present the assigned device and next event revision. Result changes record prior and replacement scores.

The referral switch changes the club’s member bonus only. Player rates and player referral terms remain server-managed. The ledger is a review-state foundation: a verified payment handler must validate attribution, settlement and refunds, then persist the receipt and entries in one transaction. No money is sent by this build.

The SQL uses Supabase authentication conventions. AppBuilder’s actual authentication/runtime must be inspected and adapted before deployment. Native AppBuilder import compatibility has not been established. The new schema has not been exposed through PostgREST.

## Source layout

- `src/main.tsx` loads the isolated review at `/pilot`; other paths keep the original entry point in `src/legacy-main.tsx`.
- `src/pilot/PilotApp.tsx`, `demo.ts` and `pilot.css` contain the review UI and fictional records.
- `src/pilot/domain.ts` contains portable booking, order, Americano, score, rating-provenance and referral rules.
- `supabase/migrations/0002_chilli_pilot_foundation.sql` contains the unapplied backend migration.
- `tests/pilot-domain.test.mjs` and `tests/pilot-db.test.mjs` check business rules and database boundaries.
- `scripts/export-pilot-review.mjs` produces one self-contained HTML review without external runtime assets.

No code from Mike’s portal was copied into this pilot. Its public structure informed role separation, scoped records, idempotency and audit decisions. The source comparison and licence boundaries are recorded in [REPOSITORY-AUDIT.md](REPOSITORY-AUDIT.md).

## Verified checks

| Check | Result |
|---|---|
| Existing Vite production build | Passed |
| Pilot TypeScript check | Passed |
| Targeted lint for new pilot and entry files | Passed |
| Domain tests | 18 passed |
| Database integration tests | 10 passed using a fresh local PostgreSQL engine through PGlite; both migrations loaded |
| Self-contained HTML export | Passed; embedded script and styles, no runtime network requests |
| Repository-wide lint | 31 errors and 3 warnings, identical to the recorded pre-edit baseline in older files |
| Desktop/mobile browser inspection | Pending: the cloud browser could not reach the workspace-local preview server |
| Physical watch, native Scale and live club checks | Pending |

The original watch source was inspected separately. Its supplied test suite reported 14,452 checks. That result covers local scoring rules; it does not prove device pairing, a microphone flow, a physical watch test or server sync.

See [TESTING.md](TESTING.md) for commands and scope. No further broad tests were added to the unrelated legacy screens.

## First native Scale step

Use the Scale dashboard already prepared for handoff to switch the session into Rob’s agency. Confirm its AppBuilder entitlement and current runtime. Create an isolated Chilli test project, map the tested rules to that runtime, and use a temporary authenticated review address. Do not place the project in CQify.

The pilot should run beside Chilli’s current booking provider until one calendar owns reservations and a reconciled cutover is agreed. The official club booking page still offers its own app and Playtomic routes. No reservation-writing integration has been verified.

## Live acceptance sequence

1. Verify Rob agency, AppBuilder entitlement, approved brand inputs and a temporary private review address.
2. Configure actual courts, operating hours, staff roles, a small consented test roster and the club-approved menu.
3. Test staff access, cross-club isolation, booking conflict/retry behavior and one order from desk to kitchen collection.
4. Run one full eight-player Americano. Confirm, dispute, correct and reconfirm a result.
5. Connect a named test device to a player and match. Test replay, offline recovery, undo handling and result confirmation.
6. Exercise test-mode settled/refunded payment events and each club bonus setting. Keep live rates and payouts inactive until agreed.
7. Inspect the actual mobile and desktop views, forms, tags, email delivery and scoreboard publication. Record pass/fail before opening use to members.

Detailed platform choices and the week plan are in [SCALE-APPBUILDER-BUILD-BRIEF.md](SCALE-APPBUILDER-BUILD-BRIEF.md) and [SOURCES-AND-ECOSYSTEM.md](SOURCES-AND-ECOSYSTEM.md).
