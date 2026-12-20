# Local release checks

Test environment used Windows, Node 24.16, installed Chrome with Playwright, local SQLite, file-based verification mail and FFmpeg. No production database, email sender or live payment was used.

## Film review

- [60 films](FILMS.md) in eight collections. The added films have 25 Free and 35 Creator entries. Source register and limitations are in [film licenses](FILM-LICENSES.md).
- Three isolated localhost servers tested 20 films each. Each signed-in Free account requested all 60 edit definitions before a local Creator membership fixture was applied. All 35 restricted definitions returned 403 and all 25 free entries returned 200. Creator memberships were test database fixtures, not purchases.
- In Chrome, all 60 passed frame comparisons at 180×320, 320×180 and 240×240 with lyric, typeface, zoom, lyric size and timing changes. Additional checks included seeking away and back, word timestamp changes, cut speed, beat response and footage replacement. These comparisons detect changes in output. They do not establish syllable accuracy on untimed vocals.
- All 60 rendered 180 frames through the local export queue, with server checks for H.264 and AAC streams, duration, dimensions and 30 fps. All 60 deducted one credit each. Each 6-second run used a 360×640 canvas and the bundled audio sample. Drawing, JPEG encoding and frame submission averaged 7.84 seconds in the concurrent run. This timing excludes final muxing and is not a production throughput estimate.
- All 60 preview MP4s loaded and sought to 3.24 seconds in a local review gallery. The actual Marketplace modal and Quick Create selection were exercised on sample films. The film harness and the UI share the same draw and frame-preparation functions.
- Last Platform was also tested end to end via the UI on Free. Uploaded audio, enhanced LRC, opening Studio, replacing the second scene with a local video and downloading were exercised. The 15-second 720×1280 download has 450 H.264 frames plus AAC. Remaining credits changed from 10 to 9.
- Plain lyric timing is estimated. Ordinary LRC fixes line starts, enhanced LRC supplies word starts. Use the timing editor to correct estimated lines before release. Timed lines should cover the selected excerpt.
- This is a library of edits drawn from a shared 54-shot stock pool. Anime treatments use contour and color processing of real footage. They do not contain commissioned character animation. Review taste, crops and legibility with actual artist assets. The short samples do not exhaust every later scene, device, codec, language or duration. No per-film 1080p export or physical-device benchmark was performed.

## Regression results

- Production build passed with npm run build. The build copied source files and installed production dependencies. A subsequent CSS-only change exposed the Quick Create control for signed-in desktop users in Projects, Marketplace and Quick Create. It was covered by browser tests.
- 12 Node tests passed across migration, payments, Razorpay, providers and queue. Coverage included replay, tampering, ownership, webhook rejection, activation gates and cancellation. Razorpay was tested with local fixtures only.
- Browser account tests passed for registration, email verification, two-user isolation, logout, password reset, deletion, export recovery, cancellation, exhaustion, watermark and admin authorization. The account dashboard displayed an empty purchase history on a new account.
- Marketplace tests covered guest and Free restrictions, Creator access, playback of each new vocal preview, plan filters and Studio selection. AI access covered guest, Free, Creator and revoked membership. The full premium songs and Creator film recipes require server authorization. As with any downloadable editor, a user can record an audition or retain material already delivered. The encoder cannot infer undisclosed third-party assets in arbitrary JPEG frames.
- Studio flow passed on the existing sample and a custom cut, including recovery from invalid uploads, timing changes and download. Audio correlation with the reference at zero offset was 0.99965 and 0.99971 respectively. Existing Rain and Pulse exports passed. Lyrics and draft isolation tests passed after updating navigation selectors and waiting for new upload inputs. The LRCLIB test is a local response fixture.
- Screenshots used 1400×936 and 390×844 Chrome viewports. The sampled views had no document-level horizontal overflow. Physical mobile checks, independent music rights clearance, production capacity and Render deployment health remain outside these local tests.

## Reproduction

With Node 24, Chrome, FFmpeg, Playwright and npm dependencies available, run node tests/collections.cjs for browser comparisons. Set ENCODE=1 for the full local export loop. Set REVIEW_DIR to an existing output directory for JSON and MP4s. PRINTS=1 regenerates committed film stills. The other tests are in tests/accounts.cjs, tests/creator-marketplace.cjs, tests/creator-ai.cjs, tests/studio-flow.test.cjs, tests/creative.test.cjs, tests/lyrics.test.cjs and tests/draft-isolation.cjs. Run the Node suites with node --test tests/migration.test.mjs tests/payments.test.mjs tests/razorpay.test.mjs tests/providers.test.mjs tests/queue.test.mjs. Use isolated local test settings and no live secrets.
