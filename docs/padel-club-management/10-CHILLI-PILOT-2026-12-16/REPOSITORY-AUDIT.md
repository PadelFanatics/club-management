# Chilli pilot — repository audit

Audit date: 16 December 2026 (Asia/Bangkok)

Project: Padel Fanatics NEW / Rob Agency

## Verified outcome

The existing Padel club application supplies the closest reusable foundation. Keep its React, Vite, TypeScript and Supabase structure, then add an isolated pilot workspace for bookings, service orders, Americanos, match events, rankings and referral preferences.

Mike's public help repository is available. It supplies feedback and support patterns. His white-label repository supplies a marketing website and feature documentation. Neither is the complete Scale club-management backend.

This audit inspected source code and documentation. It did not inspect a live Supabase database, charge a payment, send a message, import real players or configure a Scale account.

## Source provenance

| Source | Inspected version / scope | Verified use |
| --- | --- | --- |
| [PadelFanatics/club-management](https://github.com/PadelFanatics/club-management) | Main commit `4e23494570d3b14a067f7f4ac6345060b104904b`, dated 14 December 2026 | Existing club app, rules, active migration and planning sources |
| [PadelFanatics/sb1-7c12px](https://github.com/PadelFanatics/sb1-7c12px) | Default main branch; older NativeScript prototype | Historical player/watch code |
| [PadelFanatics/white-label](https://github.com/PadelFanatics/white-label) | Default main branch; README, license, registry and Calendar/Pay/Store feature data | Private copy of Monarch marketing template and product documentation |
| [MonarchLabsLLC/scalegg-white-label](https://github.com/MonarchLabsLLC/scalegg-white-label) | Public upstream located and identified from README | Upstream marketing asset source |
| [MonarchLabsLLC/Feedback-Portal-Self-Hosted](https://github.com/MonarchLabsLLC/Feedback-Portal-Self-Hosted) | Default main branch; README, license, AGENTS, auth source and Prisma schema | MIT-licensed help and feedback starter |

The connected GitHub account is PadelFanatics. The connector reports repository write access for the user's repositories. The audit itself made no remote changes.

The initial connector working copy contained 142 source/configuration/rules files and selected project documents, verified with Git blob hashes. `.env` was excluded. The parent then created an actual Git checkout and the branch `build/chilli-pilot-2026-12-16`, preserving original main.

Shell Git reads succeeded using the workspace's supplied CA bundle. Certificate verification stayed active. The standalone `gh` CLI had no authenticated account; connector access remained available.

## Current project rules

[AGENTS.md](https://github.com/PadelFanatics/club-management/blob/main/AGENTS.md) requires the existing stack to remain intact, targeted changes, protection of secrets, current source review and existing build/lint checks. It requires the spelling **Padel** for the sport and product.

The referenced shared file `/opt/data/AGENTS.md` is absent in this workspace. No missing rule was invented. Rob's current session instructions control account scope, preservation and storage.

The project [vision](https://github.com/PadelFanatics/club-management/blob/main/docs/padel-club-management/VISION.md) already places free player accounts beside a paid club product. Its first delivery target includes club setup, courts, bookings, invitations, results/rankings and an event, with isolation between clubs.

## Existing club app

### Stack and checks

[package.json](https://github.com/PadelFanatics/club-management/blob/main/package.json) declares React 18.3, Vite 5.4, TypeScript 5.5, Supabase JS, Stripe JS, Zustand, React Router, date-fns and lucide-react. Existing commands include `npm run build` and `npm run lint`.

### Reusable pieces

The source contains club and admin dashboards, court and booking screens, player profiles, rankings, match recording, team selection, tournament categories/brackets/schedules, events, shop/cart/order history, and affiliate training/commission display components. These are starting points; a screen alone does not establish a complete backend workflow.

Useful paths:

- `src/main.tsx`
- `src/pages/AdminDashboard.tsx`
- `src/pages/ClubManagementDashboard.tsx`
- `src/lib/api.ts`
- `src/lib/api/matchApi.ts`
- `src/lib/api/tournamentApi.ts`
- `src/utils/rankingUpdater.ts`
- `supabase/migrations/0001_rough_hill.sql`

### Verified source gaps

| Area | Observed source behavior | Pilot requirement |
| --- | --- | --- |
| Booking overlap | Direct inserts; active migration has no interval exclusion constraint | Authoritative conflict rejection, including simultaneous requests |
| Match recording | Several separate client database calls; the comment refers to a transaction | One server transaction or equivalent atomic operation |
| Ranking history | API references `ranking_history`, absent from the single active migration | Reviewed schema and result-to-ranking transaction |
| Tournaments | APIs reference tournament tables absent from the single active migration | Explicit event, participant, round and match models |
| Ranking authority | Client calculates and writes ratings | Server validation after the required result confirmation |
| Permissions | RLS is enabled, but several needed write policies are missing; `club_admins` SELECT queries itself | Tested role boundaries and a non-recursive membership check |
| Food service | Shop UI exists; no verified kitchen/court delivery workflow | An order state machine with quantities, prices and staff actions |
| External ratings | No verified provider import or identity-matching adapter found | Preserve provider and date; avoid silently treating unlike ratings as equivalent |

Sources: [schema](https://github.com/PadelFanatics/club-management/blob/main/supabase/migrations/0001_rough_hill.sql), [booking API](https://github.com/PadelFanatics/club-management/blob/main/src/lib/api.ts), [match API](https://github.com/PadelFanatics/club-management/blob/main/src/lib/api/matchApi.ts), [tournament API](https://github.com/PadelFanatics/club-management/blob/main/src/lib/api/tournamentApi.ts), [ranking calculation](https://github.com/PadelFanatics/club-management/blob/main/src/utils/rankingUpdater.ts).

These findings describe the committed source. They do not establish which migrations or policies are present in any running database. Discarded migration files are not evidence of deployment.

## Mike's help and feedback repository

The current [README](https://github.com/MonarchLabsLLC/Feedback-Portal-Self-Hosted/blob/main/README.md) describes a starter for one business installation and its products. It includes feedback submission, votes/comments, staff triage, private support tickets, changelog and optional agent assistance. It does not include hosted customer provisioning, subscriptions or a complete club product.

Its stack is Next.js, React, TypeScript, Prisma and PostgreSQL. An optional agent runs in a separate service and database. Source is [MIT licensed](https://github.com/MonarchLabsLLC/Feedback-Portal-Self-Hosted/blob/main/LICENSE); keep the required notice when reusing substantial code.

### Patterns verified in code

The [authentication source](https://github.com/MonarchLabsLLC/Feedback-Portal-Self-Hosted/blob/main/src/lib/auth.ts) resolves a session to a database user, checks the configured installation namespace, and uses the role stored in the database. Browser-supplied administrator values do not grant authority through that path.

The [schema](https://github.com/MonarchLabsLLC/Feedback-Portal-Self-Hosted/blob/main/prisma/schema.prisma) contains installation tenants, users, applications, issues, comments, attachments, events, notifications, AI settings, and agent proposal/execution records. Its installation tenant is not a club provisioning model.

The [agent instructions](https://github.com/MonarchLabsLLC/Feedback-Portal-Self-Hosted/blob/main/AGENTS.md) define shared business operations, private support access, fresh authorization, immutable proposals, approval records and idempotent execution. These are suitable reference patterns for a club operator assistant after the normal club workflow works.

Recommended use: port selected patterns into the current Padel stack, or run a separate support module later. Do not replace the club schema with a feedback schema. The project's [earlier investigation](https://github.com/PadelFanatics/club-management/blob/main/docs/padel-club-management/09-RESEARCH-AUDIT/feedback-portal-and-scale-investigation.md) reached the same architectural conclusion.

## Scale capability mapping from source documentation

### Pay and referrals

[Pay feature data](https://github.com/PadelFanatics/white-label/blob/main/feature-atlas/data/pay.json) documents no-affiliate, one-tier and two-tier modes; second-tier overrides; offer-specific rates; refund buffers; payout terms; and sub-affiliate tracking. Its test mode excludes test transactions from revenue and commission reporting.

The Padel model needs two independently controlled relationships:

1. A player refers a subscribing club and receives the eligible direct reward.
2. A club refers members and may receive the eligible club override from their qualifying activity.

A club can disable its override without disabling a member's direct earnings. No rate, payout threshold or attribution duration is approved by this source audit. Campaign affiliate settings are documented; per-club switches and exact identity links need implementation and account testing.

### Store and food orders

[Store feature data](https://github.com/PadelFanatics/white-label/blob/main/feature-atlas/data/store.json) documents products, variants, inventory, orders, staff roles, team workspaces and signed events for orders, products and customers.

This may support the equipment/merchandise shop. A kitchen queue, court/table delivery, preparation state and club tab are separate operational requirements. They must not be marked complete on the strength of a general online-store feature.

### Calendar and court reservations

[Calendar feature data](https://github.com/PadelFanatics/white-label/blob/main/feature-atlas/data/calendar.json) documents meeting types, booking windows, buffers, guests, embeds and calendar connections. It states that displaying a price does not collect payment. The inspected documentation did not establish court inventory locking or transactional double-booking prevention.

Use the court reservation service as the source of truth. Calendar can serve a suitable meeting/coaching or notification role after its account configuration is checked.

### Plugin integration

The [developer page source](https://github.com/PadelFanatics/white-label/blob/main/plugins/developers/index.html) documents externally hosted HTTPS plugins, a TypeScript SDK, signed events, workspace permissions and embedded screens. Its signup wording conflicts with the older [registry](https://github.com/PadelFanatics/white-label/blob/main/feature-atlas/registry.json), so the live official developer page is the proper availability check.

The parent separately checked current public AppBuilder and plugin documentation. Keep those live checks and the selected Scale build route in `SOURCES-AND-ECOSYSTEM.md` and `SCALE-APPBUILDER-BUILD-BRIEF.md`; this file does not claim a working plugin installation.

## White-label source boundary

The white-label [README](https://github.com/PadelFanatics/white-label/blob/main/README.md) identifies a static marketing site with app pages, a Feature Atlas and marketing flows. It is not the platform's private backend source.

Its [license](https://github.com/PadelFanatics/white-label/blob/main/LICENSE) permits active paid Monarch white-label customers to modify and publish the materials to market their own Monarch offering. It does not grant a general template-redistribution right. Rob's actual agreement and account entitlement need verification before a licensed marketing deployment.

## Watch source qualification

The older [NativeScript connection service](https://github.com/PadelFanatics/sb1-7c12px/blob/main/app/services/smartwatch-connection.service.ts) uses mock devices. The older [watch model](https://github.com/PadelFanatics/sb1-7c12px/blob/main/app/watch-view-model.ts) and [game model](https://github.com/PadelFanatics/sb1-7c12px/blob/main/app/models/game.ts) contain incomplete score cases. These findings apply only to that older repository.

A newer December 14 watch kit and APK were found in saved files by the requirements agent. Inspect that kit before choosing the production event contract or reporting hardware compatibility. The old GitHub prototype must not be treated as evidence that the newer kit is connected or broken.

## Build acceptance checks

The pilot review should exercise concrete failure cases:

- The same court and overlapping time range cannot be reserved twice; adjacent slots remain valid.
- A club member cannot read or mutate another club's orders, settings or results.
- Replayed booking, order, score and payment events do not create duplicate effects.
- An unconfirmed or disputed result cannot alter a ranking.
- A corrected confirmed result reverses or replaces the earlier effect exactly once.
- A food order uses a trusted price snapshot and valid state transitions.
- Club override disabled does not remove an eligible player's direct referral commission.
- Test transactions, unpaid subscriptions and refunded amounts cannot become payable commission.

These are verification targets, not claims that the new implementation already passes them.

## Open integration work

Live Rob Scale account access, plan entitlement, a target database, deployed schema checks, payment webhooks, provider rating imports and a real watch/device exercise were outside this source audit. Report each as pending until directly verified. The source and current working branch are ready for isolated pilot development.

## Implementation review follow-up

The independent source review covered `src/pilot/domain.ts` and `supabase/migrations/0002_chilli_pilot_foundation.sql` after the initial audit. Five concrete findings were corrected:

1. A repeated watch-log import at a later time previously conflicted with its earlier event timestamps. It now retains the stored prefix and adds only new rallies. A direct Node check returned zero new/two duplicate events for replay, then one new/two duplicates for an extended log.
2. A subscription-referral event could omit its referred club. Validation now requires that club identity.
3. Imported watch event IDs used text, but the SQL RPC initially expected UUIDs. The table, RPC and execute grant now accept bounded text IDs.
4. An assigned event host could read fixtures but not the players' display names. A restricted roster-name view now checks both the event assignment and active host role; it does not grant the host access to the wider player table.
5. The external booking-snapshot check initially accepted a NULL source reference through SQL NULL semantics. It now requires a non-empty reference explicitly.

The final reviewed SQL retains composite club-scoped foreign keys, a database exclusion constraint for court/time overlap, server-seeded roles, default-denied direct writes, and specific role-checked RPC grants. Result audit entries retain the prior and replacement scores. No further concrete source-level blocker was found in that reviewed scope.

The review did not certify a deployed service. The isolated database test suite is recorded separately by the build team. Payment-event receipt persistence, partial-refund handling, payout delivery, hosted authentication setup and the real watch transport remain integration work.
