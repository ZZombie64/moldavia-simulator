import * as THREE from 'three';
import { MARKET, MARKET_CASHIER, mulberry32, hashSeed, CITY_SEED } from '@game/shared';
import { stampAsset } from '../../assets';
import type { RGB } from '../../render/clay';
import { PALETTE, addLight, solid, type BuildContext } from '../context';

// Lo Sputnik, il minimarket sul viale accanto al palazzo della banda (posto in pianta.json e
// shared/src/market.ts):
// un padiglione basso di mattoni intonacati, porta e due vetrine sul marciapiede, la tenda rossa e
// l'insegna sul tetto. Dentro: scaffali, frighi, cassette e il bancone con Filipp Rotonov.
// Il guscio si costruisce qui come i palazzi; tutto il resto viene dal catalogo.

const H = 3.4;
const T = 0.25;
const WALL: RGB = [0.78, 0.74, 0.62];
const PLINTH: RGB = [0.42, 0.4, 0.38];
const ROOF: RGB = [0.3, 0.29, 0.28];
const AWNING: RGB = [0.72, 0.16, 0.12];
const FLOOR: RGB = [0.55, 0.47, 0.36];
const CONCRETE: RGB = [0.55, 0.54, 0.5];
const FRAME: RGB = [0.2, 0.24, 0.3];
/** la porta: larga, in mezzo alla facciata */
const DOOR = 2.2;

/**
 * Costruisce lo Sputnik: `ctx` per il fuori, `inner` per il dentro (plastilina più ferma, come nelle
 * case). Restituisce dove guardare per parlare col cassiere.
 */
export function buildMarket(ctx: BuildContext, inner: BuildContext) {
  const X = (lx: number) => MARKET.x + lx;
  const Z = (lz: number) => MARKET.z + lz;
  const hw = MARKET.w / 2;
  const hd = MARKET.d / 2;
  const rnd = mulberry32(hashSeed(CITY_SEED, 'sputnik'));

  // ---- il guscio ----
  inner.clay.box(X(0), 0.03, Z(0), MARKET.w - 2 * T, 0.06, MARKET.d - 2 * T, FLOOR);
  solid(ctx, X(0), H / 2, Z(hd - T / 2), MARKET.w, H, T, WALL); // dietro
  for (const s of [-1, 1]) solid(ctx, X(s * (hw - T / 2)), H / 2, Z(0), T, H, MARKET.d, WALL);
  // davanti: due pezzi di muro ai lati della porta e l'architrave sopra
  const side = hw - DOOR / 2;
  for (const s of [-1, 1])
    solid(ctx, X(s * (DOOR / 2 + side / 2)), H / 2, Z(-hd + T / 2), side, H, T, WALL);
  solid(ctx, X(0), (H + 2.4) / 2, Z(-hd + T / 2), DOOR, H - 2.4, T, WALL);
  // zoccolo scuro tutto attorno, il tetto piatto col bordo
  ctx.clay.box(X(0), 0.3, Z(-hd - 0.02), MARKET.w + 0.04, 0.6, 0.06, PLINTH);
  solid(ctx, X(0), H + 0.15, Z(0), MARKET.w + 0.4, 0.3, MARKET.d + 0.4, ROOF);
  // le vetrine accese, col telaio, viste da fuori e da dentro
  for (const s of [-1, 1]) {
    const cx = X(s * (DOOR / 2 + side / 2));
    for (const [z, n] of [
      [Z(-hd - 0.01), -1],
      [Z(-hd + T + 0.01), 1],
    ] as const) {
      ctx.clay.box(cx, 1.7, z + n * 0.01, side - 1, 1.6, 0.05, FRAME);
      ctx.glow.box(cx, 1.7, z + n * 0.03, side - 1.3, 1.35, 0.03, PALETTE.litWindow);
    }
  }
  // la tenda rossa sopra la porta, un po' inclinata, e il piazzale di cemento fino al marciapiede
  ctx.clay.box(X(0), 2.75, Z(-hd - 0.75), DOOR + 1.2, 0.1, 1.5, AWNING, [0.18, 0, 0]);
  ctx.decal.box(X(0), 0.015, Z(-hd - 2), MARKET.w, 0.03, 4, CONCRETE);
  stampAsset(ctx, 'insegna-sputnik', X(0), H + 0.3, Z(-hd - 0.05), Math.PI / 2);

  // ---- dentro ----
  // il bancone di traverso sul lato est, col cassiere dietro che guarda la porta
  const [cashX, , cashZ] = MARKET_CASHIER;
  stampAsset(inner, 'bancone-negozio', cashX - 1, 0, cashZ, Math.PI, { rnd });
  stampAsset(inner, 'persona', cashX, 0, cashZ, Math.PI / 2, {
    variant: 'uomo',
    rnd: mulberry32(hashSeed(CITY_SEED, 'filipp-rotonov')),
  });
  // scaffali lungo il muro ovest e quello in fondo, i frighi a est
  for (const lz of [-1.5, 1.3])
    stampAsset(inner, 'scaffalatura', X(-hw + 0.6), 0, Z(lz), 0, { rnd });
  for (const lx of [-3.4, -0.6])
    stampAsset(inner, 'scaffalatura', X(lx), 0, Z(hd - 0.6), Math.PI / 2, { rnd });
  for (const lz of [1.7, 2.6]) stampAsset(inner, 'frigo', X(hw - 0.6), 0, Z(lz), Math.PI);
  for (const [lx, lz, v] of [
    [1.6, 2.4, 'pomodori'],
    [2.4, 2.4, 'peperoni'],
    [1.6, 1.5, 'uva'],
  ] as const)
    stampAsset(inner, 'cassetta-frutta', X(lx), 0, Z(lz), 0, { variant: v, rnd });
  for (const lx of [-1.4, 1.4])
    stampAsset(inner, 'lampada-soffitto', X(lx), H, Z(0), 0, { variant: 'accesa' });
  addLight(inner, X(0), H - 0.6, Z(0), PALETTE.bulb, 1.3, 9);

  // ---- fuori: angurie, cassette, una panchina, la bici di Filipp, il cassonetto sul retro ----
  stampAsset(ctx, 'gabbia-angurie', X(hw + 1.6), 0, Z(-1.2), Math.PI / 2, { rnd });
  for (const lx of [-4.6, -3.8, -3])
    stampAsset(ctx, 'cassetta-frutta', X(lx), 0, Z(-hd - 0.5), Math.PI / 2, {
      variant: 'angurie',
      rnd,
    });
  stampAsset(ctx, 'panchina', X(-hw + 0.9), 0, Z(-hd - 1), Math.PI / 2);
  stampAsset(ctx, 'bicicletta', X(2.6), 0, Z(-hd - 0.45), 0, {
    colors: { telaio: [0.6, 0.12, 0.1] },
  });
  stampAsset(ctx, 'cassonetto', X(hw + 1.2), 0, Z(hd - 1), Math.PI);

  return {
    /** la testa del cassiere: lì si guarda per comprare */
    cashier: new THREE.Vector3(cashX, 1.5, cashZ),
  };
}
