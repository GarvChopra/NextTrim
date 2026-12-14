# PromoCut AI

One song. Endless ways to promote it.

[Watch the 85-second desktop and mobile demo](Moon-Devs-Demo.mp4) · [Lyric video](samples/Dawn.mp4) · [Audio teaser](samples/Rush.mp4) · [Announcement](samples/Afterglow.mp4) · [Cinematic](samples/Horizon.mp4)

![Anime Cinematic in the editor](screenshots/anime.png)

## Run locally

Install Node.js 24 and FFmpeg with ffprobe, libx264 and AAC on PATH. On Windows double-click **Start-PromoCut.cmd**. Alternatively run `node server.mjs` here and open [localhost](http://127.0.0.1:4180/) in Chrome or Edge. No production npm packages are required.

1. Choose **Try Demo** or upload music in **Create**. Add lyrics as text or LRC, and optionally supply artwork, a portrait, a logo or footage.
2. Select **Anime Cinematic** and choose Melancholic, Cyberpunk, Romantic, Fantasy or Action. Inspect the four-scene plan, adjust the excerpt and correct lyric timing.
3. Export a single MP4 or the three core formats. **Campaign & copy** holds downloads, five titles, a description, hashtags and a caption. Save projects in the same browser profile.

## AI setup

Copy .env.example to .env if needed. Add a free-account key for Gemini, Groq or OpenRouter, confirm billing is disabled and set FREE_ACCOUNT_CONFIRMED=true. Keep FREE_ONLY=true. Restart Node. Choose **Creative direction → Generate with AI** and review the text-sharing prompt. [Provider details and privacy](AI.md).

Without credentials, audio analysis and exports still work. Copy is labeled as local templates. The demo shows this mode. No music or artwork is sent to a language model.

## Design and engineering

The cinematic landing page leads into a three-panel editor with the current cut in the center. On mobile the preview comes first. Web Audio estimates rhythm and section changes. A shared Canvas renderer uses that timing for camera moves, layered illustrated scenes, particles and type. FFmpeg encodes locally and ffprobe verifies both streams.

Voice and chorus estimates are heuristic. Word highlights interpolate within each cue. The backgrounds and character are original generated illustrations. Motion is procedural. Future work includes forced alignment, better subject tracking and editable scene order.

[Architecture](ARCHITECTURE.md) · [Verification](TEST_RESULTS.md) · [Research](REPOSITORY_RESEARCH.md) · [Notices](THIRD_PARTY_NOTICES.md)
