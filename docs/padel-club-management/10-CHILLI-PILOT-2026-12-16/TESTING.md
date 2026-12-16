# Chilli pilot: tests and runtime

Verified on 16 December 2026 with Node.js 24.24.0. Run the commands from the repository root. Use Node.js 24 so the domain suite can import the TypeScript module directly.

## Results

| Check | Result | Scope |
|---|---|---|
| Domain suite | 18 passed | Booking intervals and holds; integer money; order stages; the full eight-player Americano schedule; confirmed-result standings; score-event replay; source ratings; referral switches, receipts and full-refund reversals. |
| Database suite | 10 passed | Both migrations applied to a fresh local PostgreSQL engine through PGlite; role and club isolation; restricted writes; booking exclusion; menu prices; kitchen fields; host assignment; score identity/revision; independent club commission switch. |
| Domain TypeScript | Passed | `src/pilot/domain.ts` compiled with the ES2020 target. |
| Domain ESLint | Passed | The new domain module passed the repository lint rules. |

These are grouped tests with multiple assertions. The Americano assertions check all seven rounds: eight unique players per round, two different courts, each partnership once, and each opponent pair twice.

## Domain checks

```bash
node --test tests/pilot-domain.test.mjs
```

The suite uses Node's built-in test runner and does not need a test-framework dependency.

## Optional local database checks

PGlite is a PostgreSQL engine packaged for local execution. This suite creates an in-memory database, installs `btree_gist`, applies both repository migrations, seeds fictional clubs and staff, and closes the database when the tests finish.

Install the pinned test runtime into a fresh temporary directory. This leaves the project's dependency files intact:

```bash
pilot_db_runtime="$(mktemp -d)"
npm install --prefix "$pilot_db_runtime" --ignore-scripts --no-audit --no-fund @electric-sql/pglite@0.6.3
PADEL_PGLITE_ROOT="$pilot_db_runtime/node_modules/@electric-sql/pglite" node --test tests/pilot-db.test.mjs
```

The package installation needs registry access. The tests themselves use the local database and make no service calls. `PADEL_PGLITE_ROOT` points to the installed package directory, not the temporary directory containing it. No database URL, credentials or production data are required.

## What the database checks prove

- Anonymous callers cannot read the pilot namespace. Authenticated clients cannot directly edit staff roles, bookings, referral ledger rows or audit history.
- Club A staff cannot read Club B's private rows. Composite foreign keys reject court and player references from another club.
- Database exclusion rejects intersecting court reservations; an adjacent reservation succeeds. Repeated booking requests reuse the original booking, and expired holds are released inside the reservation transaction.
- Order totals come from the club menu rather than the submitted price. Kitchen output omits player identity and payment totals, and kitchen users can change permitted preparation stages only.
- Event hosts receive roster names for their assigned event. Only its host or a club manager can confirm a fixed-point result. Confirmed results must enter dispute/review before correction.
- Score writes require the assigned scorer and registered device label. Replayed events do not add another rally; conflicting event contents and skipped revisions fail.
- Turning the club member bonus off preserves the player commission switch and rates. Ledger and audit writes stay restricted to the trusted server.

## Live-service limits

The database suite supplies local `auth.users`, database roles and an `auth.uid()` test function. It tests SQL permissions under those identities; it does not verify hosted Supabase tokens, ScaleGG/AppBuilder sign-in, production secrets or deployed API routes. AppBuilder needs an identity adapter for its actual authentication model.

The booking exclusion constraint is exercised with conflicting writes. A multi-client load test, network retries and production database performance have not been tested here.

The watch bridge accepts a manually mapped rally log. Native watch networking, pairing, revoked devices and physical watch-to-club delivery remain separate work. Event points do not change external or global ratings.

Referral tests cover full-refund reversals and idempotent receipts. Verified provider webhooks, atomic server persistence of the receipts and ledger, partial refunds, payout processing, and final commercial rates remain unconnected. The database ledger is restricted to `pending_review`.

No migration has been run in ScaleGG or remote Supabase. The migration does not expose the new namespace through PostgREST. The existing club booking provider stays authoritative until a verified cutover.

The checks above do not replace the repository's full build/lint gates, browser testing, mobile review, or a supervised club pilot.
