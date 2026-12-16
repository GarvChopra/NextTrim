# Third-party notices

NextTrim's evaluation license applies to original NextTrim material. Third-party rights, licenses and service terms remain with their respective owners.

## Tools and services

| Component | License or terms | Use |
| --- | --- | --- |
| [Node.js](https://github.com/nodejs/node/blob/main/LICENSE) | MIT and bundled component notices | Server runtime. |
| [FFmpeg and FFprobe](https://ffmpeg.org/legal.html) | LGPL or GPL, depending on build. Debian's build includes GPL components such as libx264. | Separate executables invoked by the app. Render's container installs Debian packages and retains their package notices under /usr/share/doc. Git contains no encoder binaries. Any redistribution of the image must honor the applicable binary and corresponding-source requirements. |
| [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) | Apache-2.0 | Optional browser tests. Installed separately. |
| [Chrome](https://www.google.com/chrome/terms/) and system fonts | Browser and platform terms | Test browser and fonts supplied by the host OS. |
| [Shields.io](https://github.com/badges/shields/blob/master/LICENSE) | CC0-1.0 for the Shields project | Generated README badges. |
| [OpenAI image generation](https://openai.com/policies/terms-of-use/) | Applicable service terms | Generated concert artwork, sleeve imagery, anime environments and traveler. |
| Gemini, Groq and OpenRouter | Each provider's applicable terms | Optional remote creative direction. See [AI.md](docs/AI.md). |

Demo audio was synthesized for the project. The walkthrough captures NextTrim with its bundled sample media. Uploaded media remains subject to its own rights.

## Repository references

The implementation reviewed these repositories at the revisions and under the terms described in [REPOSITORY_RESEARCH.md](docs/REPOSITORY_RESEARCH.md). Their source, branding, fonts and media were not incorporated into NextTrim.

| Reference | Upstream license finding |
| --- | --- |
| Lucid Motion | README mentions MIT and educational limitations. No root license verified. |
| Muvid | MIT |
| LyriMotion | No license confirmed |
| Remotion music visualization template | Marked UNLICENSED. Separate Remotion terms apply to its tooling. |
| Beat Synced Edit | MIT |
| Music Video Maker | MIT |
| Motion Reel | MIT for skill materials. Renderer terms are separate. |
| Phrasync | Apache-2.0 with upstream NOTICE |
| Music Video Director Skill | MIT |

The review covered tracked application imports, build dependencies and asset provenance against the project research. The app uses browser APIs and Node built-ins and calls FFmpeg as a subprocess. The bundled GSAP scripts are identified below. The upstream notices remain applicable to their own distributions.

The NextTrim Originals marketplace recordings and motion loops were synthesized for this project. The evaluation license covers their use within the demo. The sample artist Sora Vale is fictional.

### GSAP and ScrollTrigger 3.13.0

Homepage animation uses the unmodified browser builds from [GSAP](https://github.com/greensock/GSAP). Copyright GreenSock. The [GSAP Standard License](https://gsap.com/standard-license/) applies. Distribution notices are retained in both scripts.

## Marketplace recordings

[Recording credits and changes](docs/MUSIC.md) identify the 29 CC BY 3.0 excerpts. The sung [Auld Lang Syne by Bautsch](https://commons.wikimedia.org/wiki/File:AuldLangSyne.ogg) is provided under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The project evaluation restrictions do not apply to those recordings.
