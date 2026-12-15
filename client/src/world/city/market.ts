import * as THREE from 'three';
import { MARKET, MARKET_CASHIER, mulberry32, hashSeed, CITY_SEED } from '@game/shared';
import { stampAsset } from '../../assets';
import type { RGB } from '../../render/clay';
import { addLight, solid, type BuildContext } from '../context';

// Lo Sputnik, il minimarket sul viale accanto al palazzo della banda (posto in pianta.json e
// shared/src/market.ts). Come i negozi di paese di quegli anni: un padiglione basso di lamiera grigia
// ondulata, la fascia blu in alto con la falda inclinata, i pilastri blu agli angoli; tre vetrine coi
// cartelloni dipinti, la porta azzurra a destra con l'insegna rossa sopra, il pavimento rialzato con gli
// scalini davanti alla porta e la ringhiera rossa sul resto. Dentro: muri bianchi, pavimento di
// piastrelle cotto, banchi frigo col vetro, scaffali rossi pieni lungo i muri, le plafoniere, e la cassa
// con la bilancia dove sta Filipp Rotonov. Il guscio si costruisce qui come i palazzi; tutto il resto
// viene dal catalogo (catalog/negozi/negozi.ts).

/** altezza del soffitto da terra */
const H = 3.4;
/** spessore dei muri */
const T = 0.25;
/** il pavimento è rialzato: due scalini da 10 cm e il gradino del portico */
const FL = 0.3;
/** la facciata è arretrata di 1,4 m dal filo della pianta: davanti ci stanno gradino e scalini */
const RECESS = 1.4;
/** la porta: centro e larghezza del passaggio. Dalla strada si guarda verso +z: -x è a destra */
const DOOR_X = -2.4;
const DOOR_W = 1.4;
const DOOR_H = 2.3;
/** le vetrine: dove, e che cartellone hanno */
const WINDOWS: [number, string][] = [
  [4.6, 'carne'],
  [0.9, 'prodotti'],
  [-5.3, 'gelati'],
];
const WIN_W = 2.6;
const SILL = FL + 0.8;

const GREY: RGB = [0.6, 0.62, 0.64];
const RIB: RGB = [0.48, 0.5, 0.54];
const BLUE: RGB = [0.1, 0.22, 0.66];
const BLUE_RIB: RGB = [0.07, 0.15, 0.48];
const TRIM: RGB = [0.9, 0.9, 0.87];
const ROOF: RGB = [0.3, 0.29, 0.28];
const STEP: RGB = [0.5, 0.5, 0.47];
const TILE: RGB = [0.62, 0.38, 0.26];
const GROUT: RGB = [0.5, 0.3, 0.2];
const INSIDE: RGB = [0.9, 0.9, 0.88];
const CONCRETE: RGB = [0.55, 0.54, 0.5];
const LAMP: RGB = [1, 0.97, 0.9];
const DOOR_BLUE: RGB = [0.45, 0.7, 0.85];

/**
 * Costruisce lo Sputnik: `ctx` per il fuori, `inner` per il dentro (plastilina più ferma, come nelle
 * case). È aperto solo di giorno: in `day` quello che c'è solo da aperto (Filipp, le luci accese), in
 * `night` quello che c'è solo da chiuso (la porta sbarrata, le plafoniere spente); city.ts mostra l'uno o
 * l'altro e accende il collisore della porta. Restituisce dove guardare per parlare col cassiere e la porta.
 */
export function buildMarket(
  ctx: BuildContext,
  inner: BuildContext,
  day: BuildContext,
  night: BuildContext,
) {
  const X = (lx: number) => MARKET.x + lx;
  const Z = (lz: number) => MARKET.z + lz;
  const hw = MARKET.w / 2;
  const hd = MARKET.d / 2;
  /** filo esterno della facciata */
  const FZ = -hd + RECESS;
  const rnd = mulberry32(hashSeed(CITY_SEED, 'sputnik'));
  /** verso la strada (-z): il davanti degli asset (+x) gira di un quarto */
  const OUT = Math.PI / 2;
  const d0 = DOOR_X - DOOR_W / 2,
    d1 = DOOR_X + DOOR_W / 2;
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

  // ---- pavimento, gradino e scalini ----
  solid(inner, X(0), FL / 2, Z((FZ + hd) / 2), MARKET.w, FL, hd - FZ, TILE);
  for (let x = -hw + T + 0.5; x < hw - T; x += 0.5)
    inner.decal.box(X(x), FL + 0.004, Z((FZ + hd) / 2), 0.02, 0.008, hd - FZ - 2 * T, GROUT);
  for (let z = FZ + T + 0.5; z < hd - T; z += 0.5)
    inner.decal.box(X(0), FL + 0.004, Z(z), MARKET.w - 2 * T, 0.008, 0.02, GROUT);
  // il gradino lungo tutta la facciata, col fianco blu; gli scalini solo davanti alla porta e a destra
  wallX(ctx, -hw, hw, 0, FL, FZ - 0.3, 0.6, BLUE);
  wallX(ctx, -hw, 0.3, 0, 0.2, FZ - 0.8, 0.4, STEP);
  wallX(ctx, -hw, 0.3, 0, 0.1, FZ - 1.2, 0.4, STEP);

  // ---- i muri, di lamiera grigia ----
  wallX(ctx, -hw, hw, 0, H, hd - T / 2, T, GREY); // dietro
  for (const s of [-1, 1])
    solid(ctx, X(s * (hw - T / 2)), H / 2, Z((FZ + hd) / 2), T, H, hd - FZ, GREY);
  // davanti: ai lati della porta, e sopra
  wallX(ctx, -hw, d0, 0, H, FZ + T / 2, T, GREY);
  wallX(ctx, d1, hw, 0, H, FZ + T / 2, T, GREY);
  wallX(ctx, d0, d1, FL + DOOR_H, H, FZ + T / 2, T, GREY);
  // le onde della lamiera: righe più scure, ma non sopra vetrine e porta
  const free = (x: number) =>
    !(x > d0 - 0.75 && x < d1 + 0.75) && WINDOWS.every(([w]) => Math.abs(x - w) > WIN_W / 2 + 0.1);
  for (let x = -hw + 0.45; x < hw - 0.35; x += 0.22)
    if (free(x)) ctx.decal.box(X(x), (FL + 3.9) / 2, Z(FZ - 0.004), 0.05, 3.9 - FL, 0.008, RIB);
  for (const s of [-1, 1])
    for (let z = FZ + 0.3; z < hd - 0.1; z += 0.22)
      ctx.decal.box(X(s * (hw + 0.004)), H / 2, Z(z), 0.008, H - 0.1, 0.05, RIB);
  for (let x = -hw + 0.2; x < hw; x += 0.22)
    ctx.decal.box(X(x), H / 2, Z(hd + 0.004), 0.05, H - 0.1, 0.008, RIB);
  // il tetto piatto
  solid(ctx, X(0), H + 0.075, Z((FZ + hd) / 2), MARKET.w, 0.15, hd - FZ, ROOF);

  // ---- la fascia blu: dritta in alto, inclinata sotto (fa da tettoia), che gira sui fianchi ----
  const B0 = 3.95,
    B1 = 5.2;
  ctx.clay.box(X(0), (B0 + B1) / 2, Z(FZ - 0.15), MARKET.w + 0.2, B1 - B0, 0.3, BLUE);
  ctx.clay.box(X(0), B0 - 0.25, Z(FZ - 0.45), MARKET.w + 0.2, 0.67, 0.06, BLUE, [0.46, 0, 0]);
  for (let x = -hw + 0.1; x < hw; x += 0.35) {
    ctx.decal.box(X(x), (B0 + B1) / 2, Z(FZ - 0.304), 0.08, B1 - B0 - 0.1, 0.008, BLUE_RIB);
  }
  for (const s of [-1, 1]) {
    ctx.clay.box(
      X(s * (hw - T / 2 + 0.05)),
      (H + B1) / 2,
      Z((FZ + hd) / 2 - 0.15),
      T + 0.1,
      B1 - H,
      hd - FZ + 0.3,
      BLUE,
    );
    // i pilastri blu agli angoli, giù fino al gradino, e il bordo bianco
    solid(ctx, X(s * (hw - 0.1)), (FL + B0) / 2, Z(FZ - 0.08), 0.36, B0 - FL, 0.26, BLUE);
    ctx.clay.box(X(s * (hw + 0.08)), (FL + B1) / 2, Z(FZ - 0.15), 0.05, B1 - FL, 0.34, TRIM);
  }
  ctx.clay.box(X(0), B1 + 0.03, Z(FZ - 0.15), MARKET.w + 0.26, 0.06, 0.34, TRIM);

  // ---- vetrine, porta, insegna, ringhiere ----
  for (const [x, v] of WINDOWS) {
    stampAsset(ctx, 'vetrina-negozio', X(x), SILL, Z(FZ), OUT, { variant: v });
    // da dentro: il retro del cartellone, acceso dal negozio
    inner.glow.box(X(x), SILL + 0.78, Z(FZ + T + 0.02), WIN_W - 0.2, 1.4, 0.02, [0.85, 0.8, 0.6]);
  }
  stampAsset(ctx, 'porta-sputnik', X(DOOR_X), FL, Z(FZ), OUT);
  stampAsset(ctx, 'insegna-sputnik', X(DOOR_X), FL + 2.78, Z(FZ), OUT);
  for (const x of [5.85, 3.65, 1.45])
    stampAsset(ctx, 'ringhiera-rossa', X(x), FL, Z(FZ - 0.55), OUT, { variant: '2.2' });
  stampAsset(ctx, 'ringhiera-rossa', X(-hw + 0.1), 0.1, Z(FZ - 0.75), 0, { variant: '1.2' });

  // ---- dentro: muri bianchi, soffitto, luci ----
  const lining = (x0: number, x1: number, y0: number, y1: number, z: number) =>
    inner.clay.box(X((x0 + x1) / 2), (y0 + y1) / 2, Z(z), x1 - x0, y1 - y0, 0.02, INSIDE);
  lining(-hw + T, hw - T, FL, H, hd - T - 0.01);
  lining(-hw + T, d0, FL, H, FZ + T + 0.01);
  lining(d1, hw - T, FL, H, FZ + T + 0.01);
  lining(d0, d1, FL + DOOR_H, H, FZ + T + 0.01);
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
  inner.clay.box(X(0), H - 0.01, Z((FZ + hd) / 2), MARKET.w - 2 * T, 0.02, hd - FZ - 2 * T, INSIDE);
  for (const x of [-4.5, -1.5, 1.5, 4.5])
    for (const z of [-0.8, 1.9]) {
      stampAsset(day, 'plafoniera', X(x), H - 0.02, Z(z), 0);
      night.clay.box(X(x), H - 0.03, Z(z), 0.6, 0.04, 0.6, [0.55, 0.55, 0.52]);
    }
  for (const x of [-3, 3]) addLight(day, X(x), H - 0.5, Z(0.6), LAMP, 1.2, 8);
  // di notte: la porta chiusa a chiave, azzurra col vetro scuro e il cartello appeso
  night.clay.box(X(DOOR_X), FL + DOOR_H / 2, Z(FZ), DOOR_W - 0.12, DOOR_H - 0.06, 0.06, DOOR_BLUE);
  night.clay.box(X(DOOR_X), FL + 1.55, Z(FZ - 0.035), DOOR_W - 0.5, 0.9, 0.02, [0.12, 0.14, 0.16]);
  night.clay.box(X(DOOR_X), FL + 1.35, Z(FZ - 0.05), 0.5, 0.26, 0.02, [0.92, 0.9, 0.82]);
  night.decal.box(X(DOOR_X), FL + 1.35, Z(FZ - 0.062), 0.38, 0.05, 0.004, [0.7, 0.12, 0.1]);
  night.clay.box(X(DOOR_X - 0.5), FL + 1.0, Z(FZ - 0.06), 0.05, 0.1, 0.04, [0.6, 0.6, 0.58]); // maniglia

  // ---- dentro: la cassa a destra di chi entra, Filipp dietro; banchi frigo in fila, scaffali ai muri ----
  const [cashX, , cashZ] = MARKET_CASHIER;
  // le persone guardano verso -z: girato di un quarto, Filipp guarda i clienti (+x)
  stampAsset(inner, 'cassa-bilancia', cashX + 1, FL, cashZ, 0);
  stampAsset(day, 'persona', cashX, FL, cashZ, -Math.PI / 2, {
    variant: 'capellone',
    rnd: mulberry32(hashSeed(CITY_SEED, 'filipp-rotonov')),
  });
  const SHELF = T + 0.18;
  for (const x of [5.4, 3, 0.6, -1.8])
    stampAsset(inner, 'scaffale-alimentari', X(x), FL, Z(hd - SHELF), OUT, { rnd });
  for (const z of [-1, 1.4]) {
    stampAsset(inner, 'scaffale-alimentari', X(-hw + SHELF), FL, Z(z), 0, { rnd });
    stampAsset(inner, 'scaffale-alimentari', X(hw - SHELF), FL, Z(z), Math.PI, { rnd });
  }
  // sotto le due vetrine lontane dalla cassa, mobiletti bassi contro la facciata
  for (const x of [0.9, 4.6])
    stampAsset(inner, 'scaffale-alimentari', X(x), FL, Z(FZ + SHELF), -OUT, {
      variant: 'basso',
      rnd,
    });
  for (const x of [4, 2, 0]) stampAsset(inner, 'banco-frigo', X(x), FL, Z(2.4), OUT, { rnd });
  stampAsset(inner, 'frigo', X(-hw + 0.75), FL, Z(3.1), 0);
  for (const [x, v] of [
    [-1.7, 'angurie'],
    [-2.5, 'uva'],
  ] as const)
    stampAsset(inner, 'cassetta-frutta', X(x), FL, Z(2.4), 0, { variant: v, rnd });

  // ---- fuori: l'aiuola di sassi, le angurie, la bici di Filipp, il cassonetto sul retro ----
  ctx.decal.box(X(0), 0.015, Z(-hd - 2), MARKET.w, 0.03, 4, CONCRETE);
  stampAsset(ctx, 'aiuola-sassi', X(5), 0, Z(FZ - 1), -OUT, { rnd });
  stampAsset(ctx, 'gabbia-angurie', X(hw + 1.6), 0, Z(-1.2), Math.PI / 2, { rnd });
  stampAsset(ctx, 'bicicletta', X(-hw - 1), 0, Z(FZ - 0.9), OUT, {
    colors: { telaio: [0.6, 0.12, 0.1] },
  });
  stampAsset(ctx, 'cassonetto', X(hw + 1.2), 0, Z(hd - 1), Math.PI);

  return {
    /** la testa del cassiere: lì si guarda per comprare */
    cashier: new THREE.Vector3(cashX, FL + 1.5, cashZ),
    /** il collisore della porta chiusa: acceso solo di notte */
    door: ctx.phys.box(X(DOOR_X), FL + DOOR_H / 2, Z(FZ), DOOR_W / 2, DOOR_H / 2, 0.12),
  };
}
