# PromoCut AI

**Turn a single song into a release campaign.** PromoCut AI is a music video studio for artists and creative teams. It uses the track's rhythm, energy and lyrics to shape the cut, then generates campaign copy for YouTube and Instagram.

## Watch a sample

[![Play Dawn, a Romantic anime lyric teaser](screenshots/dawn-preview.jpg)](https://github.com/GarvChopra/PromoCut/raw/refs/heads/main/samples/Dawn.mp4)

**Dawn** is a 15-second vertical lyric teaser with layered illustrated scenery, beat-aligned cuts and animated words. [Play or download the MP4](https://github.com/GarvChopra/PromoCut/raw/refs/heads/main/samples/Dawn.mp4).

[Watch the 85-second desktop and mobile walkthrough](https://github.com/GarvChopra/PromoCut/raw/refs/heads/main/Moon-Devs-Demo.mp4).

## What you can make

| Format | How the cut comes together |
| --- | --- |
| Audio teaser | Reactive graphics and scene changes follow the beat and energy of the excerpt. |
| Lyric teaser | Animated words follow imported LRC cues or timings you edit in the studio. |
| Release announcement | A hook, artist and title reveal lead into the artwork, release date and call to action. |
| Cinematic teaser | Illustrated environments or uploaded footage form a four-scene sequence. |

**Anime Cinematic** offers Melancholic, Cyberpunk, Romantic, Fantasy and Action treatments. Each combines illustrated environments, foreground parallax, atmospheric lighting and kinetic typography. Bring your own artwork, logo or footage to personalize the cut.

## From song to campaign

1. Upload an MP3, WAV or M4A. Add lyrics and release details, then review the suggested highlight and estimated song structure.
2. Choose a treatment and preview the cut. Adjust the excerpt, lyric cues, typography, color and motion. The optional AI director returns a four-scene storyboard with camera, transition and typography choices.
3. Export a 15- or 30-second H.264/AAC MP4 for Reels, Shorts or landscape posts. Copy five YouTube titles, a description, hashtags and an Instagram caption from the campaign view.

## How it works

Web Audio estimates tempo, onsets, energy and section changes. Canvas draws the same compositions for preview and export. FFmpeg encodes the finished video with the source audio. The desktop editor puts the preview between composition and export controls. On mobile, the preview comes first.

Gemini, Groq and OpenRouter are supported for structured creative direction and marketing copy when a free-tier provider is configured. Provider requests use lyrics, release details and analysis summaries with consent. Uploaded audio and artwork stay on the device. The walkthrough uses the credit-free workflow with clearly labeled template copy.

Voice and chorus detection are estimates, and word highlights interpolate within lyric cues. Future improvements include vocal alignment, subject-aware footage cropping and editable scene order.

[Architecture](ARCHITECTURE.md) · [Test results](TEST_RESULTS.md) · [Repository research](REPOSITORY_RESEARCH.md)
