import * as THREE from 'three';
import { CLOTHES_CLERK, CLOTHES_SHOP, CITY_SEED, hashSeed, mulberry32 } from '@game/shared';
import { stampAsset } from '../../assets';
import { FIGURES } from '../../npc/acting';
import type { RGB } from '../../render/clay';
import { addLight, solid, type BuildContext } from '../context';

// Il negozio di vestiti sul viale, «Видишь туфли — видишь деньги» (posto in pianta.json e
// shared/src/clothesShop.ts), dove prima c'era l'alimentari chiuso. Un negozietto di roba importata degli anni
// 90: intonaco color crema, zoccolo scuro, due vetrine larghe coi manichini ai lati della porta a vetri,
// l'insegna nera con le lettere d'oro e il logo sopra. Dentro: pavimento a scacchi, muri bianchi, stender coi
// vestiti appesi, scaffali di scarpe, lo specchio e il bancone a sinistra di chi entra, con Franciscu Conturv.
// Come lo Sputnik: aperto di giorno (`day`), chiuso a chiave di notte (`night`); city.ts sceglie quale si vede.
// I modelli stanno in catalog/negozi/vestiti.ts.

/** altezza del soffitto da terra */
const H = 3.6;
/** spessore dei muri */
const T = 0.25;
/** pavimento rialzato: due scalini */
const FL = 0.25;
/** la facciata è arretrata dal filo della pianta: davanti ci stanno gli scalini */
const RECESS = 1.2;
/** la porta, al centro */
const DOOR_W = 1.6;
const DOOR_H = 2.4;
/** le due vetrine: centro lungo x (larghe 4,4, dal davanzale alto 0,5) */
const WINDOWS = [-4.4, 4.4];
const WIN_W = 4.4;
const SILL = FL + 0.5;
const WIN_H = 2.2;

const PLASTER: RGB = [0.86, 0.8, 0.64];
const PLINTH: RGB = [0.32, 0.3, 0.28];
const ROOF: RGB = [0.3, 0.29, 0.28];
const STEP: RGB = [0.55, 0.54, 0.5];
const TILE_A: RGB = [0.85, 0.83, 0.78];
const TILE_B: RGB = [0.18, 0.18, 0.2];
const INSIDE: RGB = [0.93, 0.92, 0.88];
const LAMP: RGB = [1, 0.95, 0.85];
const SHUTTER: RGB = [0.55, 0.56, 0.58];

export function buildClothesShop(
  ctx: BuildContext,
  inner: BuildContext,
  day: BuildContext,
  night: BuildContext,
) {
  const X = (lx: number) => CLOTHES_SHOP.x + lx;
  const Z = (lz: number) => CLOTHES_SHOP.z + lz;
  const hw = CLOTHES_SHOP.w / 2;
  const hd = CLOTHES_SHOP.d / 2;
  /** filo esterno della facciata */
  const FZ = -hd + RECESS;
  const rnd = mulberry32(hashSeed(CITY_SEED, 'vestiti'));
  /** verso la strada (−z): il davanti degli asset (+x) gira di un quarto */
  const OUT = Math.PI / 2;
  const d0 = -DOOR_W / 2,
    d1 = DOOR_W / 2;
  /** pezzo di muro dritto lungo x, fra x0 e x1, da y0 a y1, centrato su z */
  const wallX = (
    c: BuildContext,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z: number,
    d: number,
    col: RGB,
  ) => solid(c, X((x0 + x1) / 2), (y0 + y1) / 2, Z(z), x1 - x0, y1 - y0, d, col);

  // ---- pavimento a scacchi, scalini ----
  solid(inner, X(0), FL / 2, Z((FZ + hd) / 2), CLOTHES_SHOP.w, FL, hd - FZ, TILE_A);
  for (let x = -hw + T; x < hw - T - 0.01; x += 0.6)
    for (let z = FZ + T; z < hd - T - 0.01; z += 0.6)
      if ((Math.round((x + hw) / 0.6) + Math.round((z - FZ) / 0.6)) % 2)
        inner.decal.box(
          X(x + 0.3),
          FL + 0.004,
          Z(z + 0.3),
          Math.min(0.6, hw - T - x),
          0.008,
          Math.min(0.6, hd - T - z),
          TILE_B,
        );
  wallX(ctx, -hw, hw, 0, FL, FZ - 0.3, 0.6, STEP);
  wallX(ctx, d0 - 0.6, d1 + 0.6, 0, 0.12, FZ - 0.8, 0.4, STEP);

  // ---- i muri d'intonaco, con lo zoccolo scuro ----
  wallX(ctx, -hw, hw, 0, H, hd - T / 2, T, PLASTER); // dietro
  for (const s of [-1, 1])
    solid(ctx, X(s * (hw - T / 2)), H / 2, Z((FZ + hd) / 2), T, H, hd - FZ, PLASTER);
  // davanti: fra le vetrine e la porta, sotto le vetrine, sopra tutto
  const [wl, wr] = WINDOWS;
  const w0 = wl! - WIN_W / 2,
    w1 = wl! + WIN_W / 2,
    w2 = wr! - WIN_W / 2,
    w3 = wr! + WIN_W / 2;
  wallX(ctx, -hw, w0, 0, H, FZ + T / 2, T, PLASTER);
  wallX(ctx, w1, d0, 0, H, FZ + T / 2, T, PLASTER);
  wallX(ctx, d1, w2, 0, H, FZ + T / 2, T, PLASTER);
  wallX(ctx, w3, hw, 0, H, FZ + T / 2, T, PLASTER);
  for (const [a, b] of [
    [w0, w1],
    [w2, w3],
  ] as const) {
    wallX(ctx, a, b, 0, SILL, FZ + T / 2, T, PLINTH);
    wallX(ctx, a, b, SILL + WIN_H, H, FZ + T / 2, T, PLASTER);
  }
  wallX(ctx, d0, d1, FL + DOOR_H, H, FZ + T / 2, T, PLASTER);
  // lo zoccolo scuro tutto attorno, fino a mezzo metro
  ctx.decal.box(X(0), 0.3, Z(FZ - 0.004), CLOTHES_SHOP.w, 0.6, 0.008, PLINTH);
  for (const s of [-1, 1])
    ctx.decal.box(X(s * (hw + 0.004)), 0.3, Z((FZ + hd) / 2), 0.008, 0.6, hd - FZ, PLINTH);
  // il tetto piatto, col cornicione
  solid(ctx, X(0), H + 0.075, Z((FZ + hd) / 2), CLOTHES_SHOP.w, 0.15, hd - FZ, ROOF);
  ctx.clay.box(X(0), H + 0.6, Z(FZ - 0.05), CLOTHES_SHOP.w + 0.2, 1.2, 0.3, PLASTER);
  ctx.clay.box(X(0), H + 1.25, Z(FZ - 0.08), CLOTHES_SHOP.w + 0.3, 0.1, 0.4, ROOF);

  // ---- vetrine, porta a vetri, insegna ----
  for (const x of WINDOWS) {
    stampAsset(ctx, 'vetrata-vestiti', X(x), SILL, Z(FZ + T / 2), OUT);
    // dietro il vetro, due manichini su un ripiano basso
    inner.clay.box(X(x), SILL - 0.05, Z(FZ + T + 0.45), WIN_W - 0.3, 0.1, 0.8, TILE_B);
    for (const dx of [-1.1, 1.1])
      stampAsset(inner, 'manichino', X(x + dx), SILL, Z(FZ + T + 0.45), OUT, { rnd });
  }
  stampAsset(ctx, 'insegna-vestiti', X(0), H + 0.02, Z(FZ - 0.2), OUT);
  // di giorno la porta è aperta (spalancata verso dentro); di notte chiusa, con la saracinesca giù
  day.clay.box(
    X(d0 + 0.04),
    FL + DOOR_H / 2,
    Z(FZ + T + DOOR_W / 2),
    0.06,
    DOOR_H - 0.06,
    DOOR_W - 0.1,
    [0.1, 0.1, 0.11],
  );
  night.clay.box(
    X(0),
    FL + DOOR_H / 2,
    Z(FZ),
    DOOR_W - 0.06,
    DOOR_H - 0.04,
    0.06,
    [0.1, 0.1, 0.11],
  );
  for (const x of WINDOWS) {
    night.clay.box(X(x), SILL + WIN_H / 2, Z(FZ - 0.12), WIN_W, WIN_H, 0.04, SHUTTER);
    for (let y = SILL + 0.1; y < SILL + WIN_H; y += 0.12)
      night.decal.box(X(x), y, Z(FZ - 0.145), WIN_W - 0.05, 0.02, 0.01, [0.42, 0.43, 0.45]);
  }

  // ---- dentro: muri bianchi, soffitto, luci ----
  const lining = (x0: number, x1: number, y0: number, y1: number, z: number) =>
    inner.clay.box(X((x0 + x1) / 2), (y0 + y1) / 2, Z(z), x1 - x0, y1 - y0, 0.02, INSIDE);
  lining(-hw + T, hw - T, FL, H, hd - T - 0.01);
  for (const s of [-1, 1])
    inner.clay.box(
      X(s * (hw - T - 0.01)),
      (FL + H) / 2,
      Z((FZ + hd) / 2),
      0.02,
      H - FL,
      hd - FZ - 2 * T,
      INSIDE,
    );
  inner.clay.box(
    X(0),
    H - 0.01,
    Z((FZ + hd) / 2),
    CLOTHES_SHOP.w - 2 * T,
    0.02,
    hd - FZ - 2 * T,
    INSIDE,
  );
  for (const x of [-5, -1.7, 1.7, 5])
    for (const z of [-1, 2.2]) {
      stampAsset(day, 'plafoniera', X(x), H - 0.02, Z(z), 0);
      night.clay.box(X(x), H - 0.03, Z(z), 0.6, 0.04, 0.6, [0.55, 0.55, 0.52]);
    }
  for (const x of [-4, 4]) addLight(day, X(x), H - 0.5, Z(0.8), LAMP, 1.2, 9);

  // ---- dentro: il bancone a sinistra di chi entra (+x), Franciscu dietro; stender, scarpe, specchio ----
  const [clerkX, , clerkZ] = CLOTHES_CLERK;
  // le persone guardano verso −z: girato di un quarto, Franciscu guarda i clienti (−x)
  stampAsset(inner, 'banco-vestiti', clerkX - 0.9, FL, clerkZ, Math.PI);
  FIGURES.push({
    id: 'franciscu-conturv',
    x: clerkX,
    y: FL,
    z: clerkZ,
    yaw: Math.PI / 2,
    shop: true,
  });
  stampAsset(inner, 'logo-vestiti', X(hw - T - 0.02), FL + 2.4, clerkZ, Math.PI);
  // gli stender in due file nel mezzo, e lungo il muro di fondo
  for (const x of [-5.6, -3, -0.4, 2.2])
    stampAsset(inner, 'stender-vestiti', X(x), FL, Z(0.6), 0, {
      variant: x < -2 ? 'lunghe' : 'corte',
      rnd,
    });
  for (const x of [-5.2, -2.6])
    stampAsset(inner, 'stender-vestiti', X(x), FL, Z(hd - T - 0.45), OUT, {
      variant: 'lunghe',
      rnd,
    });
  // le scarpe sul muro a destra di chi entra e in fondo
  for (const z of [-0.9, 1.1, 3.1])
    stampAsset(inner, 'scaffale-scarpe', X(-hw + T + 0.02), FL, Z(z), 0, { rnd });
  for (const x of [0.2, 2.2])
    stampAsset(inner, 'scaffale-scarpe', X(x), FL, Z(hd - T - 0.02), OUT, { rnd });
  stampAsset(inner, 'specchio-negozio', X(4.2), FL, Z(hd - T - 0.02), OUT);

  // ---- fuori: un manifesto sul fianco e il marciapiede ----
  ctx.decal.box(X(0), 0.015, Z(-hd - 2), CLOTHES_SHOP.w, 0.03, 4, [0.55, 0.54, 0.5]);
  stampAsset(ctx, 'logo-vestiti', X(-hw - 0.01), 2.2, Z(0), Math.PI);

  return {
    /** la testa del commesso: lì si guarda per comprare */
    clerk: new THREE.Vector3(clerkX, FL + 1.5, clerkZ),
    /** il collisore della porta chiusa: acceso solo di notte */
    door: ctx.phys.box(X(0), FL + DOOR_H / 2, Z(FZ), DOOR_W / 2, DOOR_H / 2, 0.12),
  };
}
