# Padel Fanatics club management: first pilot report

**Prepared for Rob · 16 December 2026 · Chilli Padel pilot · Bangkok time**

## The build has started

The first functional club-management review is built. It has seven working sections: **Club overview, Court bookings, Food & drinks, Americano, Players & scores, Referrals, and Connections**. You can test booking changes, move orders through preparation, run an eight-player Americano, confirm or dispute results, try a manual watch-log import, and test the two referral routes.

This is a local review application at the project’s `/pilot` route, using fictional records saved on the current device. Its database foundation has been added separately. **It has not been created or deployed inside Rob’s Scale AppBuilder account yet.**

The available cloud session belongs to Cari/CQify. The current mobile turn cannot reach the CRS desktop browser extension. Padel work has stayed separate from CQify. Existing club applications and earlier source remain preserved.

Verification so far: **18 domain checks and 10 local database checks pass.** Those results cover the new logic and database foundation; they do not establish a live Scale installation, real payments, member access or a connected watch.

## The ecosystem we are building

There are two connected products.

**Padel Fanatics is the free player app.** A player can create a profile, play independently, score a match on a phone or supported watch, keep match history, find clubs and suitable games, join events, view results and invite their club. A person can belong to several clubs without losing their player identity.

**Club management is the paid operating service.** Owners and staff get the court desk, bookings, member records, orders, events, tournament results, communications and reports. Each club has its own staff permissions, data and integrations.

The connection is the player, club and match record. A confirmed club match can appear in the player’s history and the club’s standings. An order can belong to that player’s court visit. An event invitation can match their chosen level and availability. Access remains limited to the records each person is allowed to see.

Scale supplies the intended app platform and shared services. **AppBuilder** is the planned home for custom operations; **PageBuilder** supplies public club, event and signup pages. CRM, forms, email, training, checkout and referral services can be connected after their account-level behavior is verified.

## What the first review does

| Section | Working review behavior |
|---|---|
| Club overview | Shows the sample day’s court activity, open orders, event roster, confirmed results and recent actions |
| Court bookings | Creates test reservations, checks overlapping times, records check-in and cancellation |
| Food & drinks | Builds an order from a sample menu and moves it through new, accepted, preparing, ready and collected |
| Americano | Runs eight players across two courts and seven rounds, with every partnership once; saves provisional scores and updates standings after confirmation |
| Players & scores | Shows source-labelled sample levels and a manual rally-log bridge; platform ratings remain unestablished |
| Referrals | Tests player-to-club earnings and a separate optional club share, including duplicate prevention and refund reversals |
| Connections | Distinguishes the built review from services still awaiting connection |

The menu items, prices, player names and bookings are examples. They must be replaced with the club’s verified data before use with customers.

The database foundation supports the next implementation step. It still needs installation in the selected live backend, connection to the screens, authenticated users and full platform acceptance testing. The review’s device storage is suitable for trying the workflow; it is not the club’s shared operating database.

## What we can reuse from Mike and Scale

The source search found [Mike’s public Feedback Portal repository](https://github.com/MonarchLabsLLC/Feedback-Portal-Self-Hosted). It is MIT licensed and useful for support, feedback, server-controlled roles, audit history and restricted actions. It does not reveal Scale’s complete private backend or supply a finished Padel management system.

The [AppBuilder guide](https://scale.gg/feature-atlas/appbuilder/) describes sign-in, app data, test/live environments and GitHub workflows. That makes it the intended Scale build surface for this project. The existing club code is a reusable reference, but direct import compatibility is unverified. Its tested rules and screen requirements need adaptation to AppBuilder’s supported runtime.

[Scale’s affiliate settings](https://scale.gg/feature-atlas/scalegg/affiliate-settings/) describe checkout-only, one-tier and two-tier options. They may handle eligible checkout attribution. The player/club relationships and separate earning ledgers still need explicit mapping.

[Private developer plugins](https://scale.gg/plugins/developers/) are a preview option for externally hosted modules. The [white-label offer](https://scale.gg/white-label/) remains a pre-order with an approximate February 15 target. Week one will use the available Scale product and keep future branding configurable.

## Chilli Padel’s current setup

The [official club website](https://chillipadelthailand.com/) lists six courts, five roofed, with coaching, a pro shop, bar and community activity. Its [booking page](https://chillipadelthailand.com/book) points to its own app, Playtomic and reception messaging.

The existing [Chilli app](https://app.chillipadelthailand.com/) exposes sections for calendar, events, customers, coaching, marketing and tracking. Public headings alone do not prove its backend, ownership or available integrations. Its permitted owner view needs inspection before any migration decision.

Keep one authoritative booking source for each real court and time. Existing reservations stay with the current club provider until staff make a recorded handoff. The new booking flow can be tested on fictional courts or an allocated pilot slot.

The [food page](https://chillipadelthailand.com/bar-food) gives categories, without an item-level menu, prices or stock. The club must supply those details. The [events page](https://chillipadelthailand.com/events) supports the choice of Americano as the first practical test.

## Watch scoring and rankings

The latest December 14 PF Score source has been recovered. It is a standalone local watch-scoring build with a separate phone test target. Its supplied scoring tests pass: **14,452 checks**. No physical watch, microphone, battery or court test was completed in this pass.

It stores a rally log: **0 means Team A; 1 means Team B**. It supports conventional games/sets, advantage or golden point, undo/redo and a timer. It has no live Scale connection, account login, player mapping, network sync or Americano mode.

The new review contains a **manual log importer**. It maps a sample device/session to a match and avoids counting the same rally twice. A changed earlier log is flagged for correction review. This is an integration starting point; it does not retrieve data from a watch. Rally totals are not a calculated tennis score.

Live sync needs stable match/player/device identities, signed-in access, one assigned scorer, server revisions, an offline queue and result confirmation. Americano results can be entered by staff until a compatible watch mode is tested.

For external rankings, the [current Playtomic API guide](https://helpmanager.playtomic.com/hc/en-gb/articles/38836515997073-Playtomic-API-Complete-Guide) describes read-only booking/payment access on eligible plans. It does not establish a live player-rating feed. Use an approved export/import with the provider, scale and date retained. Keep event standings, external levels and future Padel Fanatics ratings distinct.

## The two earning routes

### A player brings in a club

A free player receives a referral link. If the invited club becomes a paying customer under an approved program, the player earns the agreed commission on eligible transactions.

A download, invitation or free signup alone does not create commission. Attribution, eligible products, rate, refunds and payment timing need written settings.

### A club brings in members

A club can share its invitation link with members. If those members generate eligible earnings under the approved program, the club may receive a separate bonus.

The club can switch this share off. **That setting does not reduce the member’s own commission or stop the member using the free app.** The proposed club bonus is funded separately by the platform.

For example only: a member earns THB 100 and an approved program creates a THB 10 club bonus. The member keeps THB 100. If the club’s share is off, the member still keeps THB 100. This example is not an approved rate or promise.

Both programs start **off**, with rates at **zero** in the review. The ledger keeps the player and club entries separate, blocks repeated event processing and records refund reversals without deleting history. No real earnings or payouts have been activated.

## The first week: 16–22 December

These are delivery targets. Live steps depend on the correct account, club records and integrations.

| Bangkok date | Main outcome | Proof required |
|---|---|---|
| Wed 16 Dec | Source audit, first operating review and database foundation | Working review plus recorded tests; exact live-access gap |
| Thu 17 Dec | Club/staff/player setup and booking connection | Correct Rob account; court rules; one accepted reservation under a simultaneous conflict test |
| Fri 18 Dec | Club menu and service workflow | Verified items/prices; shared order queue; preparation and collection completed |
| Sat 19 Dec | First Americano rehearsal | Eight players, two courts, seven rounds; confirmed results reproduce the table |
| Sun 20 Dec | Score bridge and ranking import rehearsal | Repeated import adds no duplicate; corrected result reviewed; rating source/date visible |
| Mon 21 Dec | Role checks, reminders and referral rehearsal | Cross-club access denied; correct reminder suppression; club toggle leaves player earnings intact |
| Tue 22 Dec | Chilli staff walkthrough and bounded court trial | Booking → order → event → confirmed result completed with a recorded issue list |

The target is a usable small operating loop with club staff. Coaching calendars, memberships, retail shipping, advanced tournaments, gamification, media/replays and further clubs can follow that evidence.

## Exact live work still pending

**Rob’s Scale account and native project.** Reach the authenticated Rob workspace, verify Pro Max/AppBuilder entitlement, create the test app and record its real review URL. Connect the tested logic to the platform’s supported database and server actions.

**Staff accounts and club data.** Confirm court IDs, opening rules, booking authority, active staff roles, permitted player records, menu/stock and approved brand assets. Test access with a second fictional club before customer use.

**Player/watch connection.** Add identity and sync to the native source, then test on the actual watch and phone. The manual importer remains available for reviewed test data.

**Bookings and rating imports.** Verify the existing club provider, API entitlement or export route. No external booking writes or rating feed are connected.

**Payments and commissions.** Connect the selected test checkout, verified payment events, refunds and subscription entitlements. Agree commission basis/rates and payout rules before activation.

**Messages and delivery.** Connect approved email/WhatsApp senders and consent records. Prove confirmations, cancellation suppression and once-only reminders using test recipients.

**Public pages and release.** Build the PageBuilder copies, verify mobile/desktop forms and links, keep private routes protected, then record deployment and rollback evidence. No native Scale deployment or public release is claimed in this report.

The next concrete step is the Rob-account AppBuilder implementation using [the executable build brief](SCALE-APPBUILDER-BUILD-BRIEF.md). The local review already gives the club a working set of behaviors to assess, and the [source record](SOURCES-AND-ECOSYSTEM.md) keeps the product decisions and integration limits available for the next build session.

