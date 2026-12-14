# Kick VOD Agent

## Commercial rule

Video and storage are not included in club subscriptions.

The club owns:

- Kick account;
- GitHub repository;
- storage account;
- API keys;
- videos and VODs;
- player consent and retention policy.

## Workflow

1. Club creates a Kick account.
2. Club checks [registration and media permissions](club-media-consent.md) before recording or streaming matches, tournaments and training.
3. VODs remain in the club-owned Kick account.
4. Club copies a GitHub agent template.
5. Agent runs daily using an approved access method.
6. Agent downloads VODs to club-owned storage.
7. AI creates clips, transcripts, titles, captions and recaps.
8. Outputs are placed in club-owned folders for review and publishing.

## Live match and edited replay

Planned advanced add-on for clubs using Kick. The Padel Fanatics phone app keeps both links beside the final score in **My Matches**. Players can return to the match without searching a club channel or a group chat.

At **Join club**, display the filming notice in the terms and collect [separate media choices](club-media-consent.md). At **Get full-game updates**, show the saved choices and confirm alert enrolment. Check current permissions before each use. Marketing and paid ads require their own permissions.

1. **Confirm the match.** Link the club, court, match ID and Kick broadcast. Log actual start and finish times as play proceeds. Confirm the four players taking the court, including any substitutes. Check consent for live streaming, recording and YouTube sharing separately before each use. Hold any step that lacks permission.
2. **Send the live link.** After club approval, notify each enrolled player on the confirmed roster in the app when the stream goes live. Show **Watch live on Kick** on the match page. Keep the original URL with the match.
3. **Download and edit.** When the recording is available, download it to club storage through an approved method. Use the daily sync to catch missed recordings. Preserve the source. Split a shared stream at verified match boundaries, crop to the court with all four players in frame, and cut setup, breaks and dead time. Keep every rally in play and check the first and last points against the score log when available.
4. **Publish the edited match.** A club reviewer checks the cut, roster, consent, YouTube channel and visibility. On approval, upload to the club’s YouTube channel. Wait for processing to finish and verify that the intended players can open the video. Never default to public release.
5. **Deliver both links.** After the club approves delivery, send one replay alert to each enrolled player among the four confirmed participants. Open the same match page with **Kick original** and **Watch edited match on YouTube** together. Use the exact Kick replay when available and retain the live URL. Mark an expired recording unavailable. Never present a later live stream as the original match.

### Acceptance checks

- With all four enrolled and the required permissions in place, each player receives one live alert and one replay alert. Each sees both links beside the score. A player with push alerts off can still open the match in the app.
- Test consecutive bookings on one stream, simultaneous courts and a substitute. Hold uncertain matches for review. No other booking, former player or unrelated club receives the links.
- A missing recording, rejected edit or inaccessible upload cannot trigger a replay alert. Show the club the failed step. Reuse the existing upload on retry and track delivery per match, player and alert type to prevent duplicate messages.
- Keep video costs outside the base plan. Verify approved Kick download and YouTube upload access before implementation.
- Test [sign-up, substitutes, marketing restrictions and withdrawal](club-media-consent.md#acceptance-tests) before rollout.

## Repository template

```text
kick-vod-agent/
├── README.md
├── .env.example
├── config.example.yaml
├── download_vods.py
├── process_videos.py
├── create_clips.py
├── upload_storage.py
├── generate_metadata.py
└── .github/workflows/daily-vod-sync.yml
```

GitHub stores code and configuration, not video files. Heavy processing should run on a club-owned VPS, local machine or self-hosted runner rather than depending on GitHub Actions storage/runtime.

## Outputs

- Full VOD archive.
- Match highlights.
- Vertical clips.
- Tournament recaps.
- Player moments.
- Social captions.
- Blog/newsletter summaries.
- Sponsor drafts.
- Thumbnail prompts.

## Cost policy

The club pays for storage, bandwidth, transcription, AI video analysis, processing workers and backups. The credit wallet meters AI usage. Kick access must use approved official methods and comply with current platform terms.

## Setup upsells

- Quick Start: $49.
- Club Video Setup: $149.
- AI Content Setup: $299.
- Done-With-You Content System: $499.
