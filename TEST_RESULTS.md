# PromoCut verification

## Music and motion

Real Chrome file inputs loaded three original instrumental tracks. Each was analyzed locally, rendered via the editor and downloaded from the results screen.

| Source | Estimated tempo | Output | Treatment |
|---|---:|---|---|
| Dawn, 16 s | 75 BPM | Dawn.mp4 · lyric | Romantic |
| Rush, 16 s | 150 BPM | Rush.mp4 · audio | Action |
| Afterglow, 32 s | 120 BPM | Afterglow.mp4 · announcement | Melancholic |
| Dawn reused with alternate metadata | 75 BPM | Horizon.mp4 · cinematic | Fantasy |

The Cyberpunk editor was captured in desktop and mobile viewports. The illustrative lyrics are timed overlays on instrumentals. The sample date, song names and artist are fictional.

FFprobe verified each downloadable MP4 at 720 × 1280 with H.264, 30 fps and 15 seconds of AAC audio. A frame scan decoded every export, downscaled luminance and compared consecutive frames. Contact sheets were reviewed visually at one-second intervals. The initial cinematic close-up cropped the face. Adjusting the foreground independently corrected it. The 85.4-second walkthrough includes the desktop and phone-sized layouts and three real exports, with local mode identified.

## Browser and provider tests

- Run `node browser.test.cjs` with Chrome and Playwright installed. It starts its own server on 4183, rewrites screenshots and core samples and checks playback, invalid WAV rejection, upload, artwork, multilingual text, timing edits, clipboard and three campaign downloads.
- Run `node --test providers.test.mjs` to test measured candidate bounds, media exclusion, storyboard validation and unavailable-provider handling. These are local validation and failure tests. No simulated response is used by the application.
- Additional development runs exercised MP3 and M4A decoding, LRC timing, square and landscape export, browser storage and project deletion.
- No live provider key was available during the tests. The walkthrough contains no claims of live AI output. Physical phone browsers, long variable-tempo recordings and every possible asset combination remain untested.
