# Padel Fanatics and Chilli Padel: sources and ecosystem

**Decision record: 16 December 2026 · Rob Agency · Asia/Bangkok**

## What this build is

Build club operations in Rob’s ScaleGG account, connected to the separate free Padel Fanatics player app. Chilli Padel is the first pilot. The first operating loop covers courts and bookings, members, food and drink orders, one Americano, score/result handoff, and rankings.

Use PageBuilder for public pages and Scale AppBuilder for the authenticated custom application and its supported data/runtime services. Preserve the existing React/Vite/Supabase application as an implementation source and review build. Port tested domain behavior into AppBuilder’s actual runtime; no direct project import, database migration, shared login, or API compatibility has been established.

The immediate user request supersedes the older statement that custom club software is parked in [FAST-7-DAY-BUILD-PLAN.md](../08-30-DAY-LAUNCH/FAST-7-DAY-BUILD-PLAN.md). It does not activate the old price table, trial terms, affiliate rates, paid services, or live customer messaging. Those older plans remain historical records.

**Status boundary:** this document is a source audit and build specification. It is not evidence of a native Scale deployment, a connected watch, a live booking feed, or an active payment/referral service. Report implementation and deployment evidence separately.

## Verified source map

| Source | Evidence checked | Use in this build | Limit |
|---|---|---|---|
| [PadelFanatics/club-management](https://github.com/PadelFanatics/club-management) | Existing main at `4e23494570d3b14a067f7f4ac6345060b104904b`; React, Vite, TypeScript, Supabase references; existing club UI and planning | Preserve screens and portable rules; new pilot work stays isolated from existing routes | Dependencies and screens do not prove working billing, isolation, booking conflict control, or live integrations |
| [Mike’s Feedback Portal source](https://github.com/MonarchLabsLLC/Feedback-Portal-Self-Hosted) | Public MIT repository; previous detailed audit is [here](../09-RESEARCH-AUDIT/feedback-portal-and-scale-investigation.md) | Reference for server-controlled roles, scoped records, audit history, support, and explicit prepared actions | This is a help/feedback product. It is not Scale’s entire source or a ready club backend |
| [Scale AppBuilder feature guide](https://scale.gg/feature-atlas/appbuilder/) | Public guide describes sign-in, database-backed apps, test/live environments and GitHub workflow | Intended native Scale build surface | Rob’s precise entitlement, current runtime, import path and integration permissions need account verification |
| [Scale affiliate settings](https://scale.gg/feature-atlas/scalegg/affiliate-settings/) | Public guide describes checkout-only, one-tier and two-tier options | Possible checkout attribution and commission service | These settings alone do not implement the full player/club relationship or a ledger for all member earnings |
| [Scale developer plugins](https://scale.gg/plugins/developers/) | Preview program for private plugins hosted outside Scale | Later route for a private operations module when supported | A plugin is not automatic hosting of this repo or a confirmed week-one entitlement |
| [Scale white label](https://scale.gg/white-label/) | Public offer remains a pre-order with an approximate February 15 target | Future branding/distribution option | Do not make the 16–22 December pilot depend on this release |
| [PageBuilder](https://scale.gg/pagebuilder/) | Public page/funnel product; existing project instruction specifies PageBuilder | Club information, join-club, event and player-app entry pages | Public pages cannot stand in for authenticated operations or server-side rules |
| Latest PF Score source | December 14 `PF-Score-Source.zip`; native Java source recovered and tests run | Actual starting point for watch integration | Local scoring only; no cloud event contract |
| Chilli official website and app | Public pages listed below | Current public offer and existing club workflow references | Page headings do not prove app ownership, authenticated access, API availability or operational state |
| [Playtomic API guide](https://helpmanager.playtomic.com/hc/en-gb/articles/38836515997073-Playtomic-API-Complete-Guide) | Current guide updated November 27, checked December 16 | Booking/payment import boundary | Read-only; player endpoints are listed as future work |

Mike’s portal can be studied and reused within its licence. Retain the MIT notice for copied code. Reverse engineering here means inspecting published or owner-accessible code and recorded product behavior. Do not claim access to Scale’s private database, source, tenancy system or billing internals.

### Current project records read

| Record | Date | Evidence location |
|---|---|---|
| Padel-Fanatics-One-Club-Brain-Blueprint.md | December 5 | Library ID `libfile_fde3_f-b93d4c79bdb08191b3cc49bd3f9f7389_de23cb6d7e0c8191bd30d156bd0ec6dc`, version 0; full returned text, lines 1–79 |
| Chilli-Padel-Community-Pilot.md | December 5 | Library ID `libfile_fde3_f-eaec04beddac8191a48350cfdb0943ec_de23cb6d7e0c8191bd30d156bd0ec6dc`, version 0; full returned text, lines 1–45 |
| Padel-Build-Plan-2026-11-16-v3.docx | November 16 | Dropbox: `/ROB-CONTENT-ENGINE/projects/Padel APP/01 Strategy, Plans & Briefs/` |
| PADEL-CLUB-MANAGEMENT-MASTER-CORRECTED.md | October 14 | Dropbox: `/ROB-CONTENT-ENGINE/projects/Padel APP/Padel Club Management/00-INDEX/` |
| Chilli-Padel-Club-Store-Plan.md | December 11 | Dropbox: `/ROB-CONTENT-ENGINE/projects/Chilli Padel/01 Strategy, Plans & Briefs/` |
| PF-Score-Source.zip | December 14 | Library ID `libfile_fde3_f-fe314fcac9788191ab252f59d0303a90_de23cb6d7e0c8191bd30d156bd0ec6dc`, version 0 |
| PF-Score-Watch-Kit.zip | December 14 | Library ID `libfile_fde3_f-7ac4e62732f08191b9b6371b756356eb_de23cb6d7e0c8191bd30d156bd0ec6dc`, version 0 |

The source records agree on free player access, separate clubs, shared permitted match data, staff role separation, event operations, orders, training and optional commerce/referrals. Older price ladders and managed-service packages are commercial proposals. This sprint does not silently turn them into subscription terms.

The December 5 pilot used an existing Americano, one booking roster, opted-in invites, a separate waitlist, a confirmed-only two-hour reminder and attendance tracking. Its old two-week manual scope is replaced by the current seven-day build objective. The booking-status and consent rules carry forward.

## One ecosystem with separate products

| Layer | Who uses it | Core job |
|---|---|---|
| Free Padel Fanatics app | Players, including players with no club | Profile, match setup, scoring, history, player invitations, rankings, club discovery and club referral |
| Club management | Owners, reception, event hosts, bar/kitchen, coaches | Courts, bookings, check-in, orders, events, results, member records and staff work |
| Public club pages | Prospective players and visitors | Verified club information, booking route, event discovery, join-club flow and shop entry |
| Scale shared services | Rob’s platform team and each permitted club workspace | App runtime, approved pages, consent-based CRM/email, training, support and payment/referral services where verified |
| Future white label | Rob and onboarded clubs | Branded distribution after release and a verified deployment path |

A player has one platform identity and may join several clubs. Each club has separate staff, orders, bookings, permissions and integrations. A player’s direct earnings do not become club property. Club switching changes the visible club context; it never grants access to another club’s records.

The app remains useful for an independent match. Joining a club adds that club’s booking, event and service options. A club that joins first can invite its members by a club link or QR. A player can invite a club through their own referral link.

### Scale service allocation

| Service | Planned use | First-week boundary |
|---|---|---|
| AppBuilder | Authenticated staff portal, player club views, data and server actions | Verify actual runtime and account before native creation |
| PageBuilder | Public club and event pages, signup/help pages | Clone an existing relevant project before redesign; use a review URL |
| BrandBaser / Brand Base | Approved logos, colours, language and page rules | No approved complete Padel kit was located in searched saved files; retain existing assets pending verification |
| CRM / Pipelines | Club onboarding, enquiries and permitted member segments | Keep Rob and CQify records separate |
| Mailbase / smart forms | Consent capture, tags and verified email delivery | Form submission is not a confirmed booking |
| CoursesGG | Staff setup guides and optional player training | Link existing approved material; no mandatory course signup to play |
| Scale checkout / affiliate settings | Club subscription and eligible referral records | Test mode and explicit rates/basis first; do not infer payment success from a redirect |
| MyStore or a supported store module | Later catalogue/fulfilment integration | Start with a small custom menu/order queue; no presumed stock sync |
| Calendar tools | Coach appointments where supported | Court inventory needs its own verified conflict rules |
| Helpdesk / feedback portal | Club support, issues, release notes | Separate support access from club administration |
| Private plugins / white label | Later distribution | Not a first-week dependency |

## Chilli Padel: actual reference and source of truth

The [official website](https://chillipadelthailand.com/) lists six courts, five roofed, in Jomtien. Its [booking page](https://chillipadelthailand.com/book) links a club app, Playtomic and reception messaging, with standard court hire at THB 1,000/hour and happy-hour hire at THB 600/hour. Treat these as published reference data. Staff must supply actual court IDs, slot rules, current prices and the happy-hour window before live configuration.

The [food page](https://chillipadelthailand.com/bar-food) lists drinks, coffee and snacks, but does not supply an item-level price/stock file. The [event page](https://chillipadelthailand.com/events) describes Americano, Mexicano and King of the Court. Its old November 14–15 tournament banner must not be seeded as a future event.

[The existing Chilli app](https://app.chillipadelthailand.com/) exposes public headings for Dashboard, Calendar, Events, Customers, Onboarding, Coaching, Marketing, Tracking and Settings. A read-only web open did not establish authenticated ownership, data persistence, APIs or feature completion. Preserve it and inspect its permitted owner view before deciding on a replacement or migration.

| Record | Authoritative source during the pilot |
|---|---|
| Existing real reservations and payments | Current club booking/payment provider |
| Native pilot bookings | New club app only after staff select it as the active source for those courts/slots |
| Member identity and club permission | Signed platform account and active membership |
| Menu price, stock and fulfilment | Club-approved catalogue plus staff order updates |
| Match state | Accepted score events from an assigned scorer |
| Official results | Confirmed event result; disputes stay provisional |
| External rating | Named provider/import, source date and matched player ID |
| Padel Fanatics standings | Confirmed platform results and the selected ruleset |
| Contact and media choices | Versioned per-purpose consent records |
| Commission entitlement | Approved program version and verified eligible transaction |

Do not run two independently writable calendars for the same real court/time. Native booking tests can use fictional courts or an explicitly allocated pilot slot. Existing Playtomic bookings remain authoritative until a documented handoff.

## Latest watch source: exact current state

The recovered December 14 build is native Java, package `app.padelfanatics.wrist`, version 0.1. Its watch manifest requires Android API 28 or later, targets API 35, and declares a standalone watch app. The phone target uses the same view with a separate local match.

**Test evidence:** `bash test.sh` returned **14,452 checks passed** on December 16. This verifies the supplied local Java checks. No physical device, microphone, pairing, network or battery claim follows from that result.

The local saved format is:

```text
best,minutes,first,golden,start,log,history,future
```

`log` is a rally string: `0` means Team A and `1` means Team B. `history` and `future` hold pipe-separated full-log snapshots.

| Command | Current behavior |
|---|---|
| 0 / 1 | Append A / B rally |
| 2 / 3 | Remove the most recent A / B rally and replay all later rallies |
| 4 / 5 | Undo / redo the last change |

The app supports best of 1/3/5, advantage or golden point, a 6–6 tie-break to seven with a two-point margin, team server indication and a timer. Americano scoring and Star Point are absent.

There are no club/player/match/event IDs, API calls, authentication, server revisions, device leases or network permission. No Scale link, paired-phone sync or ranking feed is active. A single match is stored under SharedPreferences `court/live`.

Source archive SHA-256:

```text
2a28c3860650140b807ba9dfc568feb2060f8db769686da2eb5b5b8a396c0b9d
```

The new connection needs stable IDs, a versioned event contract, scorer assignment, an outbound queue, conflict handling and confirmed results. Keep current team-minus semantics explicit. It is not a simple decrement of the displayed point.

## Rankings and imports

The [current Playtomic API guide](https://helpmanager.playtomic.com/hc/en-gb/articles/38836515997073-Playtomic-API-Complete-Guide) describes read-only booking/payment access for Champion/Master plans. Player endpoints and detailed event/activity/clinic data are listed as future work. No ranking-import endpoint or booking-write permission was verified.

The pilot can import an approved roster/rating file with a preview and conflict report. Save provider, provider player ID, value, scale, capture date, import method and mapped platform player. Keep the original value. Do not present external scales as interchangeable.

First rankings view: event points, matches played, wins/losses and current imported rating with its source/date. Any new Padel Fanatics rating formula needs a versioned rule and review against sample matches before automatic updates. A disputed result cannot affect official standings or ratings.

## Two separate referral programs

| Program | Trigger | Recipient | Initial state |
|---|---|---|---|
| Player invites a club | Referred club completes an eligible paid subscription transaction | Referring player | Tracking can run; commission disabled; rate unapproved |
| Club invites members | Referred member later generates an eligible earning event under the approved program | Club | Separate optional setting; disabled by default; rate unapproved |

A club must be able to switch its member-derived commission off. The switch stops future club accrual under that program. It does not disable free player access, erase referrals, remove a player’s direct commission, or reduce a player’s earnings.

Treat club commission as a separate platform-funded allocation. If the approved commercial model later differs, version the policy and show the change before activation. Do not apply a percentage to every type of member income by default. Eligible products, basis, refund window, attribution period, rounding and payout timing remain unapproved.

Keep player and club ledger entries separate. A refund creates a reversal record; it does not delete history. An off switch does not rewrite already accrued entries. Self-referrals, duplicate invoices, conflicting attribution and cross-club claims require explicit rejection or review.

## Seven-day pilot: 16–22 December, Bangkok

These are work targets, not scheduled autonomous jobs or completed milestones.

| Date | Deliverable | Exit evidence |
|---|---|---|
| Wed 16 Dec | Source/agency check, preserved originals, isolated pilot build, model and source decisions | Correct Rob workspace recorded; source list; review build status; unresolved access listed |
| Thu 17 Dec | Club/staff/player records, court setup and booking flow | Same-slot race test permits one booking; cancellation releases capacity; Bangkok time correct |
| Fri 18 Dec | Small approved menu, order queue, staff service requests and order history | One order survives refresh; stock/price checks; kitchen cannot read private finance/member data |
| Sat 19 Dec | One Americano with registration, courts, rotation, results and display | Complete eight-player/two-court rehearsal; fair participation; standings reproduce from results |
| Sun 20 Dec | Versioned score adapter, phone/manual fallback, ranking import preview | Retry adds one point; correction audit; disputed result blocked; imported source/date visible |
| Mon 21 Dec | Role tests, reminder queue, referral dry run, club commission switch | Cross-club requests denied; reminder dedupe; refund reversal; player earnings unchanged by club toggle |
| Tue 22 Dec | Chilli staff rehearsal and bounded court trial | Staff complete booking → order → event → confirmed result; errors logged; release decision recorded |

A live trial needs the real club’s active booking source, approved menu, permitted member data and staff accounts. Missing integrations should show a clear pending/manual state. Do not invent confirmed bookings, delivered reminders, paid orders or watch links.

## Longer-term modules retained

Keep coaching/lessons, memberships, rentals, retail, club stores, stock replenishment, TV leaderboards, tournament brackets, device linking, training/community, gamification, media/replays, sponsors and AI staff assistance on the roadmap. Each can use the same club/player/event identity model.

Video and replay processing need their own storage, cost and consent controls. Public scoreboards expose permitted display names and scores only. Private membership, phone numbers, order details and billing remain behind role checks.

## Working folders and handoff

Keep source in the existing GitHub repository. Use the existing Dropbox structure:

- `/ROB-CONTENT-ENGINE/projects/Padel APP/04 Websites, Code & Working Files`
- `/ROB-CONTENT-ENGINE/projects/Padel APP/Padel Club Management`
- `/ROB-CONTENT-ENGINE/projects/Chilli Padel/01 Strategy, Plans & Briefs`

The Padel brand folder was empty at inspection. The Chilli brand folder contained court photos and a sponsor archive, not a verified full brand kit. Clone before redesign; preserve existing logos and source files until the approved kit is identified.

Repo `AGENTS.md`, root README/package and relevant project docs were read. The referenced `/opt/data/AGENTS.md` is absent in this workspace. No missing instruction was invented.

Next native implementation: [SCALE-APPBUILDER-BUILD-BRIEF.md](SCALE-APPBUILDER-BUILD-BRIEF.md).

