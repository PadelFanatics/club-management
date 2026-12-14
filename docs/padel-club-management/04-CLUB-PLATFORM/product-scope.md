# Club Platform Scope

## Existing foundations

The inspected app and handover archive include React/Vite/TypeScript/Supabase foundations for:

- club landing pages;
- authentication;
- player profiles;
- club/admin dashboards;
- courts and bookings;
- payments UI;
- rankings;
- match recording;
- tournaments and brackets;
- events;
- shop UI;
- loyalty features;
- affiliate guide and commission UI.

The Supabase migration defines clubs, club admins, courts, players, matches, match players, bookings and payments with Row Level Security policies.

## Launch product

The first commercial version should prioritise:

- club account;
- court setup;
- booking/enquiry page;
- player accounts;
- events and tournaments;
- rankings and match records;
- basic CRM pipeline;
- limited campaign automations;
- credit wallet;
- training area;
- optional Kick/VOD agent setup;
- optional store link.

## Club registration and media choices

At **Join club**, show a filming and documentation notice in the membership terms. Save [separate optional permissions](../05-KICK-VOD-AGENT/club-media-consent.md) for recording, Kick, edited YouTube replays, club promotion and paid ads. Show saved choices at full-game enrolment and let members change them from **My Club → Media & updates**. Membership stays available without media consent.

## Advanced club features

- [Live match and edited replay](../05-KICK-VOD-AGENT/kick-vod-agent.md#live-match-and-edited-replay) — planned add-on. When all four players opt into updates and media permissions allow, send them the Kick live link, then deliver the original and the edited YouTube match together in Padel Fanatics under **My Matches**. The club approves publishing and delivery.

## Known gaps

Before production launch, verify:

- clean dependency install;
- TypeScript build and lint;
- Supabase migration;
- cross-club RLS isolation;
- server-side booking conflict prevention;
- payments, webhooks, idempotency and refunds;
- subscription tables and billing;
- affiliate attribution and payout rules;
- privacy, consent, deletion and exports;
- production secrets and backups;
- integration with existing booking providers.

The current local project has no installed `node_modules`, so lint/build were not run successfully during the audit; the observed errors were missing `eslint` and `vite` executables.

## Security

Never put provider keys in frontend code or local storage. Keep secrets in server-side encrypted storage. Do not commit `.env` files, customer records or payment credentials.
