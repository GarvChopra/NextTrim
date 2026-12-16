> Historical report. See [current local results and limitations](../REQUIREMENTS_AUDIT.md).

# NextTrim studio upgrade · 16 December 2026

## Findings and priorities

The public homepage, Idea Machine, Marketplace, My Projects, Settings, Create and demo editor loaded in Chrome at https://nexttrim.in before this release. The public health endpoint returned false. It exposes only availability, so the exact production cause requires the Render service environment and logs. The workspace had three configured keys, free-only enabled and account confirmation disabled. After owner confirmation, local generation was enabled in the ignored environment file. No secrets or permission flags were committed.

Model directory checks returned HTTP 200 and listed all three configured IDs. A public listing alone cannot prove authentication or a particular account's quota. A live local Idea Machine request returned five titles, description and hashtags. A separate creative request returned four scenes. Chrome then exercised both endpoints with live generation and got 200 responses. The custom rainy city prompt returned city, large and slow. The editor applied city and 132% text size. Successful calls used the first eligible service. Failover tests used mocks. Live free access through every alternative remains unverified.

The Render service owner should confirm FREE_ONLY=true, FREE_ACCOUNT_CONFIRMED=true only for verified free accounts with billing disabled, and at least one matching server key from [server configuration](AI.md). Restart with the saved environment. Check the private readiness log and repeat a real idea request. The public page cannot change server credentials. Model overrides outside the pinned allowlist remain blocked.

## Changes

- Shared in-flight AI requests and ten-minute bounded cache remain active. Each transient 502/503/504 without Retry-After gets one retry inside the original timeout. Other errors use existing fallback and cooldown logic. Settings exposes readiness only. Startup and service-unavailable logs contain status categories without request text, tokens or secrets.
- Custom prompts select validated composition properties. Existing procedural scenes provide the visuals. Edit generated settings under Text & motion. Scene split, move, adjacent duration adjustment, undo and redo affect both canvas preview and MP4. History is scoped to timeline changes during the current editor session. A saved preset stores one look locally.
- Music previews now have seekable waveforms. The library includes a vocal track, sorting, five new original backgrounds and eight additional compositions. Quick Create bypasses creative direction when a user wants the default treatment.
- Browser snapshots are captured in groups of up to three. Ordered uploads overlap drawing the next batch. The original serial loop awaited every JPEG and every ten-frame POST. The encoder retains 30 fps, JPEG quality 0.93, H.264 CRF 18 and AAC at 192 kbps. A 360-pixel short edge is available for drafts. Browser analysis is reused for the same Blob. Song upload and completed MP4 transfer now stream to and from disk.

## Local measurements

Windows, Node 24, Chrome, native FFmpeg. Two-second synthetic test excerpt from the included demo, 720 × 1280 Anime Cinematic, one export at a time. Browser requests for the homepage ran during rendering. Measured from export click to result video element. Baseline server and client sourced from 961219e. The paired test intercepted JS files locally in both runs.

| Measurement | Baseline | Upgrade |
| --- | ---: | ---: |
| Start through Chrome launch and homepage previews | 2160 ms | 2444 ms |
| Upload to analyzed excerpt | 69 ms | 85 ms |
| Export to result | 4396 ms | 3025 ms |
| Begin request including upload and probe | 333 ms | 341 ms |
| Finish request including verification and transfer | 597 ms | 759 ms |
| Node CPU user + system during export | 1359 ms | 1234 ms |
| Highest sampled Node RSS during browse bursts | 140 MiB | 144 MiB |

A single paired run improved elapsed export time by 31%. Other runs varied, including an early 25.8 s outlier with a 22.6 s begin request. This is a local observation, not a production guarantee. CPU and RSS exclude Chrome and FFmpeg. Analysis includes decode. Separate decoder, individual frame, worker CPU and hosted cold-start timings remain unmeasured.

| Parallel requests | Homepage burst wall time | HTTP errors | Concurrent render admission |
| ---: | ---: | ---: | --- |
| 5 | 56 ms | 0 | 1 accepted, 4 busy |
| 10 | 76 ms | 0 | 1 accepted, 9 busy |
| 25 | 51 ms | 0 | 1 accepted, 8 busy, 16 throttled |
| 50 | 90 ms | 0 | 50 throttled |

The two tests were separate. Render submissions shared one local address and a cumulative one-minute window. Each accepted job was cancelled after admission. These are burst tests, not independent users or simultaneous successful encodes. There is no queue delay because excess jobs are rejected. A separate 15 s vocal lyric draft completed. Mobile emulation exercised cancellation. Chrome at 1366 and 390 pixels verified waveform preview, track selection, Quick Create, five clips after splitting, undo, redo, reorder and no horizontal overflow. Five provider regression tests passed. The 49 s walkthrough used real campaign exports with accelerated playback and template copy.

## Limits and storage

One active export per process. Each address gets 24 attempts and 10 admitted starts per minute. AI endpoints share six requests per address per minute and 60 per process per hour. These are request caps, not token limits. The final forwarded address is used on Render. Verify proxy behavior against production logs before scaling. Limits and caches reset on restart. Export access uses a random job identifier. No public file directory or arbitrary URL fetch is offered. Inputs use fixed filenames, demuxer and protocol restrictions, FFprobe checks and bounded frame sizes. Maximum song size is 150 MiB and video frame traffic is capped at 1200 MiB per job. Temporary files are removed on completion, cancellation, handled errors or periodic expiry after 90 seconds idle or 15 minutes total. Abrupt process termination can leave temporary files. A single process can still hit memory or CPU pressure. This is an implementation review, not a penetration test.

Projects, uploads and exports use per-origin browser IndexedDB. A preset and library preferences use local storage. They persist until removed, cleared or evicted and are visible to anyone using that browser profile. Download important MP4s. There is no hosted project backup. Thumbnails are generated from project media. Jobs and progress are ephemeral. For multi-instance use, add authentication, a shared limiter and durable queue, isolated workers, database ownership checks and private object storage with signed URLs and lifecycle deletion. A paid worker plus storage requires separate approval. Render lists entry compute around USD 7/month and 1 CPU with 2 GB around USD 25/month per service, excluding other charges. [Pricing](https://render.com/pricing). The current plan and production capacity are unverified.

## Rights and remaining work

[Auld Lang Syne](https://commons.wikimedia.org/wiki/File:AuldLangSyne.ogg) is a traditional song with a sung performance by Bautsch, 10 March 2025, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The recording was transcoded to MP3. The included traditional text has approximate editable timing. The NextTrim evaluation license covers original material only. The new backgrounds are original procedural art. No additional third-party recording was bundled from [Jamendo](https://developer.jamendo.com/v3.0), [FMA](https://freemusicarchive.org/) or [ccMixter](https://ccmixter.org/). A larger catalog needs per-recording and composition rights review. Relevant references include [Commons audio](https://commons.wikimedia.org/wiki/Commons:Audio), [model pricing](https://ai.google.dev/gemini-api/docs/pricing), [rate limits](https://console.groq.com/docs/rate-limits), [free routing](https://openrouter.ai/openrouter/free) and [render profiling](https://www.remotion.dev/docs/performance).

Further work includes more licensed vocals, independent multitrack layers, additional preset slots, durable job recovery, project backup, physical phone testing, hosted profiling and verification of production AI credentials and quota. Do not use these results to size a public campaign.
