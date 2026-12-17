# NextTrim local requirements audit

[17 December Studio update and current test evidence](docs/STUDIO.md)

The following baseline predates the Live Style Mixer.

16 December 2026 · Windows, desktop Chrome and simulated mobile viewports. All paths below are relative to this repository. Public hosting and deployment configuration were excluded by request.

[Before](docs/assets/studio-before.jpg) · [After](docs/assets/studio-after.jpg) · [Mobile](docs/assets/studio-mobile.jpg) · [Marketplace](docs/assets/discovery.jpg) · [Quick Create](docs/assets/quick.jpg) · [Results](docs/assets/delivery.jpg) · [15-second layered MP4](docs/assets/disappear.mp4)

## Product and engineering checks

| Original requirement | Status | Source | Test evidence | Limitations and remaining work |
|---|---|---|---|---|
| 1. Local AI and quota controls | Complete | providers.mjs, server.mjs | Local browser returned HTTP 200 for real generation. Five provider tests exercised billing guards, schema checks, cache, cooldowns and quota exhaustion. | Availability depends on free capacity. Live account tests were limited to avoid consuming quotas. |
| Public AI, deployment and production monitoring | Blocked | Outside local scope | No production check this round | Deferred by owner. Public availability remains unverified. |
| 2. At least 30 distinct recordings, including vocals | Complete | public/catalog.js, public/music, public/library.js | 38 tracks in two browser sizes. Selected Disappear by Josh Woodward and exported a cut. 29 source MP3 checksums matched archive records and both release metadata and file tags indicated CC BY 3.0. | [Credits and changes](docs/MUSIC.md). Metadata does not independently establish chain of title. Keep the on-screen credits when sharing. |
| Genres, translated or licensed lyrics and discovery | Partial | public/library.js, public/catalog.js | Four Rap results, artist search, preview waveform and Studio handoff. Pop, folk, electronic, rap and multilingual recordings plus original cinematic and anime instrumentals. | Only Auld Lang Syne has bundled traditional lyrics. No verified Hindi selection or separate lyric permissions for the added releases. Artwork is illustrative. BPM varies by source. |
| 3. Visual library and previews | Partial | public/library.js, public/layers.js, public/motion.js | 22 items, including seven procedural effects. Rain preview opened at 390 and 1440 px. | Additional live-action urban and nature footage still needed. |
| 4. Multitrack, independent timing and audio mixing | Partial | public/layers.js, public/app.js, public/motion.js | multitrack.test.cjs adds text, image, audio and video, plays and exports both sessions. recovery.test.cjs drags, trims, undoes, redoes and reloads a layer. | 12 extra layers, 32 MiB per imported layer. Video sound requires a separate audio track. In/out controls schedule playback from source zero. No ripple edit or detached audio. |
| Typography, scene editing, transitions and effects | Partial | public/app.js, public/motion.js, public/layers.js | Split, order, undo, redo, canvas placement, saved position and rendered anime lyrics exercised. | Two position endpoints, preset motion, opacity, blend modes and filters. No arbitrary curves or unified history across every inspector. |
| 5. Modular templates and user presets | Partial | public/library.js, public/app.js | 20 starters. Saved named Rain look with text and checked restored state after reload. | Local presets store style and text. Keep media in the saved project. Some requested genres of templates still lack a dedicated design. |
| 6. AI custom direction | Partial | providers.mjs, public/app.js | Live prompt produced four scenes, city, snow, upper headline and 125% type after fixing relative sizing. | Bounded renderer controls. No unrestricted generated footage or general conversational layer editor. |
| 7. Quick Create and advanced path | Complete | public/app.js, public/studio.css | Uploaded WAV, selected excerpt, opened Quick Create, expanded layers, generated and reopened an export. | Advanced controls use expandable panels. |
| 8. Export performance | Partial | public/app.js, public/layers.js, server.mjs | Two unchanged export clicks made one encode request. See timed runs below. | Cold runs vary. Per-phase CPU profiling and more efficient video seeking remain. |
| 9. Admission, cancellation and overload | Complete | server.mjs, queue.test.mjs, load.test.mjs | Duplicate blocked, owner cancellation succeeded, cross-session access denied, overload returned 429. See burst data below. | Bounded single-process queue. Admission checks temporary disk headroom. |
| Parallel workers, durable queue and cluster scaling | Not Implemented | server.mjs | One simultaneous encoder by design | Worker isolation and shared queue state needed for multiple instances. |
| 10. Project persistence and interrupted work | Partial | public/app.js, recovery.test.cjs | Aborted a queue request, reloaded, restarted via My Projects, verified playback and restored layer timing. | IndexedDB tied to origin and browser. Restarts unfinished formats from frame zero. Browser eviction can erase work. |
| Persistent cloud media and backups | Not Implemented | None | No remote storage used | Needs a storage service, identity and retention policy. |
| 11. Security, storage and abuse prevention | Partial | server.mjs, providers.mjs | Ownership, quotas, input rejection, overload and cancellation tests. Session cookie, request limits, stream bounds and temporary cleanup. | Anonymous browser sessions. No account-level quotas or external security assessment. Abrupt termination may leave temporary files. |
| 12. Responsive UX | Partial | public/studio.css, public/app.js, public/library.js | Desktop and 390 px previews, upload, navigation, marketplace, editor, export, project recovery and results. No horizontal overflow on tested editor pages. | Physical phones, assistive technology, all error states and full cross-browser visual review still needed. |
| 13. Idea Machine and campaign copy | Complete | providers.mjs, public/app.js | Real local generation returned titles, description and hashtags. Provider tests checked reuse and Retry-After. | Requires user consent and available quota. |
| 14. Local QA and traffic | Partial | browser.test.cjs, queue.test.mjs, load.test.mjs, benchmark.cjs | Browser regression covered invalid and valid uploads, lyrics, clipboard and three 15-second 720p campaign formats. Anime tested separately. | No sustained multi-host or 50 concurrent full-length encode claim. |
| 15. Documentation and examples | Partial | README.md, docs/MUSIC.md | Updated screenshots, layered MP4, credits and reproducible tests. | The 49-second walkthrough predates layer editing. |

## Real exports

Each value is seconds from clicking Export to the campaign player. Both runs used a fresh Chrome page per case, Anime Cinematic lyrics, added headline and text, moon image, dust video and a second audio source. The server checks H.264, AAC, dimensions, duration and 30 fps via FFprobe.

| Cut | First run | Repeat run | Repeat Node CPU seconds | Repeat Node peak RSS MiB |
|---|---:|---:|---:|---:|
| 15 s 720p | 22.000 | 13.768 | 2.423 | 167 |
| 15 s 1080p | 33.999 | 23.723 | 4.218 | 164 |
| 30 s 720p | 24.056 | 22.162 | 4.860 | 143 |
| 30 s 1080p | 53.131 | 46.973 | 7.655 | 165 |

CPU is process user plus system time. RSS sampled every 200 ms includes the Node test driver and server, excluding Chrome and FFmpeg. Two runs cannot establish a speedup. Video seeking, canvas capture, JPEG transfer and encoding remain on the critical path. The browser mixes extra sound offline and pipelines captures. An unchanged in-session export can reuse a completed Blob. Regenerate bypasses reuse.

## Local burst tests

Each row launches a fresh server. Separate sessions from one loopback address race for reservations before any begins. Each admitted job submits audio and 30 test-pattern JPEGs for one second of 360 × 640 video. The server encodes and probes each result. A homepage request runs during each finish request.

| Sessions | MP4 completed | HTTP 429 | Max wait ms | Max encode request through download ms | Max homepage ms |
|---:|---:|---:|---:|---:|---:|
| 5 | 5 | 0 | 2407 | 598 | 4 |
| 10 | 8 | 2 | 4253 | 628 | 5 |
| 25 | 8 | 17 | 4292 | 668 | 15 |
| 50 | 8 | 42 | 5300 | 854 | 5 |

No admitted job failed in these samples. In a separate two-browser burst with actual 15-second layered drafts, the first player appeared at 12.139 s and the second at 23.850 s. Jobs ran serially.

## Reproduction

Use Node 24, FFmpeg and FFprobe. Browser scripts require Playwright and Chrome. Use an isolated test profile. The commands below do not require live AI access.

~~~sh
node --test tests/providers.test.mjs tests/queue.test.mjs tests/load.test.mjs
node tests/browser.test.cjs
node tests/multitrack.test.cjs
node tests/recovery.test.cjs
node tests/benchmark.cjs
~~~
