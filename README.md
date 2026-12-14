![TrackCut — One song. Endless ways to promote it.](docs/assets/banner.jpg)

<p align="center">
  <img src="docs/assets/node.svg" alt="Node.js 24"> <img src="docs/assets/ffmpeg.svg" alt="FFmpeg"> <img src="docs/assets/export.svg" alt="MP4 at 30 fps">
</p>

<p align="center">
  <strong>Live site · Coming soon</strong> <!-- Replace with the public deployment URL -->
  &nbsp; · &nbsp; <a href="https://raw.githubusercontent.com/GarvChopra/PromoCut/main/docs/assets/TrackCut.mp4"><strong>Watch the 41-second demo</strong></a>
  &nbsp; · &nbsp; <a href="#quick-start">Quick start</a>
</p>

TrackCut turns a song into short promotional videos. Pick a highlight from the waveform, time the lyrics, and export a campaign with music, artwork and release details. The same editor creates vertical, square and landscape cuts.

[![TrackCut editing a lyric teaser and reviewing timed lines](docs/assets/editor.gif)](https://raw.githubusercontent.com/GarvChopra/PromoCut/main/docs/assets/TrackCut.mp4)

## Four cuts from the studio

Select a frame to open its 15-second MP4 with sound.

| Audio teaser | Lyric teaser | Announcement | Anime cinematic |
|:--:|:--:|:--:|:--:|
| [![Rush](docs/assets/Rush.jpg)](https://raw.githubusercontent.com/GarvChopra/PromoCut/main/docs/assets/Rush.mp4) | [![Dawn](docs/assets/Dawn.jpg)](https://raw.githubusercontent.com/GarvChopra/PromoCut/main/docs/assets/Dawn.mp4) | [![Afterglow](docs/assets/Afterglow.jpg)](https://raw.githubusercontent.com/GarvChopra/PromoCut/main/docs/assets/Afterglow.mp4) | [![Horizon](docs/assets/Horizon.jpg)](https://raw.githubusercontent.com/GarvChopra/PromoCut/main/docs/assets/Horizon.mp4) |
| **Rush** · Action | **Dawn** · Romantic | **Afterglow** · Melancholic | **Horizon** · Fantasy |

<table><tr><td width="32%"><img src="docs/assets/lyrics.gif" width="100%" alt="Dawn kinetic typography and layered anime scenery"></td>
<td valign="middle">

### Inside Anime Cinematic

In *Dawn*, the camera drifts past the foreground character as petals cross the frame. Each line enters through a mask, with individual words picking up the scene color.

Choose **Romantic, Melancholic, Cyberpunk, Fantasy or Action**. Use the included original illustrations or bring your own backgrounds, portrait and footage.

For precise line timing, import an LRC file. With plain text, adjust the estimated cues against the playhead. Word emphasis is interpolated within each line.

</td></tr></table>

## From first listen to final export

### Choose the moment

Start with the built-in demo or upload MP3, WAV or M4A. TrackCut measures tempo, onset strength, energy and repeated phrases to suggest an excerpt. You can move the start point yourself.

<img src="docs/assets/home.jpg" width="78%" alt="Desktop homepage with sample player"> <img src="docs/assets/mobile.jpg" width="20%" alt="Mobile homepage">

### Direct the scenes

The creative director maps four scenes to the track. With a provider connected, it interprets lyrics and proposes camera moves, transitions, colors and type. The screenshot shows the local analysis available without credentials. Vocal and chorus labels are estimates.

![Creative direction with the four-scene storyboard expanded](docs/assets/director.jpg)

### Edit to the beat

Audition a 15- or 30-second excerpt, change the framing and tune the motion while the track plays. On smaller screens the preview appears above the controls.

<img src="docs/assets/editor.jpg" width="78%" alt="Desktop video editor with waveform and composition controls"> <img src="docs/assets/phone.jpg" width="20%" alt="Mobile editor preview">

### Deliver the campaign

Export one video or queue the audio, lyric and release cuts together. Each MP4 pairs H.264 video at 30 fps with AAC audio. The campaign view also collects five YouTube titles, a description, hashtags and an Instagram caption. The recorded demo uses labeled templates and speeds up encoding.

![Completed campaign with playable exports and download controls](docs/assets/results.jpg)

## Quick start

Install **Node.js 24** and **FFmpeg** with ffprobe, libx264 and AAC on your PATH. The studio uses native browser modules and Node built-ins.

```sh
git clone https://github.com/GarvChopra/PromoCut.git
cd PromoCut
node server.mjs
```

Open `http://127.0.0.1:4180` in Chrome or Edge and choose **Try Demo**. On Windows you can also launch **Start-PromoCut.cmd**. Projects and media are stored in the current browser profile. Download finished cuts before clearing browser data.

### Optional AI configuration

Copy `.env.example` to `.env` beside `server.mjs`. Set at least one key from the providers below. TrackCut tries configured providers in order.

| Service | Server variable | Model |
| --- | --- | --- |
| [Google AI Studio](https://aistudio.google.com/apikey) | `GEMINI_API_KEY` | `gemini-3.1-flash-lite` |
| [Groq](https://console.groq.com/keys) | `GROQ_API_KEY` | `openai/gpt-oss-20b` |
| [OpenRouter](https://openrouter.ai/settings/keys) | `OPENROUTER_API_KEY` | `openrouter/free` |

Keep `FREE_ONLY=true`. Verify billing is disabled on each configured account before setting `FREE_ACCOUNT_CONFIRMED=true`. Restart the server and choose **Creative direction → Generate with AI**. Keep credentials in the ignored server environment file.

The consent prompt covers lyrics, metadata, notes and analysis summaries. Audio and artwork stay out of model requests. The server defaults to loopback. On a hosted deployment, the server processes uploaded audio for exports. [Render deployment](RENDER.md). [Provider policies and limits](AI.md)

## Architecture

![TrackCut pipeline from Web Audio through Canvas and FFmpeg to saved campaigns](docs/assets/architecture.svg)

The preview and export share a frame renderer. IndexedDB stores project state. The Node server queues one encode at a time. [Architecture notes](ARCHITECTURE.md) · [Test results](TEST_RESULTS.md)

## Intellectual Property & Licensing

Copyright © 2026 Garv Chopra. All Rights Reserved.

TrackCut is publicly visible for demonstration and evaluation. The [proprietary evaluation license](LICENSE) permits reviewers to inspect and run an unmodified local copy solely for assessment. Unauthorized commercial use, redistribution, modification, republication and reuse of original TrackCut material are prohibited. Ownership remains with Garv Chopra, subject to applicable assessment terms. Third-party materials retain their own terms.

## Credits

The implementation draws on published techniques from these projects. Their source code and media remain with the respective authors.

- **Audio and editing** · [Muvid](https://github.com/reeleehq/muvid), [Beat Synced Edit](https://github.com/ZiadAbdelkarim/beat-synced-edit), [Remotion music visualization](https://github.com/remotion-dev/template-music-visualization)
- **Lyric timing** · [LyriMotion](https://github.com/setyaraka/LyriMotion), [Phrasync](https://github.com/jaydemks/phrasync)
- **Art direction and sequencing** · [Lucid Motion](https://github.com/aniltanriverdiler/lucid-motion), [Music Video Maker](https://github.com/damdavid/music-video-maker), [Motion Reel](https://github.com/DeanSPN/motion-reel), [Music Video Director Skill](https://github.com/guigulaoshi/music-video-director-skill)

[Implementation research](REPOSITORY_RESEARCH.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)
