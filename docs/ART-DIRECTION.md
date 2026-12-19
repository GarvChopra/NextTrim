# Directing a music cut

Choose a track, set a start time and duration, then choose a style. Start with 20 seconds that include a change in energy. Check the opening, the first strong beat and the closing card before exporting.

| Style | What drives the composition | What to try |
| --- | --- | --- |
| Liquid horizon | Bass shapes the floating form, mids distort its surface and highs change reflections. | Start with an instrumental passage. Adjust the deformation and keep the middle of the shot free of text. |
| Type pressure | Timed words drive the shifting type composition. | Enter your own timed lines, correct the word cues and choose a contrasting accent. Without lyrics, the title supplies the words. |
| Record press | Cover art, cropped images, a circular reveal and a closing card form a release sequence. | Supply square cover art and a few related images. Change the call to action and inspect each crop. |

Choose a scene on the timeline to change its layout. Use layer controls for masks, start and end transforms, easing and beat response. These are two endpoints per layer. For more complex motion use separate timed layers or import an animated clip. WebGL 2 enables the 3D landscape. Devices without it render a simpler Canvas composition.

## Local checks

Run `node tests/art-controls.cjs` for editor controls and aspect ratios. With Chrome, Playwright, FFmpeg and the catalog media available, `node tests/art-ui.cjs` creates three MP4s through the interface. Back up existing review renders first as this replaces them. The timed lyric sheet is local to the review workspace. Without it the test uses sample text. Run `node tests/music-compare.cjs Tide Type Press` to compare decoded frames against the captured previews.

Use music and artwork you have permission to publish. Keep required credits in the exported work.
