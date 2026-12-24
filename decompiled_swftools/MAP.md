# MAP of `decompiled_swftools/`

Structural dump of `../snowcraft.swf` made with swftools 0.9.2 (`brew install swftools`).
It complements [../decompiled/MAP.md](../decompiled/MAP.md): that one has readable code and rendered assets,
this one has the structure of timelines which the first export does not show.

| File | Command | Content |
| --- | --- | --- |
| `tags.txt` | `swfdump snowcraft.swf` | header (version 8, 20 fps, 592x320, 5 frames) + every tag in order: definitions, `PLACEOBJECT2` with depth, `SHOWFRAME`, `FRAMELABEL`, sounds |
| `tags_full.txt` | `swfdump -D snowcraft.swf` | the same + details: matrices of placements (position of children), shapes, texts |
| `actions_bytecode.txt` | `swfdump -a snowcraft.swf` | AS2 bytecode of every `DOACTION` / `DOINITACTION`, to verify the JPEXS decompilation where in doubt |
| `extractable.txt` | `swfextract snowcraft.swf` | list of ids which `swfextract` can extract (shapes, clips, jpegs, pngs, sounds, fonts) |

## How to read it

- Tags of a movie clip follow its `DEFINESPRITE defines id NNNN` line, indented, up to `END`.
- Frame number of a label = number of `SHOWFRAME` lines before it inside that clip + 1.
- Position of a child in a clip = last column of the matrix under its `PLACEOBJECT2` (in pixels).

## Frame labels found (40)

| Clip | Labels |
| --- | --- |
| 32 `reddudie` | rest, ready, cock, toss, hitdazed, dazed, dead, walk |
| 48 `snowballshadow` | land |
| 69 `greendudie` | walk, ready, balling, cock, toss, hit, midrecover, down, dead, yea, yealoop |
| 85 sounds | step, goodbadugly, throw, longthrow, hit1, kids1, kids2, kids3, laugh, splat, birds, halaluja, laugh2 |
| 110 titles | seasonsgreetings, levelx, gameoverlose, gameoverwin, halaluja, credits, error |

Sounds: `DEFINESOUND` ids 72-84, all MP3 11kHz 16 bit mono, started by `STARTSOUND` tags on the timeline of clip 85.
