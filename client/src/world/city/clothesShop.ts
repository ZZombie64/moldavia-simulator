import * as THREE from 'three';
import { CLOTHES_CLERK, CLOTHES_SHOP, CITY_SEED, hashSeed, mulberry32 } from '@game/shared';
import { stampAsset } from '../../assets';
import { FIGURES } from '../../npc/acting';
import type { RGB } from '../../render/clay';
import { addLight, type BuildContext } from '../context';

// Il negozio di vestiti sul viale, «Видишь туфли — видишь деньги» (posto in pianta.json e shared/src/clothesShop.ts).
// Rifatto povero in Blender il 24 dicembre, dentro e fuori: qui si montano i pezzi (catalog/negozi/vestiti.ts). Il guscio
// coi muri, i collisori, i camerini, la stufa e la scarpa di cartapesta è `negozio-vestiti` (blender/negozio-vestiti/).
// Come lo Sputnik: aperto di giorno (`day`), chiuso a chiave di notte (`night`); city.ts sceglie quale si vede.
// Le misure qui sotto sono anche in negozio_vestiti.py: se cambiano, cambiano in tutti e due.

/** altezza del soffitto da terra */
const H = 3.6;
/** spessore dei muri, col rivestimento di dentro */
const T = 0.25;
const LINED = T + 0.08;
/** pavimento rialzato: due scalini */
const FL = 0.25;
/** la facciata è arretrata dal filo della pianta: davanti ci stanno gli scalini */
const RECESS = 1.2;
const DOOR_W = 1.6;
const DOOR_H = 2.4;
const SILL = FL + 0.5;
/** le due vetrine: centro lungo x, e chi c'è dentro */
const WINDOWS = [
  [-4.4, 'crepa', 'tuta', 'pelle'],
  [4.4, 'toppa', 'vestito', 'completo'],
] as const;

const PAVEMENT: RGB = [0.55, 0.54, 0.5];
/** neon vecchi, bianco sporco */
const LAMP: RGB = [0.95, 0.95, 0.86];

/** il neon guasto è acceso adesso? Due sussulti ogni sei secondi, dall'orologio del server */
export const clothesFlicker = (now: number) => {
  const t = now % 6100;
  return !(t < 90 || (t > 170 && t < 420) || (t > 480 && t < 540) || (t > 3300 && t < 3380));
};

export function buildClothesShop(
  ctx: BuildContext,
  inner: BuildContext,
  day: BuildContext,
  night: BuildContext,
  /** il tubo guasto da solo: city.ts lo accende e lo spegne (clothesFlicker) */
  faulty: BuildContext,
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

  // ---- il guscio: fuori con la città, dentro con le case; porta e luci secondo l'ora ----
  for (const [c, variant] of [
    [ctx, 'fuori'],
    [inner, 'dentro'],
    [day, 'aperto'],
    [night, 'chiuso'],
    [faulty, 'guasto'],
  ] as const)
    stampAsset(c, 'negozio-vestiti', X(0), 0, Z(0), 0, { variant });
  ctx.decal.box(X(0), 0.015, Z(-hd - 2), CLOTHES_SHOP.w, 0.03, 4, PAVEMENT);
  stampAsset(ctx, 'insegna-vestiti', X(0), H + 0.1, Z(FZ - 0.2), OUT);

  // ---- le vetrine, coi manichini sui bancali ----
  for (const [x, glass, left, right] of WINDOWS) {
    stampAsset(ctx, 'vetrata-vestiti', X(x), SILL, Z(FZ + T / 2), OUT, { variant: glass });
    for (const [dx, variant] of [
      [-1.35, left],
      [1.35, right],
    ] as const)
      stampAsset(inner, 'manichino', X(x + dx), SILL, Z(FZ + T + 0.45), OUT, { variant, rnd });
  }

  // ---- il bancone a sinistra di chi entra (+x), Franciscu dietro ----
  const [clerkX, , clerkZ] = CLOTHES_CLERK;
  // le persone guardano verso −z: girato di un quarto, Franciscu guarda i clienti (−x)
  stampAsset(inner, 'banco-vestiti', clerkX - 0.9, FL, clerkZ, Math.PI, { rnd });
  FIGURES.push({
    id: 'franciscu-conturv',
    x: clerkX,
    y: FL,
    z: clerkZ,
    yaw: Math.PI / 2,
    shop: true,
  });
  stampAsset(inner, 'logo-vestiti', X(hw - T - 0.04), FL + 2.45, clerkZ, Math.PI);

  // ---- stender in mezzo, scarpe ai muri, lo specchio ----
  for (const [x, z, yaw, variant] of [
    [-4.3, 0.1, 0, 'lunghe'],
    [-2.5, 0.1, 0, 'corte'],
    [2.4, -0.5, 0, 'lunghe'],
    [5, -1.45, OUT, 'corte'],
  ] as const)
    stampAsset(inner, 'stender-vestiti', X(x), FL, Z(z), yaw, { variant, rnd });
  for (const [z, variant] of [
    [-0.95, 'uomo'],
    [0.97, 'donna'],
    [2.89, 'uomo'],
  ] as const)
    stampAsset(inner, 'scaffale-scarpe', X(-hw + LINED), FL, Z(z), 0, { variant, rnd });
  for (const [x, variant] of [
    [-2.45, 'donna'],
    [-0.5, 'uomo'],
  ] as const)
    stampAsset(inner, 'scaffale-scarpe', X(x), FL, Z(hd - LINED), OUT, { variant, rnd });
  stampAsset(inner, 'specchio-negozio', X(4.3), FL, Z(hd - LINED), OUT);

  for (const x of [-4.2, 4]) addLight(day, X(x), H - 0.7, Z(0.7), LAMP, 1.15, 9);
  // la lampadina nuda sulla porta, accesa a negozio chiuso
  addLight(night, X(-0.98), 2.35, Z(FZ - 0.3), [1, 0.78, 0.45], 0.8, 6);
  addLight(faulty, X(0), H - 0.8, Z(2.5), LAMP, 0.7, 6);

  return {
    /** la testa del commesso: lì si guarda per comprare */
    clerk: new THREE.Vector3(clerkX, FL + 1.5, clerkZ),
    /** la luce del tubo che sfarfalla */
    faulty: faulty.lights.at(-1)!,
    /** il collisore della porta chiusa: acceso solo di notte */
    door: ctx.phys.box(X(0), FL + DOOR_H / 2, Z(FZ), DOOR_W / 2, DOOR_H / 2, 0.12),
  };
}
