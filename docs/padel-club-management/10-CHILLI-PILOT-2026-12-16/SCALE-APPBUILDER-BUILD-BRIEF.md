# Scale AppBuilder build brief: Chilli Padel pilot

**16 December 2026 · Rob Agency · Build window 16–22 December · Asia/Bangkok**

## Build target and evidence rules

Create a private custom club-management application in **Rob’s ScaleGG account**, with public entry pages in **PageBuilder**. Pilot club: **Chilli Padel**. Keep the separate free **Padel Fanatics player app** useful without club membership.

Read [SOURCES-AND-ECOSYSTEM.md](SOURCES-AND-ECOSYSTEM.md) and the repository’s `AGENTS.md` first. The current user request authorizes starting this build. Use the authenticated Rob agency context. If the only accessible context belongs to CQify/Cari, keep work in the isolated source/review environment until Rob’s account is available; do not create the Padel app in CQify.

Suggested new project label: **Padel Fanatics Club Management — Chilli Pilot**. Use a dated copy if an existing project is found. Preserve original PageBuilder projects, club apps, database records and the existing React application.

Scale’s [AppBuilder guide](https://scale.gg/feature-atlas/appbuilder/) describes sign-in, app databases, test/live environments and GitHub workflow. Verify the actual runtime and controls in the account. The current repository uses React/Vite/Supabase; **direct import compatibility is unverified**. Adapt portable domain logic, fixtures and screen requirements to the supported AppBuilder runtime. Do not paste Supabase credentials or presume its migrations can execute there.

Keep each item labelled **planned**, **built in test**, **verified in test**, or **verified live**. A generated screen, saved prompt or successful compile does not establish a live integration.

## Build order

1. Verify agency, project and approved Padel brand assets; preserve originals.
2. Create the app in the test environment with sign-in and server-side role checks.
3. Add club/player/court models and a staff home screen.
4. Implement bookings with an atomic conflict rule.
5. Add a small menu, orders and the bar/kitchen queue.
6. Add one supported Americano flow and confirmed results.
7. Add the score adapter contract and external-rating import preview.
8. Add referral attribution and separate disabled commission programs.
9. Build public PageBuilder entry/help pages and link the app.
10. Run the acceptance matrix; record the exact review URL and remaining live dependencies.

Use fictional data until club source records and staff access are verified. No real member list, customer message, live price, subscription or payout is needed to prove the test flows.

## A. Account and platform setup

Record these values in internal setup notes, without credentials:

| Item | Required record |
|---|---|
| Agency/account | Rob; visible account identity checked |
| App | Exact project ID, project label and owner |
| Runtime | Framework, server functions/actions, database engine, migrations and transactions actually supported |
| Environments | Separate test/live IDs and URLs |
| Sign-in | Supported provider, verified user identity mapping, session expiry |
| Source control | Existing repo and isolated branch/export path; no automatic main merge |
| Secrets | Supported server-side secret store; names only in source |
| Brand | Approved kit/version or clear pending status; retain existing approved assets |
| Integrations | Enabled/disabled state, account owner and test evidence |
| Public pages | PageBuilder copy ID, review URL and published URL when verified |

Use a temporary platform review URL. No business-domain or DNS change is part of this sprint. Native white label is a future option: [the current public offer](https://scale.gg/white-label/) remains a pre-order with an approximate February 15 target.

[Private developer plugins](https://scale.gg/plugins/developers/) are a later supported-connection option. They are externally hosted and in preview. Do not make the first build depend on plugin entitlement or treat a plugin as a repo importer.

## B. Product surfaces

Build these screens with phone, tablet and desktop layouts:

| Surface | Minimum working behavior |
|---|---|
| Staff home | Today’s courts, arrivals, event roster, open orders and service requests; source/freshness shown |
| Bookings | Day/court view, create/change/cancel, player assignment, payment reference/status, no-show/check-in |
| Members | Search, club membership, level/source/date, consent and assigned event history |
| Menu and orders | Categories, availability, variants/modifiers, quantities, totals, kitchen queue and fulfilment |
| Americanos | Event setup, entries/waitlist, check-in, courts, generated rounds, scoring and standings |
| Matches | Assigned scorer, live/provisional status, score revision, result confirmation and disputes |
| Rankings | Event standings plus source-labelled external rating and platform match record |
| Referrals | Player-to-club attribution, optional club member share, independent ledgers and off switches |
| Settings | Club/courts/hours, staff roles, booking authority, integrations, brand and approved policies |
| Player club view | Own bookings, entries, orders, results, profile/consent and club invitation link |
| Court display | Read-only published scores/standings, current round and last accepted update |
| Help | Staff quick guide, support reference and integration status |

A public spectator view cannot expose emails, phone numbers, payment status, private player notes or order details.

## C. Data model

Use UUIDs or the platform’s equivalent stable IDs. Store times in UTC and render in the club’s configured time zone. Use integer minor currency units for prices, fees and ledger entries. Do not store card data.

Every club-owned record has `club_id`, creation/update timestamps and an owner/actor trail. Tenant scope is checked on the server for reads, writes, imports, exports, files and subscriptions.

| Record | Required fields and rules |
|---|---|
| Club | ID, slug, name, agency, time zone, currency, languages, brand reference, booking mode, active flag |
| User | Platform identity reference, display name, permitted contact fields; no role accepted from browser text |
| ClubMembership | Club, user, role, active state; unique club/user/role assignment; revoked access takes effect immediately |
| Player | Platform user or guest reference, display name, privacy/display choice; guest-to-account merge is explicit |
| ClubPlayer | Club/player link, join source, membership status, staff-reviewed level band |
| ExternalRating | Player, provider, provider ID, raw value, scale, source date, import reference, verification state |
| Court | Club, court label, location, enabled state, opening/blocked intervals, slot policy |
| Booking | Club/court, start/end, status, source, provider booking ID, version, capacity, participant references, payment reference |
| BookingParticipant | Booking/player, place state, check-in; no player appears twice in a booking |
| MenuItem | Club, name, category, price/currency, variants, tax reference, availability, stock mode/count, staff-verified ingredient notes |
| Order | Club, player/guest reference, booking/court/table/pickup context, status, totals, payment state/reference, idempotency key |
| OrderLine | Order/item, quantity, variant/modifiers, captured name/price/tax; retain purchase-time values |
| ServiceRequest | Club/court/table, request type, open/acknowledged/resolved state, assigned staff, timestamps |
| Event | Club, format/version, start/end, registration cap, approved courts, scoring policy, status |
| EventEntry | Event/player, confirmed/waitlist/cancelled, check-in; unique event/player |
| Round and Fixture | Event/round, court, four distinct players or approved team structure, state and score policy |
| Match | Club/event/fixture, two teams, ruleset version, status, current server revision and confirmed result reference |
| DeviceAssignment | User/device, assigned match, scope, lease/expiry, revoked state |
| ScoreEvent | Match, unique client event ID, actor/device, sequence, base revision, action, timestamp, accepted revision |
| Result | Match, score, proposed/confirmed/disputed/corrected state, reviewer, prior result reference |
| RankingSnapshot | Scope, ruleset version, confirmed result set, calculated time; reproducible from accepted records |
| Consent | User/club/purpose/channel, choice, notice version, timestamp, source |
| ReferralAttribution | Program, referrer type/ID, referred club/player, code, attribution time/source, conflict status |
| CommissionProgram | Type, enabled, rate/basis, policy version, eligible product list, start time; rates null until approved |
| CommissionEntry | Program/version, recipient, source transaction/earning ID, amount/currency, pending/earned/reversed/paid state |
| NotificationJob | Event/booking, recipient reference, template, consent check, due time, dedupe key, delivery state |
| AuditEvent | Club, actor, action, object ID, safe before/after values, reason, correlation ID |

Separate club SaaS subscriptions, court/café customer payments and referral payouts. Linking their references does not merge their balances.

## D. Roles and server checks

| Role | Permitted scope |
|---|---|
| Platform owner | Club provisioning and platform settings; audited support access |
| Club owner/manager | Own club setup, staff assignment, financial reports, result corrections and approved policies |
| Reception | Own club bookings, check-in, permitted contact details, roster, order/payment-reference status |
| Event host/referee | Assigned event entries, fixtures, scorer assignment, confirmed results and corrections |
| Bar/kitchen | Relevant order lines, pickup/court references, prep and availability; no full member or owner finance data |
| Coach | Assigned sessions and permitted player progress; no unrelated staff/club access |
| Player | Own records and public event data; assigned matches only |
| Spectator | Published display data only |

Implement one shared authorization function that derives the user and active club from a signed session, then checks membership and object ownership. Client-supplied `club_id`, role, price, commission rate or payment status is never sufficient authority.

Use server-derived totals. Validate every reference belongs to the same club. Apply the same policy to export endpoints and realtime subscriptions. Audit role grants, booking edits, score corrections, commission toggles and integration changes.

## E. Booking implementation

Provide two explicit modes:

- **Linked/import mode:** current provider owns real court inventory. Show its booking link, provider reference and last verified state. Imports are read-only.
- **Native pilot mode:** this app owns the allocated pilot courts/slots and enforces capacity on the server.

Do not make both modes writable for the same real court interval. Staff record the source selection and handoff.

For native bookings:

1. Validate court status, opening interval, start/end order, slot length and member eligibility.
2. Acquire the interval atomically using the supported database transaction/constraint mechanism. A browser availability check is insufficient.
3. Create a hold with an expiry or a confirmed booking under the club’s selected payment policy.
4. Use an idempotency key for creation; repeated identical requests return the original result.
5. Require the current version for changes. Reject stale updates.
6. Cancellation releases capacity and records actor/reason. A payment refund is a separate provider action.
7. Waitlist entries do not reserve a place. Issue a place offer only after a real vacancy; confirm it atomically.
8. Check reminders against fresh booking status at delivery time.

If the runtime lacks a required atomic guarantee, keep native booking test-only and use linked mode for real inventory. A separately hosted service requires a documented supported connector and clear database ownership; do not silently introduce competing production state.

## F. Menu, orders and service requests

Start with a small staff-approved menu. Demo items must be visibly labelled as sample data. The current public food page supplies no item-level price or stock data.

Order workflow:

```text
draft → submitted → accepted → preparing → ready → completed
                  ↘ declined
submitted/accepted → cancelled under the club policy
```

Payment state is separate: unpaid, pending, paid, partially refunded or refunded. A completed kitchen ticket does not mean payment succeeded.

On submission, the server rereads prices/availability and calculates totals. Capture price/variant/tax values on each order line. Use a stock reservation or atomic decrement for finite inventory; prevent two customers from buying the last unit. Show any changed price or unavailable item before acceptance.

Staff can flag sold-out items, acknowledge a court service call, and mark preparation/collection. Keep allergy questions with staff; the app must not invent ingredient claims or substitutions. Record who accepted a changed order.

The first retail extension supports rackets/accessories and other approved club stock, collection/shipping choice, delivery charge, receipt, fulfilment and returns references. It can follow the initial counter-menu loop.

## G. Americano and result handling

Implement a bounded initial format: **eight players, two courts, seven rounds** with a verified fixed rotation. Use fictional players for the rehearsal. Add other player/court combinations only after participation and pairing checks pass.

Required behavior:

1. Select event format, target points or time, rest policy, courts and tie-break order.
2. Admit entries up to capacity, then use a waitlist.
3. Host checks attendance before fixing the round plan.
4. Generate a repeatable schedule: every active player appears at most once per round, four distinct players per match, no court collision, balanced participation.
5. For the eight-player fixture, test that each partnership occurs once across seven rounds.
6. Record the two team scores under the selected point policy; apply individual points to both partners.
7. Display standings with the chosen tie-break rule and source results.
8. Confirm results before final standings/ranking updates.
9. A correction creates an audit entry and recalculates dependent standings. Do not silently erase previous results.
10. State the treatment of late arrivals, withdrawn players and byes before the event.

Keep Americano point totals separate from conventional padel game/set scoring. The current watch has only conventional advantage/golden-point modes. Use staff entry for Americano until a native event mode passes device and reconciliation checks.

The [official Playtomic tournament guide](https://helpmanager.playtomic.com/hc/en-gb/articles/44129657203985-New-Tournament-Tools-King-of-the-Court-Americano-and-Mexicano) is a reference for the difference between fixed Americano rotation and adaptive Mexicano pairing. It is not an API contract.

## H. Watch and phone event contract

The December 14 source is the starting implementation. Its saved rally string and undo/redo semantics are documented in [SOURCES-AND-ECOSYSTEM.md](SOURCES-AND-ECOSYSTEM.md). The current APK has no network permission or sync endpoint.

Create this **proposed**, versioned command envelope in the new backend:

```json
{
  "schema_version": 1,
  "match_id": "match-test-001",
  "client_event_id": "device-event-unique-001",
  "device_id": "assigned-device-001",
  "client_sequence": 17,
  "base_revision": 16,
  "ruleset_version": "padel-advantage-v1",
  "occurred_at": "2026-12-20T03:15:00Z",
  "action": {
    "type": "point",
    "team": "A"
  }
}
```

The server resolves user/club from the signed session and assignment. Do not trust a submitted role or club claim.

Handlers must:

- Accept a command once, assigning a server revision and resulting score snapshot.
- Return the same result for the same event ID and payload.
- Reject reuse of an event ID with a different payload.
- Reject an unassigned/revoked device, wrong ruleset or stale conflicting revision.
- Keep one authoritative scorer assignment at a time.
- Model undo/correction with the target event ID and reason.
- Preserve the current watch’s team-minus meaning through an explicit correction mapping.
- Support snapshot recovery and reconciliation after reconnect.
- Keep offline events provisional until accepted.
- Separate scoring from result confirmation.

Add a durable local queue and stable match/device IDs to the watch source in a separate native change. Do not claim the current installer contains this work. Physical tests must cover restart, sleep, duplicate retry, lost connectivity, authority transfer and final-result correction.

Expose read-only accepted snapshots to court displays. Show connection state and last accepted update. Remote screens cannot display unsynced local points.

## I. Rankings and import

Build an import preview for CSV or an approved provider export. Require player mapping, provider, provider player ID, value, scale and source date. Flag missing/duplicate identities and conflicting values before apply. Never silently merge by display name alone.

Keep imported values intact and show their source/date. The [current Playtomic API](https://helpmanager.playtomic.com/hc/en-gb/articles/38836515997073-Playtomic-API-Complete-Guide) does not establish a player-rating endpoint; it remains a read-only booking/payment interface.

First release shows event standings, confirmed matches played, wins/losses and the imported level. Automatic platform rating changes need a separately versioned formula, deterministic fixtures and an approved starting policy. Provisional or disputed results cannot alter official ratings.

## J. Referral programs and optional club commission

Implement the records and dry-run calculator now. Keep both earning programs disabled and all rates null until approved.

### Program 1: player refers a club

Capture the player’s referral code on the club lead/signup. Retain the attribution through onboarding. A verified eligible paid club transaction can later create a player commission entry under the approved program version.

Define eligible subscription products, gross/net basis, tax/discount treatment, refunds, attribution duration and payout timing before activation. A signup alone earns no invented amount.

### Program 2: club refers members

A club link records member attribution. The club has an independent **Earn commission from referred members** switch, disabled by default.

The program may create a club allocation from eligible member earning events. It must never reduce or rewrite the player’s direct earnings. Model it as a separate platform-funded allocation, with a separate ledger and program version.

Required switch behavior:

- Off stops future club accrual.
- Existing attribution remains.
- Player free access and direct earnings remain unchanged.
- Existing valid club accrual is retained; refunds create reversals.
- Switching on is ineffective until rate, eligible products and basis are approved.
- Multiple club memberships do not automatically create multiple commission recipients.

Add checks for self-referral, duplicate provider transaction IDs, conflicting referrers, repeated webhook delivery and refund reversal. Use integer minor units and a documented rounding rule. Payout processing remains a separate action; show pending/earned/reversed/paid with supporting transaction references.

Scale’s [checkout-only/one-tier/two-tier settings](https://scale.gg/feature-atlas/scalegg/affiliate-settings/) may serve eligible checkout events. Verify the actual event mapping and payout behavior before connecting them. Do not call a two-tier checkout switch a complete implementation of both programs.

## K. PageBuilder, forms and communication

Create or clone the public pages in Rob’s PageBuilder workspace:

1. Club overview and current booking route.
2. Event details and signup handoff.
3. Join Chilli Padel / create free player account.
4. Club invitation/referral entry page.
5. Help, contact and approved terms/privacy pages.

Use the approved Padel and Chilli assets with clear brand ownership. Link each page to the correct app route. Private staff pages, member records and gated content need authenticated access; a noindex tag is not access control.

For public indexable pages, verify unique metadata, canonical URL, crawler access, sitemap inclusion, relevant factual structured data and working links. Keep private app routes and preview/test content out of public indexing. Do not invent reviews, ratings, opening hours or FAQ claims.

Map form fields to the correct club/contact record and explicit consent purpose. Separate booking updates from marketing and media choices. Test tags and delivery in an approved sandbox inbox. Never label a submission as a confirmed booking until the source booking record agrees.

Build the reminder queue with one key per event/booking/message type. At T−2h, recheck confirmation, cancellation, time and consent. Suppress waitlisted/cancelled players. Late bookings receive one appropriate confirmation, not a duplicate immediate reminder. WhatsApp/LINE sending requires a verified official integration and destination; first-week staff drafts can be used until it is ready.

## L. Acceptance matrix

| Area | Test | Pass condition |
|---|---|---|
| Identity | Signed-out, expired session and revoked staff account | Private reads/writes rejected |
| Club isolation | Club A user requests every Club B record/action | Denied at server/data layer |
| Roles | Kitchen user reads member list or changes rates | Denied |
| Booking race | Two simultaneous reservations for one court/interval | One succeeds; the other gets a useful conflict |
| Booking changes | Stale edit, cancellation, expired hold, cross-midnight slot | Correct state, released capacity and Bangkok display |
| Order retry | Submit same order twice | One order and one stock change |
| Last stock | Concurrent purchase of final item | No negative stock or duplicate fulfilment |
| Order privacy | Player requests another player’s order | Denied |
| Americano | Full eight-player/two-court rehearsal | Valid rotations, no duplicate player/court, reproducible standings |
| Corrections | Confirm, dispute, correct and replay results | Audit retained; only confirmed eligible results affect standings |
| Score retry | Duplicate/out-of-order/conflicting events | No double point; clear conflict and recovery |
| Device scope | Unassigned/revoked scorer submits | Rejected |
| Rating import | Duplicate IDs, mismatched scales, missing source date | Preview blocks or flags invalid rows; raw source retained |
| Referral replay | Repeated paid-event payload | One matching ledger accrual |
| Club toggle | Turn club share off, then process eligible member earning | No new club accrual; player amount unchanged |
| Refund | Reverse eligible transaction twice | One reversal; original record retained |
| Consent | Opted-out, cancelled and waitlisted reminder recipients | Suppressed |
| Public display | Inspect rendered page and data responses | Approved names/scores only; no private fields |
| UI | Phone/tablet/desktop; empty/error/loading and reconnect states | Primary tasks remain usable and truthful |
| Recovery | Restore test backup and reconcile accepted score/order records | No lost acknowledged transaction; evidence recorded |

Use the existing repository’s build/lint checks for code changes in that repository. Run AppBuilder’s own checks for its native runtime. Do not claim one test suite verifies both applications.

## M. Delivery evidence

At each checkpoint, record:

- Exact native project and test/live environment IDs.
- Verified review URL and the account that owns it.
- Source branch/commit or platform revision.
- What works in test, what works live, and the evidence for each.
- Tests run with results and relevant screenshots.
- Integration/source-of-truth decisions.
- Remaining blockers and the next concrete action.
- Rollback version and restore method.

Do not publish an unverified native URL or label the local React review as a deployed Scale app.

Final week-one success: a permitted Chilli staff member completes a booking, prepares an order, runs the supported Americano and confirms its result, with accurate standings and club-isolated records. The watch connection earns its own success mark only after native sync and physical-device tests pass.

