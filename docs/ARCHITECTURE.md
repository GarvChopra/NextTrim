# Local studio architecture

## Browser
The static shell loads public/app.js as a native ES module. A working project holds editable metadata, timed lines, style, asset Blobs, decoded analysis arrays and the latest encoded Blob per format. IndexedDB stores a structured clone when opening the editor, explicitly saving or completing a render. My Projects reads, updates and deletes those records. Media element URLs are temporary and scoped to the screen. Use the same browser profile and local origin to reopen a project.

## Timing and composition
public/engine.js decodes audio with Web Audio at 24 kHz and examines the stereo signal in 20 ms windows. It measures peaks and RMS and uses three approximate filtered bands to detect changes in energy. Onset autocorrelation estimates tempo and a phase search locates beats with small onset corrections. A central, pitched signal can indicate a voice or melodic instrument. Beat-aligned sections receive energy, repetition and intensity scores. Strong recurring phrases can be marked as possible choruses. Highlight windows combine these measurements. LRC cues use absolute song seconds. Plain lines divide the song evenly until edited.

The plan in public/motion.js aligns four story beats using local analysis or an optional validated AI plan. It subdivides them into editable shots based on pace and available beats. The mixer in public/workspace.js writes to the same composition used by export. public/reels.js draws procedural environments. Magnetic field uses public/light.js with a Canvas fallback. Environments are drawn with paths, moving lights and particles. Anime mode draws generated illustrations and an independent transparent foreground character with a separate camera trajectory. User images and footage can substitute for these layers. Short-clip focus and edit suggestions come from sparse luminance and contrast samples. No external video model runs.

One Canvas routine draws a frame at an absolute song time. Preview uses the media clock and export advances by 1/30 second per frame. The editor sends the audio Blob and batches of up to sixteen JPEGs to a loopback Node service. A single job streams frames through FFmpeg, trims music, applies an audio fade and encodes an MP4. FFprobe checks dimensions, frame rate, both codecs and duration. Temporary files are removed on completion, cancellation or idle expiry. A hard process termination can leave a temporary directory.

## Additional layers and queue

The shared Canvas renderer calls public/layers.js with the elapsed clip time. Video is muted and seeks to the frame time during export. A second audio source or a volume adjustment triggers a stereo OfflineAudioContext mix. Layer edits persist in IndexedDB. Named presets store look parameters and text in localStorage.

The client saves pending formats before requesting a FIFO reservation. A session may hold one ticket or job. Polling renews a waiting ticket for 20 seconds. The server checks available disk space before accepting media. Each upload, finish and cancellation must match the owner cookie. Queue state lives in one Node process. After an interruption My Projects can restart unfinished formats from the beginning. See [local capacity measurements](../REQUIREMENTS_AUDIT.md).

## Trust boundaries
Only public files are served. Node checks host and origin, caps request sizes, uses generated job identifiers and invokes local binaries with argument arrays. Keep media decoders current and run on a trusted computer. No user accounts, remote hosting or cross-machine synchronization are included.

providers.mjs builds an allowlisted text request after the consent step. Provider responses must pass field, title, color and style checks. The server supplies the chosen segment. The browser uses local templates when no provider succeeds. See AI.md for provider terms.

