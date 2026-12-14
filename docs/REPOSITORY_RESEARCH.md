# Rendering and editing research

PromoCut uses one browser Canvas composition for both playback and exported frames. Web Audio supplies timing data and local FFmpeg handles encoding. This keeps text shaping in the browser, avoids a second preview implementation and lets a developer run the app without model downloads.

## Review scope

After initial DNS failures, all nine repositories were shallow-cloned with sparse checkout into `work/research`. The review covered Git tree listings, root files, licenses, available package manifests, launchers, selected source files and public documentation. No repository code, media, installer, skill or package was incorporated into the product or run.

| Local revision | Static inspection notes |
|---|---|
| Lucid Motion `a2ebf90` | Next.js and GSAP. Lockfile flags install scripts for sharp, fsevents and unrs-resolver. |
| Muvid `4a7b654` | Hatchling build, Python 3.10+, plugin entry points for subgenres and lyric stages. |
| LyriMotion `24e8856` | Separate worker and API commands. Prisma migration scripts and dependency install hooks including Prisma engines. No license file in tracked tree. |
| Remotion template `bafdfc4` | Private [package](https://github.com/remotion-dev/template-music-visualization/blob/bafdfc4/package.json) explicitly marked UNLICENSED. React, Remotion CLI and media utilities. |
| Beat Synced Edit `48c09c9` | Python requirements include PySceneDetect and OpenCV in addition to the audio stack. |
| Music Video Maker `c4f4098` | Runs uv and npm workspaces together. Lockfile flags install scripts for esbuild and fsevents. [Python manifest](https://github.com/damdavid/music-video-maker/blob/c4f4098/backend/pyproject.toml) includes Anthropic and Demucs. |
| Motion Reel `9b68639` | Nested Remotion template, no root npm installer. [Plugin manifest](https://github.com/DeanSPN/motion-reel/blob/9b68639/plugins/motion-reel/.claude-plugin/plugin.json) confirms MIT. |
| Phrasync `4b56abb` | Windows launcher calls an installer if the virtual environment is missing. Requirements include WinRT bindings on Windows. |
| Director skill `66de7f0` | setuptools reads requirements including yt-dlp and Whisper and registers the mvd CLI. |

The four root npm manifests declare no preinstall, install or postinstall lifecycle commands. A limited pattern scan of checked-out root files excluding Markdown and npm lockfiles found no matching common API key or RSA private-key signatures, shell-enabled Python calls, PowerShell Invoke-Expression or curl-to-shell pipelines. This does not clear transitive dependencies or unchecked paths. Audit nested scripts, credentials and platform support before any future vendoring.

## Reference decisions

| Reference | License evidence | Useful design or component and decision |
|---|---|---|
| [Lucid Motion](https://github.com/aniltanriverdiler/lucid-motion) | README mentions MIT but also limits the fan project to education. No root license file visible in the listing. | Study its video-led navigation and GSAP entrances. Use original media and native transitions to keep the first page independent of Next.js and third-party branding. |
| [Muvid](https://github.com/reeleehq/muvid) | MIT | Its [manifest](https://raw.githubusercontent.com/reeleehq/muvid/main/pyproject.toml) separates a lightweight visualizer built around mixing and NumPy from optional AI dependencies. Keep onset tracking local and separate creative suggestions from frame production. Avoid an additional Python environment and metered generation. |
| [LyriMotion](https://github.com/setyaraka/LyriMotion) | No license confirmed | Its preview and editable cue workflow is a useful model. Use supplied timing or editable estimates to avoid the separate worker and Faster-Whisper download. |
| [Remotion music visualization](https://github.com/remotion-dev/template-music-visualization) | Template points to Remotion terms | Frame-indexed composition is useful for repeatability. [Remotion pricing](https://www.remotion.dev/pricing) specifies free eligibility for individuals and companies of up to three people, with a company license for ineligible entities. Studio eligibility is unknown. Use Canvas and FFmpeg instead. |
| [Beat Synced Edit](https://github.com/ZiadAbdelkarim/beat-synced-edit) | MIT | [beat_map.py](https://raw.githubusercontent.com/ZiadAbdelkarim/beat-synced-edit/main/beat_map.py) ranks non-overlapping windows by energy using NumPy and librosa. Treat high energy as an excerpt suggestion and let the musician override it. |
| [Music Video Maker](https://github.com/damdavid/music-video-maker) | MIT | The live composition preview in multiple aspect ratios is useful. Skip the Anthropic-dependent steps, model downloads, Remotion and optional Blender pipeline for the laptop build. |
| [Motion Reel](https://github.com/DeanSPN/motion-reel) | MIT for skill materials, separate renderer terms | Its beat-based cues and frame-strip review suggest a useful QA procedure. Sample before, during and after lyric boundaries and look for collisions or abrupt motion. Check stream metadata separately. |
| [Phrasync](https://github.com/jaydemks/phrasync) | Apache-2.0 with a NOTICE file | Its [app entry point](https://raw.githubusercontent.com/jaydemks/phrasync/main/app.py) separates alignment, analysis and local serving. Keep editable Unicode cues separate from animated text. Avoid bundling its Python and transcription stack. |
| [Music Video Director Skill](https://github.com/guigulaoshi/music-video-director-skill) | MIT, also indicated in [setup.py](https://raw.githubusercontent.com/guigulaoshi/music-video-director-skill/main/setup.py) | Its edit decision list separates narrative intent from timing and footage. Let the director suggest an aesthetic while measured audio controls timing. Exclude URL ingestion and automated installation. |

## Tradeoffs

Browser decoding depends on local codec support. Exporting frames to localhost costs bandwidth and CPU, particularly at 1080p. Energy analysis cannot identify a chorus with certainty, and line timing alone cannot establish accurate word boundaries. The deterministic renderer stays available when a language provider fails.

## Second implementation review

The six extracted files below were matched to the local revisions using Git blob hashes. Both Beat Synced Edit files were reviewed directly in the local checkout. These are candidate techniques for original code. For two other references, the local extracts of Hero.tsx and mvd/audio.py also match the Lucid Motion and Director Skill revisions above.

1. [Muvid onset envelope](https://github.com/reeleehq/muvid/blob/4a7b654/muvid/visualize/reactive.py#L133-L160) measures positive changes in frame-level log RMS, normalizes against the 92nd percentile and decays a peak over subsequent frames. Apply a bounded envelope to light and particle movement. Keep the camera on a slower clock to avoid exhausting the viewer.
2. [Music Video Maker tag parser](https://github.com/damdavid/music-video-maker/blob/c4f4098/backend/app/lyric_tags.py) maps section markers to the following timed lyric. It retains an instrumental intro when the first label comes late and merges short sections. Parse known structural tags separately from LRC timecodes and retain the source text for editing.
3. [Motion Reel lyric conversion](https://github.com/DeanSPN/motion-reel/blob/9b68639/plugins/motion-reel/skills/motion-reel/scripts/lyrics.py) expands repeated timestamps on one LRC line, sorts cues, subtracts the excerpt start and clips to the frame range. Test a line that starts before the excerpt and continues into it. Its transcription path requires a separate Whisper model.
4. [Beat Synced Edit segment ranking](https://github.com/ZiadAbdelkarim/beat-synced-edit/blob/48c09c9/beat_map.py#L28-L101) scores candidate windows with exclusion zones. The [edit planner](https://github.com/ZiadAbdelkarim/beat-synced-edit/blob/48c09c9/plan_edit.py#L199-L214) deliberately skips beats even in peak passages. Distinguish beats that move a visual element from the smaller set that trigger scene changes.
5. [Phrasync onset analysis](https://github.com/jaydemks/phrasync/blob/4b56abb/phrasync/audio_analysis.py#L231-L255) separates low-frequency percussion from changes in the 180–5200 Hz band. It estimates tempo from full-band autocorrelation and phase from percussion where available. A lead synth can occupy the same range as a voice. Surface uncertainty when identifying vocal passages.
6. [LyriMotion estimation](https://github.com/setyaraka/LyriMotion/blob/24e8856/apps/api/src/lyrics/lyrics.service.ts) filters empty lines, assigns equal time per line and rounds to hundredths. Its minimum-duration rule can extend cues beyond a short track. Clamp estimates to the available duration and preserve supplied timestamps.
7. [Remotion waveform](https://github.com/remotion-dev/template-music-visualization/blob/bafdfc4/src/Visualizer/Waveform.tsx) varies sample density with window duration and caps the sample count before constructing a smooth SVG curve. The transferable principle is to budget geometry against screen resolution. The template source remains excluded.
