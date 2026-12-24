/**
 * Level tables: where computer figures enter and where they walk to.
 *
 * The original builds them with loops which overwrite parts of literal tables (Snowcraft1Rewrite.as, constructor),
 * here only the final result is described: a list of targets + a rule for the entry point.
 */
export type Start = { x: number; y: number; toX: number; toY: number };
export type Level = { title: string; speed: number; starts: Start[] };
type Point = [x: number, y: number];

const from = (points: Point[], entry: (toX: number, toY: number, index: number) => Point): Start[] =>
  points.map(([toX, toY], index) => {
    const [x, y] = entry(toX, toY, index);
    return { x, y, toX, toY };
  });

const start = (x: number, y: number, toX: number, toY: number): Start => ({ x, y, toX, toY });

/** The usual way in: diagonally, from behind the top left corner. */
const diagonal = (x: number, y: number): Point => [x - 400, y - 200];

const TRIO = [start(-20, -60, 180, 40), start(-130, -60, 70, 40), start(-130, 1, 70, 100)];
const PAIR_LEFT = [start(-50, 100, -51, 101), start(-50, 150, -51, 151)];
const PAIR_TOP = [start(-100, -50, -101, -51), start(-150, -50, -151, -50)];

const RIGHT_GROUP: Point[] = [[400, 80], [435, 70], [435, 105], [345, 135], [310, 175], [350, 175]];
const LEFT_GROUP: Point[] = [[85, 220], [135, 220], [180, 220], [110, 260], [155, 260], [125, 290]];

export const LEVELS: Level[] = [
  { title: "Seasons greetings", speed: 5, starts: TRIO },
  { title: "Level 2", speed: 5, starts: [...TRIO, start(-50, -100, -2, -99), start(-50, 1, -49, 1)] },
  { title: "Level 3", speed: 5, starts: [...TRIO, ...PAIR_LEFT, ...PAIR_TOP] },
  { title: "Level 4", speed: 5, starts: [...TRIO, ...PAIR_LEFT, ...PAIR_TOP, ...PAIR_TOP] },
  {
    title: "Level 5",
    speed: 10,
    starts: from(
      [
        [180, 40], [70, 40], [70, 100], [-51, 101], [-51, 151], [160, 80],
        [270, 90], [160, 150], [300, 140], [400, 150], [-51, 151], [300, 205],
      ],
      diagonal,
    ),
  },
  {
    title: "Level 6",
    speed: 15,
    starts: from(
      [
        [520, 40], [460, 80], [400, 130], [340, 165], [280, 200], [230, 250],
        [470, 40], [410, 80], [340, 130], [280, 165], [230, 200], [180, 250],
      ],
      (x, y, i) => (i < 6 ? [-450 - i * 8, y] : [x, -350 - i * 8]),
    ),
  },
  {
    title: "Level 7",
    speed: 10,
    starts: from([...RIGHT_GROUP, ...LEFT_GROUP], (x, y, i) => {
      if (i < 6) {
        return [x, i < 3 ? -250 : -350];
      }
      return diagonal(x, y);
    }),
  },
  {
    title: "Level 8",
    speed: 10,
    starts: from([...LEFT_GROUP.map(([x, y]): Point => [x + 150, y - 150]), ...LEFT_GROUP], diagonal),
  },
];

/** The last level, its targets are random: drawn once per game by the generator kept in the state. */
export const BONUS = {
  title: "Bonus Round",
  speed: 10,
  count: 50,
  area: { x: 50, y: 50, width: 200, height: 200 },
  entry: (x: number, y: number, index: number): Point => {
    if (index < 10) {
      return diagonal(x, y);
    }
    return index < 12 ? [x - 400, y] : [-50, 100];
  },
};

export const LEVEL_COUNT = LEVELS.length + 1;
