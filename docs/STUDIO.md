# Studio verification · 17 December 2026

[Before](assets/studio-before.jpg) · [After](assets/studio-after.jpg) · [Mobile](assets/studio-mobile.jpg) · [Live mixer](assets/mixer.jpg) · [Campaign](assets/delivery.jpg)

## Use the workspace

1. Open Try Demo, or choose Create, select a song and press Preview video. The app computes tempo and recommends a highlight on the device.
2. Pick a tab in the asset rail. Search and filter the collection. The order uses a simple match against project mood, genre, prompt, style and tempo tags. Hover to audition motion and use Play excerpt to listen with the current composition. Clicking a visual sets the whole backdrop. Dropping it onto the timeline assigns a shot. Local files can be dropped in Uploads. A music replacement asks for confirmation before clearing old cue and export data.
3. In the mixer, change type, camera, color, lighting, texture, spectrum, particles, treatment and transitions independently. Undo mix, Undo layer and timeline undo have separate histories. Save look stores design settings and text in this browser. Save project keeps uploaded media.
4. Use Storyboard for individual takes. Click a timeline shot to choose a specific camera or transition. Adjust scene boundaries, split clips, scrub the waveform and click a lyric cue to edit timing.
5. AI Director offers an optional consent-based request. Local edit uses keyword matching for selected changes including rain, anime, warmth, pacing and typography. Review the proposal and apply or undo it. AI generation is never required to render a project.
6. Export the current format or use Output for resolution and campaign settings. Keep the tab open. You can write campaign copy during encoding. In the results, select a scene, regenerate it, switch between the latest and previous cut, save a PNG, or download video and text.

## Evidence

- **Offline creation** — A one-click demo reached the mixer in 1.46–2.05 seconds in local Chrome runs. This measures the click to the workspace becoming visible, not a universal performance guarantee. The offline mixer test rejected unexpected requests to AI endpoints. It dragged a background onto one scene, compared preview pixels before and after undo and redo, used audio audition and added a text layer to the composition before exporting a draft.
- **Song only** — The creative test used demo.wav and plain lyrics with no uploaded image or clip. It checked seven shots, a slow five-shot edit, template filtering, a backdrop swap, a three-file batch import and two 15-second vertical H.264/AAC exports at 720 × 1280. The homepage copies are compressed to 540 × 960. [Rain](../public/Rain.mp4) and [Pulse](../public/Pulse.mp4) are playable examples. One live direction request returned HTTP 200 and was applied and undone. Subsequent regression runs disabled remote generation.
- **Marketplace** — 55 tracks include eight project originals, one CC0 song and [46 edited CC BY excerpts](MUSIC.md). The 17 additional excerpts came from archive albums 117652, 183292 and 198973. Album license, embedded source tags and source file MD5 were checked. Discovery labels use recording descriptions and tags, without automated vocal separation or independent rights clearance. Only the traditional CC0 selection includes a lyric sheet. The 18 new backgrounds are procedural. The library now offers 40 visuals and 27 templates.
- **Responsive review** — Chrome screenshots covered home, Quick Create, Idea Machine, Projects, Settings, Studio, Director, Storyboard and all marketplace tabs at 1440, 820 and 390 px. The delivery test reproduced the Airplane Mode case at 1365, 1024, 820 and 390 px. It checked aligned columns or stacking, a PNG download, editable campaign copy, fullscreen, scene regeneration and previous-version playback.
- **Rendering** — The core campaign test checked three 15-second 720 × 1280 MP4 downloads at 30 fps using FFprobe. Two simultaneous 15-second layered draft requests completed in 16.4 and 34.9 seconds in one run. The single encoder serves them serially.

## Reproduce from the repository root

Use Chrome and Playwright with Node and FFmpeg installed. The creative test requires an explicit --live flag to send a synthetic example for optional direction. Leave it off for offline testing.

~~~sh
node --test tests/providers.test.mjs tests/queue.test.mjs
node tests/layout.test.cjs
node tests/mixer.test.cjs
node tests/creative.test.cjs
node tests/delivery.test.cjs
node tests/browser.test.cjs
node tests/multitrack.test.cjs
node tests/recovery.test.cjs
~~~

## Boundaries

Canvas composes the frames. Magnetic field can use a WebGL shader and falls back to Canvas. WebCodecs VideoFrame is optional for still capture. MP4 encoding uses local FFmpeg. There is no paid footage generator, Three.js dependency or new remote rendering service. These checks used desktop browser viewports, not physical phones. No benchmark against a competitor was performed.

The AI panel edits structured fields, not arbitrary instructions or a long-term conversation. A single shot edit preserves other decisions but re-encodes the MP4. Only the most recent previous export per format is retained. Rendering cannot continue after closing the tab. Project storage and queued recovery remain local. Production configuration was excluded.
