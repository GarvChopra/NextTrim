# Motion research

Selected implementation files reviewed at pinned revisions. No source, shaders, fonts, stills or other assets were copied from these repositories.

## jberg/butterchurn

FFT band aggregation and feedback warps. Retained absolute-time audio cues instead of previous-frame dependencies.

[audioLevels.js](https://github.com/jberg/butterchurn/blob/fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e/src/audio/audioLevels.js) · [comp.js](https://github.com/jberg/butterchurn/blob/fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e/src/rendering/shaders/comp.js) · [warp.js](https://github.com/jberg/butterchurn/blob/fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e/src/rendering/shaders/warp.js)

## jberg/butterchurn-presets

Converted parameter functions and composite passes. No preset formulas imported.

[$$$ Royal - Mashup (157).json](https://github.com/jberg/butterchurn-presets/blob/c10e2616762f262de898e5d4c1f162a3e01340c1/presets/converted/%24%24%24%20Royal%20-%20Mashup%20(157).json) · [$$$ Royal - Mashup (160).json](https://github.com/jberg/butterchurn-presets/blob/c10e2616762f262de898e5d4c1f162a3e01340c1/presets/converted/%24%24%24%20Royal%20-%20Mashup%20(160).json)

## coreyepstein/cymatic

Spectral flux, onset thresholds and beat smoothing informed cut placement.

[beat-detector.ts](https://github.com/coreyepstein/cymatic/blob/217f285645914866df7ca685a7194308a42fd430/packages/core/src/audio/beat-detector.ts) · [features.ts](https://github.com/coreyepstein/cymatic/blob/217f285645914866df7ca685a7194308a42fd430/packages/core/src/audio/features.ts)

## PavelDoGreat/WebGL-Fluid-Simulation

Pressure iteration, curl and advection require state. Avoided simulation drift.

[script.js](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation/blob/a2d292931f19d9b3b9f564e23e6c32729d2121c3/script.js)

## mattdesl/canvas-sketch

Grid drawing and phase-controlled animation informed contact sheets.

[animated-grid.js](https://github.com/mattdesl/canvas-sketch/blob/798a24f734030c2bdff01bec1f195df390eec22a/examples/animated-grid.js) · [animated-regl-dither-blob.js](https://github.com/mattdesl/canvas-sketch/blob/798a24f734030c2bdff01bec1f195df390eec22a/examples/animated-regl-dither-blob.js) · [animated-scribble-curves.js](https://github.com/mattdesl/canvas-sketch/blob/798a24f734030c2bdff01bec1f195df390eec22a/examples/animated-scribble-curves.js) · [animated-scribble-curves-md.js](https://github.com/mattdesl/canvas-sketch/blob/798a24f734030c2bdff01bec1f195df390eec22a/examples/experimental/animated-scribble-curves-md.js)

## DECK6/dexa-gen-lab

Gray–Scott diffusion, sandpile and cellular updates were studied for texture timing.

[CA01_game-of-life.sketch.ts](https://github.com/DECK6/dexa-gen-lab/blob/e9b7fd84cf2e048333c9daf1aba4499eafa4370a/sketches/automata/CA01_game-of-life.sketch.ts) · [CA03_gray-scott.sketch.ts](https://github.com/DECK6/dexa-gen-lab/blob/e9b7fd84cf2e048333c9daf1aba4499eafa4370a/sketches/automata/CA03_gray-scott.sketch.ts) · [CA04_sandpile.sketch.ts](https://github.com/DECK6/dexa-gen-lab/blob/e9b7fd84cf2e048333c9daf1aba4499eafa4370a/sketches/automata/CA04_sandpile.sketch.ts)

## mrdoob/three.js

Position and velocity textures for birds and height-field water use stateful GPU passes. The film renderer uses bounded decoded video surfaces.

[webgl_gpgpu_birds.html](https://github.com/mrdoob/three.js/blob/70e9e3f67b3028ef259900bab16381e265e7b07d/examples/webgl_gpgpu_birds.html) · [webgl_gpgpu_water.html](https://github.com/mrdoob/three.js/blob/70e9e3f67b3028ef259900bab16381e265e7b07d/examples/webgl_gpgpu_water.html)

## tengbao/vanta

Cell, wave and fog sampling informed spatial masking.

[vanta.cells.js](https://github.com/tengbao/vanta/blob/f8b351906688b56f0fc744e53bde81fc3c56f150/src/vanta.cells.js) · [vanta.fog.js](https://github.com/tengbao/vanta/blob/f8b351906688b56f0fc744e53bde81fc3c56f150/src/vanta.fog.js) · [vanta.waves.js](https://github.com/tengbao/vanta/blob/f8b351906688b56f0fc744e53bde81fc3c56f150/src/vanta.waves.js)

## vibe-stack/vibeviz

Waveform smoothing and post-processing separation informed preview scheduling.

[use-audio-playback.ts](https://github.com/vibe-stack/vibeviz/blob/9d3f600e10a098253b9c30de8e20b10f68b4126c/src/features/audio/hooks/use-audio-playback.ts) · [use-waveform-analyzer.ts](https://github.com/vibe-stack/vibeviz/blob/9d3f600e10a098253b9c30de8e20b10f68b4126c/src/features/audio/hooks/use-waveform-analyzer.ts) · [postprocessing-renderer.tsx](https://github.com/vibe-stack/vibeviz/blob/9d3f600e10a098253b9c30de8e20b10f68b4126c/src/features/canvas/components/postprocessing-renderer.tsx) · [use-waveform-analyzer.ts](https://github.com/vibe-stack/vibeviz/blob/9d3f600e10a098253b9c30de8e20b10f68b4126c/src/features/canvas/hooks/use-waveform-analyzer.ts)

## jessietsuei/audio-reactive-visualizer

Band splitting and effect strength informed short accents.

[PostEffects.tsx](https://github.com/jessietsuei/audio-reactive-visualizer/blob/9dffff0eb3c968205160a17fc9db27a4a4ab624e/src/components/PostEffects.tsx) · [VisualizerScene.tsx](https://github.com/jessietsuei/audio-reactive-visualizer/blob/9dffff0eb3c968205160a17fc9db27a4a4ab624e/src/components/VisualizerScene.tsx) · [useAudioAnalyzer.ts](https://github.com/jessietsuei/audio-reactive-visualizer/blob/9dffff0eb3c968205160a17fc9db27a4a4ab624e/src/hooks/useAudioAnalyzer.ts)

## marvchu/Virtual-Stage

Peak decay and laser response informed decaying beat accents.

[useAudioPipeline.ts](https://github.com/marvchu/Virtual-Stage/blob/c723670de7ca621bd60dc7d88e77e49f6f1bb2a0/components/audio/useAudioPipeline.ts) · [LaserArray.tsx](https://github.com/marvchu/Virtual-Stage/blob/c723670de7ca621bd60dc7d88e77e49f6f1bb2a0/components/scene/LaserArray.tsx) · [ParticleSystem.tsx](https://github.com/marvchu/Virtual-Stage/blob/c723670de7ca621bd60dc7d88e77e49f6f1bb2a0/components/scene/ParticleSystem.tsx)

## marioecg/codrops-kinetic-typo

UV repetitions and type deformation informed clipped echo lettering.

[Type.js](https://github.com/marioecg/codrops-kinetic-typo/blob/f381fb2b4aec7b6f9cc35b252bf8f911a51bf09c/js/gl/Type.js) · [index.js](https://github.com/marioecg/codrops-kinetic-typo/blob/f381fb2b4aec7b6f9cc35b252bf8f911a51bf09c/js/gl/index.js) · [shaders.js](https://github.com/marioecg/codrops-kinetic-typo/blob/f381fb2b4aec7b6f9cc35b252bf8f911a51bf09c/js/gl/shaders.js)

## codrops/RepetitiveTypography

Stagger and easing informed word arrival and stepped headline timing.

[index.js](https://github.com/codrops/RepetitiveTypography/blob/9bd910cadc638ac3a855690600eecf485504b6e1/src/js/index.js) · [utils.js](https://github.com/codrops/RepetitiveTypography/blob/9bd910cadc638ac3a855690600eecf485504b6e1/src/js/utils.js)

## motion-canvas/examples

Timeline-based transitions informed media-time text choreography.

[intro.tsx](https://github.com/motion-canvas/examples/blob/8ffefed144368d33de4b0e451894c718eb95d574/examples/anniversary/src/scenes/intro.tsx)

## codrops/BlockRevealers

The Codrops organization was sampled through BlockRevealers, with cover and uncover stages applied to masks.

[main.js](https://github.com/codrops/BlockRevealers/blob/f8bc11a648756c32701106a33f19f0b795f1d794/js/main.js)

## odina101/kinetic-text-3d

Letter displacement and shader timing informed individual word transforms.

[KineticText.tsx](https://github.com/odina101/kinetic-text-3d/blob/87354f4cfa1328717f90d985434469c834abd0e4/src/KineticText.tsx) · [shaders.ts](https://github.com/odina101/kinetic-text-3d/blob/87354f4cfa1328717f90d985434469c834abd0e4/src/shaders.ts)

## tsparticles/presets

Emitter options and lifetimes were reviewed. No particle presets used.

[options.ts](https://github.com/tsparticles/presets/blob/ae866a538fa40b4b06f8a2b8d4b168d134bf6ba7/presets/ambient/src/options.ts) · [options.ts](https://github.com/tsparticles/presets/blob/ae866a538fa40b4b06f8a2b8d4b168d134bf6ba7/presets/fireworks/src/options.ts) · [options.ts](https://github.com/tsparticles/presets/blob/ae866a538fa40b4b06f8a2b8d4b168d134bf6ba7/presets/triangles/src/options.ts)

## Presentation studies

Reviewed [Moonlight](https://oneofthemiguels.com/projects/moonlight-kinetic-typography-video/) for pacing and texture, [Indivision](https://www.indivisionmedia.net/lyric-videos) for verse and chorus contrast and [Art of the Title](https://www.artofthetitle.com/title/true-detective/) for landscape masking. These are references only.

Browser checks reached Butterchurn, the Cymatic gallery, Fluid Simulation, Dexa, Three.js GPU water, Vanta, Motion Canvas and particles.js.org. The three Tympanus demo requests returned HTTP 403. Source inspection covered those techniques. A live demo was not verified for every repository.
