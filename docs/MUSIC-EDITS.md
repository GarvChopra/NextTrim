# Music promos

The four vertical previews are ten-second excerpts. The footage and demo recordings are separate from the user’s soundtrack. Selecting a film retains the artist’s audio and cue times. Word timestamps, when supplied, drive the emphasis. Otherwise the editor estimates equal subdivisions of the lyric line. For precise sync, start with timed lyrics or adjust the cues by ear.

| Film | Plan | Source shots | Preview soundtrack |
| --- | --- | --- | --- |
| Window Seat | Free | 215, 30, 1034, 32, 1021 | Josh Woodward, [This Is Everything (Instrumental Version)](https://archive.org/details/jamendo-117652) |
| The Last Swim | Free | 120, 116, 122, 50 | Bautsch, [Auld Lang Syne](https://commons.wikimedia.org/wiki/File:AuldLangSyne.ogg), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Thin Air | Creator | 427, 472, 304, 749, 801 | Josh Woodward, [Lafayette (Instrumental Version)](https://archive.org/details/jamendo-117652) |
| After Hours | Creator | 17, 541, 170, 687 | Joe Playo, [3 for 3](https://archive.org/details/jamendo-215949) |

The Woodward and Playo recordings are [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The previews use short excerpts synchronized to original edits, faded and re-encoded. Retain artist, title, source, license and modification notices when redistributing those previews. See [recording credits](MUSIC.md) for original excerpts. Text on the two instrumental previews is original example copy, independent of the recordings. The release preview is an example layout, with no implied endorsement.

[Footage register](FILM-LICENSES.md) links each numbered source, author and CC0 declaration. Shots 1034, 1021, 472 and 541 have additional 810 × 1440 portrait cuts from the original files. The edit shortens, retimes, reframes and grades video, without original sound. Rights to names, likenesses and trademarks are separate. Local typeface notices live under public/type.

## Review process

- Run tests/music-edits.cjs with Node 24+, Chrome, Playwright, FFmpeg and FFprobe installed. Use an empty test environment and set REVIEW_DIR to a writable folder. The script uses a temporary test account and local database with payments off.
- Inspect the entire rendered MP4 with music. Verify the first and last frames, motion across joins, legibility, timing and vertical safe area. A passing export test alone does not qualify a film for listing.
- Ship the reviewed MP4 proxy and a frame from the same edit under public/trailers and public/prints. Keep template IDs stable. Older promo keys still work for existing projects and remain subject to their original Creator restrictions.

## Editing references

[Lady Gaga’s release Short](https://www.youtube.com/shorts/lxW0qRBOUDg) uses a brief title hold between contrasting scales of performance footage. [Andy Sapp’s breakdown](https://andysapp.com/2014/06/01/the-process-of-a-lyric-video/) explains positioning readable titles first and matching the scenery. [Creative COW’s editing discussion](https://creativecow.net/forums/thread/music-videos-edit-to-the-beat-or-lyrics-2/) informed the choice to land a movement or reveal on an accent. [Venture Music’s Ashley Ryan campaign](https://venturemusic.com/case-studies/ashley-ryan) describes testing narrative clips ahead of a release. These are research references only. No video, artwork or sound from those campaigns is included.
