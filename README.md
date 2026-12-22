![NextTrim — One song. Endless ways to promote it.](docs/assets/banner.jpg)

<p align="center">
  <img src="docs/assets/node.svg" alt="Node.js 24"> <img src="docs/assets/ffmpeg.svg" alt="FFmpeg"> <img src="docs/assets/export.svg" alt="MP4 at 30 fps">
</p>

<p align="center">
  <a href="https://nexttrim.in/"><strong>nexttrim.in</strong></a>
  &nbsp; · &nbsp; <a href="https://raw.githubusercontent.com/GarvChopra/NextTrim/main/docs/assets/NextTrim.mp4"><strong>Watch the 49-second demo</strong></a>
  &nbsp; · &nbsp; <a href="#quick-start">Quick start</a>
</p>

NextTrim turns a song into short promotional videos. Pick a highlight from the waveform, time the lyrics, and export a campaign with music, artwork and release details. The same editor creates vertical, square and landscape cuts.

[![NextTrim editing a lyric teaser and reviewing timed lines](docs/assets/editor.gif)](https://raw.githubusercontent.com/GarvChopra/NextTrim/main/docs/assets/NextTrim.mp4)

## Quick Idea Machine

Enter a song or film topic to generate five YouTube titles, a description and hashtags. Generate copy with NextTrim AI or choose a template.

![NextTrim Quick Idea Machine](docs/assets/ideas.jpg)

## Marketplace

Browse **55 tracks, 40 visuals and 27 starting compositions**. Preview vocal recordings by Josh Woodward and explore rap, folk and electronic releases. The [46 CC BY excerpts](docs/MUSIC.md) include artist and source credits in the exported video. The sung recording of [Auld Lang Syne](https://commons.wikimedia.org/wiki/File:AuldLangSyne.ogg) by Bautsch is CC0. Search by mood or genre, save favorites and use a track to start a new project. Original NextTrim assets are included for evaluation under the [project license](LICENSE).

![NextTrim marketplace with music previews and mood filters](docs/assets/discovery.jpg)

### Two edits from one song

These samples use the same demo recording. No artwork or video was uploaded. Click a frame to hear the result.

| Rain · Anime lyrics | Pulse · Music visualizer |
|:--:|:--:|
| [<img src="public/Rain-preview.jpg" alt="Rainy street with timed lyrics" width="240">](https://raw.githubusercontent.com/GarvChopra/NextTrim/main/public/Rain.mp4) | [<img src="public/Pulse.jpg" alt="Beat-driven artwork" width="240">](https://raw.githubusercontent.com/GarvChopra/NextTrim/main/public/Pulse.mp4) |

### Hear the layered mix

[Play the 15-second Studio export](https://raw.githubusercontent.com/GarvChopra/NextTrim/main/docs/assets/disappear.mp4) · Josh Woodward, *Disappear* ([credits](docs/MUSIC.md), CC BY 3.0). This 360p draft combines a vocal excerpt with Arc Light, a moonlit street image and moving dust.

## Four cuts from the studio

Select a frame to open its 15-second MP4 with sound.

| Audio teaser | Lyric teaser | Announcement | Anime cinematic |
|:--:|:--:|:--:|:--:|
| [![Rush](docs/assets/Rush.jpg)](https://raw.githubusercontent.com/GarvChopra/NextTrim/main/docs/assets/Rush.mp4) | [![Dawn](docs/assets/Dawn.jpg)](https://raw.githubusercontent.com/GarvChopra/NextTrim/main/docs/assets/Dawn.mp4) | [![Afterglow](docs/assets/Afterglow.jpg)](https://raw.githubusercontent.com/GarvChopra/NextTrim/main/docs/assets/Afterglow.mp4) | [![Horizon](docs/assets/Horizon.jpg)](https://raw.githubusercontent.com/GarvChopra/NextTrim/main/docs/assets/Horizon.mp4) |
| **Rush** · Action | **Dawn** · Romantic | **Afterglow** · Melancholic | **Horizon** · Atmospheric |

<table><tr><td width="32%"><img src="docs/assets/lyrics.gif" width="100%" alt="Dawn kinetic typography and layered anime scenery"></td>
<td valign="middle">

### Inside Anime Cinematic

In *Dawn*, the camera drifts past the foreground character as petals cross the frame. Each line enters through a mask, with individual words picking up the scene color.

Choose **Romantic, Melancholic, Cyberpunk, Fantasy, Action, Atmospheric or Lo-fi**. Use the included original illustrations or bring your own backgrounds, portrait and footage.

For precise line timing, import an LRC file. With plain text, adjust the estimated cues against the playhead. Word emphasis is interpolated within each line.

</td></tr></table>

## From first listen to final export

### Choose the moment

Start with the built-in demo or upload MP3, WAV or M4A. NextTrim measures tempo, onset strength, energy and repeated phrases to suggest an excerpt. Move the start point, select a format and choose **Preview video**. For a custom storyboard, use **AI creative direction**. In Advanced Studio, click the preview to place a headline. Split scenes at the playhead, adjust boundaries, reorder clips and save a look for reuse. Choose 360 for a draft or 720 or 1080 for delivery.

<img src="docs/assets/home.jpg" width="78%" alt="Desktop homepage with sample player"> <img src="docs/assets/mobile.jpg" width="20%" alt="Mobile homepage">

![Choose a song excerpt in Quick Create](docs/assets/quick.jpg)

### Direct the scenes

The local director maps four story beats into shorter shots. The default 15-second cut normally has seven shots. NextTrim AI interprets lyrics and proposes camera moves, transitions, colors and type. Vocal and chorus labels are estimates.

![Creative direction with the four-scene storyboard expanded](docs/assets/director.jpg)

### Live Style Mixer

**Pro Editor** opens the asset browser, preview and mixer together. Drag a background onto a timeline shot, or click it to set a project backdrop. Change the camera, type, lighting, particles or visualizer while listening. Save a look to reuse it in this browser.

**Storyboard** opens individual shots. **AI Director** opens a prompt panel with optional remote suggestions and a limited, offline keyword editor. Preview, mix and export work with remote AI disabled.

![Live Style Mixer and effect previews](docs/assets/mixer.jpg)

### Edit to the beat

Audition a 15- or 30-second excerpt, change the framing and tune the motion while the track plays. Open **Layers** to add text, footage, images or audio. Drag a selected element on the canvas and set its end position to animate it. Adjust mix levels, opacity and blend modes independently. Save your look and text as a reusable template.

<p align="center"><img src="docs/assets/studio-after.jpg" width="77%" alt="NextTrim desktop Studio with Anime Cinematic preview"><img src="docs/assets/studio-mobile.jpg" width="20.85%" alt="NextTrim mobile Studio"></p>

### Deliver the campaign

Export one video or queue the audio, lyric and release cuts together. Each MP4 pairs H.264 video at 30 fps with AAC audio. The campaign view also collects five YouTube titles, a description, hashtags and an Instagram caption. The recorded demo uses labeled templates and speeds up encoding.

![Completed campaign with playable exports and download controls](docs/assets/delivery.jpg)

[Mobile campaign](docs/assets/delivery-mobile.jpg) · [Studio verification and limitations](docs/STUDIO.md)

## Quick start

Install **Node.js 24** and **FFmpeg** with ffprobe, libx264, AAC, drawtext and the platform font (Arial on Windows or DejaVu Sans on Linux). See [account setup and review limits](docs/ACCOUNTS.md) before testing exports.

```sh
git clone https://github.com/GarvChopra/NextTrim.git
cd NextTrim
npm ci --ignore-scripts
node server.mjs
```

Open `http://127.0.0.1:4180` in Chrome or Edge and choose **Try Demo**. On Windows you can also launch **Start-NextTrim.cmd**. Projects and media are stored in the current browser profile. Download finished cuts before clearing browser data.

### Lyrics and timing

Try **Watch demo** in Studio to preview an animated lyric cut without changing your project. Click the title in the toolbar to rename it or select **Hide title**. Choose **Lyric Teaser** to add text, then **Edit lyrics** to adjust cues and accent individual words.

On upload, music-metadata reads tags in a browser worker. Embedded lyrics take priority. For tagged songs, automatic matching sends only title and artist to [LRCLIB](https://lrclib.net/docs). Turn this off before uploading private releases. The browser checks duration within two seconds. Plain lyrics have estimated timing. Matches and local transcripts are cached in this browser for seven days, misses for ten minutes.

Use **Find lyrics** to search by title and artist. If there is no match, use **Extract lyrics from audio**. Voiceover and speech extraction default to **Auto**. The browser checks up to the first 30 seconds of the selected audio for English or Hindi. Hindi speech appears in Roman letters (Hinglish). Choose **Hinglish**, **Hindi** (Devanagari), or **English** to override detection before extracting again. This changes transcription and script, without translating the speech. Previously saved captions stay unchanged until replaced. Mixed speech, names and Roman spelling may need corrections.

In Studio, closing the lyric sheet leaves extraction running in the open tab. Reopen Lyrics to review the result or stop an active extraction. On-device extraction reuses the speech model for up to 90 seconds between requests.

Optional hosted captions use the existing Groq integration. Set `NEXTTRIM_FAST_CAPTIONS=1` with `GROQ_API_KEY`, `FREE_ONLY=true` and `FREE_ACCOUNT_CONFIRMED=true` for a confirmed free account. Users must select **Fast captions · Send selected audio to Groq** before extraction. Only the selected audio (up to five minutes) is sent through the server, as mono 16 kHz WAV. Provider availability and quota apply.

The browser loads Transformers.js and multilingual Whisper on demand and processes up to five minutes on device. First use requires internet access for Whisper Small (around 250 MB) or Whisper Base for manual English (around 77 MB). Recognition can miss or mishear singing. Review each timed line and confirm permission before export. On localhost, a configured whisper.cpp CLI and multilingual model take precedence and respect the selected speech language. Set `NEXTTRIM_WHISPER_BIN` and `NEXTTRIM_WHISPER_MODEL` to their absolute paths to use that option.

### NextTrim AI

Check availability in **Settings**. Generation asks for permission before sending a topic or song details for processing. Audio and artwork stay out of AI requests. The rendering server receives audio during export.

[Server setup](docs/AI.md) · [Render deployment](docs/RENDER.md)

## Architecture

![NextTrim pipeline from Web Audio through Canvas and FFmpeg to saved campaigns](docs/assets/architecture.svg)

The preview and export share a frame renderer. IndexedDB stores project state. The Node server runs one encode at a time with up to eight waiting reservations. [Architecture notes](docs/ARCHITECTURE.md) · [Test results](docs/TEST_RESULTS.md)

[Local verification, benchmarks and remaining work](REQUIREMENTS_AUDIT.md) · [Earlier engineering report](docs/UPGRADE.md)

## Known limitations


Tempo can land at half or double speed on syncopated recordings. Some marketplace tracks include a curated BPM. Vocal and chorus indicators are estimates. Each storyboard shot can receive an alternate take or replacement image. Extra video layers play muted. Import sound separately to mix it. The server handles one export at a time.

## Intellectual Property & Licensing

Copyright © 2026 Garv Chopra. All Rights Reserved.

NextTrim is publicly visible for demonstration and evaluation. The [proprietary evaluation license](LICENSE) permits reviewers to inspect and run an unmodified local copy solely for assessment. Unauthorized commercial use, redistribution, modification, republication and reuse of original NextTrim material are prohibited. Ownership remains with Garv Chopra, subject to applicable assessment terms. Third-party materials retain their own terms.


### Third-party credits

GSAP and ScrollTrigger © GreenSock, used under the [GSAP Standard License](https://gsap.com/standard-license/). The original notices remain in the bundled scripts. [Recording credits](docs/MUSIC.md) list the artists, sources and edits for the [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) excerpts. [Auld Lang Syne by Bautsch](https://commons.wikimedia.org/wiki/File:AuldLangSyne.ogg) was converted to MP3 under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

Node.js, [FFmpeg and FFprobe](https://ffmpeg.org/legal.html) and Playwright are installed separately.
