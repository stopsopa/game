# MAP of `decompiled/`

Export of `snowcraft.swf` made with JPEXS Free Flash Decompiler (layout and `_locN_` variable names are its signature).
SWF: Flash 8, ActionScript 2, 592x320, 20 fps, 5 root frames. Second, structural dump: [../decompiled_swftools/MAP.md](../decompiled_swftools/MAP.md).

Verdict on the code: decompiled correctly and completely. All classes are readable, control flow is intact,
only local variable names are lost (`_loc2_`...). Nothing has to be decompiled again to understand the logic.

## Directories

| Directory | Content |
| --- | --- |
| `scripts/__Packages/com/xxx/boom/` | the game: 6 AS2 classes (below) |
| `scripts/__Packages/mx/events/EventDispatcher.as` | Macromedia library class, not game logic |
| `scripts/frame_N/` | scripts of the root timeline (frames 1, 2, 5) |
| `scripts/DefineSprite_<id>[_name]/frame_N/` | scripts on frames of movie clips (`stop()`, `gotoAndStop`, flags) |
| `sprites/DefineSprite_<id>[_name]/N.png` | every frame of every movie clip rendered to png, 1043 files |
| `shapes/<id>.svg` | 17 vector shapes |
| `images/<id>.png\|jpg` | 10 embedded bitmaps |
| `frames/1..5.png` | 5 frames of the root timeline rendered |
| `sounds/<id>.mp3` | 13 sounds (ids 72-84, MP3 11kHz mono), `-1.wav` is an empty stream |
| `buttons/DefineButton2_<id>/` | 3 buttons, 4 states each (up, over, down, hittest) |
| `texts/<id>.txt` | 11 static / dynamic texts |
| `fonts/` | 3 embedded Helvetica Neue subsets (`96_...ttf` is empty) |
| `symbolClass/symbols.csv` | linkage: symbol id → name used by `attachMovie` / class |
| `movies/`, `morphshapes/` | empty |

## Classes (`scripts/__Packages/com/xxx/boom/`)

| File | Lines | Role |
| --- | --- | --- |
| `AGame.as` | 32 | base: hooks `frameloop()` to `onEnterFrame` of a helper clip, event dispatcher |
| `Xxx1Rewrite.as` | 451 | game: level tables, `dolevel`, main `frameloop` (win / lose check, collisions, ticking of all objects), score, `reset` |
| `ASnowDudie.as` | 72 | base of a figure: walk target, speed, `checkline` (clamp to one side of the diagonal) |
| `Bob.as` | 184 | player figure: mouse press / drag / release, throw force from the meter clip, dazed and dead states |
| `Buzz.as` | 166 | computer figure: random state machine walk → balling → cock → toss, hit points, hit / down / dead |
| `SnowBall.as` | 135 | ball + its shadow: per frame movement, drop depending on force, landing, `ineffective` flag |

Root timeline: `frame_1` (counters of depths), `frame_2` (domain lock, `localhost` is allowed), `frame_5` (creates the game, starts level 1, key cheats).

## Symbols

| Id | Name | Frames | What |
| --- | --- | --- | --- |
| 8 | `selectioncircle` | 1 | circle under the hovered player figure |
| 32 | `reddudie` | 36 | player figure, contains `meter` and `selectioncircle` |
| 35 | `snowball` | 1 | ball |
| 48 | `snowballshadow` | 15 | shadow, from label `land`: splash |
| 69 | `greendudie` | 98 | computer figure |
| 19 | (meter) | 15 | force meter, its current frame / 15 = force |
| 85 | (sounds) | 355 | timeline used as a sound player: `gotoAndPlay(label)` starts a sound, frame 1 = silent. Its pngs are empty |
| 110 | (titles) | 422 | all overlays: level intro, game over, credits, error |
| 109 | | 30 | animation used inside titles |
| 115-121 | `__Packages.*` | 0 | carriers of the classes, no graphics |
| other | | 1 | static parts of the clips above |

## Things worth knowing

- Logic is frame based: every counter is a number of frames at 20 fps, there is no time delta anywhere (except score bonus from wall clock).
- Game logic reads state of clips: `dudiemc.down`, `dudiemc.justhit`, `dudiemc.dazed` are set by frame scripts, `meter._currentframe` is the throw force, `sounds._currentframe == 1` means "no sound is playing".
- Randomness: `Math.random()` only.
- Not in this export: frame labels with their frame numbers, placement of children (matrices, depths, registration points), frame rate. They are in `../decompiled_swftools/`.
- Sprite pngs are rendered on a canvas bigger than the figure (`reddudie` 811x770) without information where the origin of the clip is.
