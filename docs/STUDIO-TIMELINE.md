# Studio timeline review

The starting editor had a separate slider under each shot, line-level lyric blocks, a dedicated timing dialog and separate scene and layer histories. A click in blank canvas space could reposition text. On phones the timeline followed both side panels.

## Edit a cut

1. Drag across the ruler to seek without closing the current tool. Tap **Mark** or press **M** to add or remove a marker. Select a diamond to return to it. Markers follow the song when you change the excerpt and clear when you replace the song.
2. Drag the corner at the end of a scene to change the cut. The two scenes share their original total duration. Hold Shift while dragging to skip snapping. Arrow keys on the focused handle trim one frame at a time.
3. Double-click a shot to zoom in. Use **Fit** or **0** to show the full edit. The plus and minus buttons zoom around the playhead. Ctrl + wheel zooms at the pointer. Shift + wheel pans. Use **[** and **]** to step at 30 fps.
4. Select a lyric and choose **Words**. Drag a word to adjust its start. Double-click it to select the text in the line field. Enter saves the correction. Keeping the word count preserves the timings. The initial timing is estimated evenly when there are no word timestamps.
5. Select an overlay from the timeline or canvas. Tap repeatedly in the same spot or Alt-click to reach a lower layer. Select **Lock** to protect it, **Hide** to exclude it from the picture or **Mute** to silence an audio layer. Use the ruler to position the playhead and **Split layer** to cut. Drag rows in the layer list to change stacking.
6. Use the context's Undo and Redo buttons for lyrics and layers. The top bar controls scene and marker history. Keyboard undo and redo follow the selected tool outside text inputs. Click empty canvas space or press Escape to leave the inspector.

## Reproduce the checks

Install project dependencies and make Playwright, Chrome, FFmpeg and FFprobe available. Run from the repository root. The new browser test uses a temporary SQLite database, a local mailbox and disabled payments. The HD option provisions a local Creator membership. It never sends a payment.

~~~powershell
node tests/studio-timeline.cjs
$env:STUDIO_HD='1'
node tests/studio-timeline.cjs
Remove-Item Env:STUDIO_HD
node tests/timeline-drops.cjs
node tests/clip-lyrics.cjs
node tests/title.test.cjs
node tests/recovery.test.cjs
node tests/studio-flow.test.cjs
node tests/voice-cut.cjs
node --test tests/ledger-status.test.mjs tests/migration.test.mjs tests/payments.test.mjs tests/razorpay.test.mjs tests/queue.test.mjs tests/lyrics.test.cjs
npm run build
~~~

The timeline test saves desktop and mobile screenshots and a 30-second MP4 to REVIEW_DIR or screenshots. It checks 900 frames, stream duration, resolution, account balance, marker persistence, word timing, layer protection and audio splitting. The mobile case uses Chrome touch emulation. The mixed test audio exercises overlaps and fades.

## Remaining scope

Layer and scene histories are separate. The editor still has a 12-layer limit. Advanced work such as track grouping and multi-selection, audio envelope points, stem separation, proxy transcoding for large files, a keyframe graph, and 4K output remains outside this change. No physical device or cross-browser benchmark, user onboarding study or automatic lyric alignment accuracy measurement was performed.
