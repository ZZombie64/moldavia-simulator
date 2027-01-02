// Dove sono i palazzi e le case dove qualcuno dorme: il server conta il baccano palazzo per palazzo
// (server/src/room/alarm.ts), e chi gioca legge la barra di quello che ha accanto.

/**
 * Numero interno, centro e misure (x, z, largo lungo x, profondo lungo z). Sono quelli di pianta.json e di
 * world/navi/layout.ts: se non tornano, server/test/vicini.test.ts lo dice
 */
export const BLOCKS: readonly (readonly [
  bi: number,
  x: number,
  z: number,
  w: number,
  d: number,
])[] = [
  [4, -70, 24, 60, 12],
  [0, -118, -46, 66, 12],
  [1, -100, -92, 54, 12],
  [8, -8, -48, 42, 12],
  [9, 28, -152, 60, 12],
  [12, 72, 44, 54, 12],
  [13, 28, 150, 42, 12],
  [20, -138, -140, 56, 12],
  [21, -76, -139, 38, 12],
  [22, 46, -78, 17, 12],
  [23, 86, -76, 17, 12],
  [24, 8, -92, 17, 12],
  [25, 100, -157, 50, 12],
  [26, -108, 72, 12, 44],
  [27, -38, 114, 54, 12],
  [28, -14, 56, 14, 26],
  [29, 95.75, 4, 17, 12],
  [30, 50, 82, 40, 12],
  [31, 92, 86, 17, 12],
  [136, 145, -28, 10, 8],
  [137, 154, -6, 9, 8],
  [138, 150, 17, 11, 8],
  [139, 142, 42, 9, 9],
  [140, 131, -10, 9, 8],
  [141, 129, 15, 9, 8],
  [900, 372, -100, 36, 12],
  [901, 372, -140, 28, 12],
  [902, 440, -100, 36, 12],
  [903, 440, -140, 28, 12],
  [904, 444, 22, 36, 12],
  [905, 444, 62, 36, 12],
  [906, 340, 22, 13, 9],
  [907, 340, 56, 13, 9],
  [908, 360, 22, 13, 9],
  [909, 360, 56, 13, 9],
  [910, 380, 22, 13, 9],
  [911, 380, 56, 13, 9],
  [912, 350, 84, 13, 9],
  [913, 376, 84, 13, 9],
  [914, 365, 104, 60, 12],
  [915, 445, 104, 42, 12],
  [916, 445, -200, 40, 12],
  [950, 354, 158, 10, 8],
  [951, 438, 162, 8, 10],
  [952, 354, 214, 10, 8],
  [953, 454, 206, 8, 10],
  [954, 390, 242, 8, 10],
];

/** lontano così da ogni casa (m) il baccano è di nessuno: aperta campagna, porto */
const EARSHOT = 45;
export const NOWHERE = -1;

/** quanto è lontano un punto dal muro di ogni palazzo, dal più vicino, fino a `reach` metri */
export const blocksNear = (x: number, z: number, reach = EARSHOT) =>
  BLOCKS.map(([bi, bx, bz, w, d]) => ({
    bi,
    far: Math.hypot(Math.max(0, Math.abs(x - bx) - w / 2), Math.max(0, Math.abs(z - bz) - d / 2)),
  }))
    .filter((b) => b.far <= reach)
    .sort((a, b) => a.far - b.far);

/** il palazzo che sente quello che succede qui */
export const blockAt = (x: number, z: number) => blocksNear(x, z)[0]?.bi ?? NOWHERE;
