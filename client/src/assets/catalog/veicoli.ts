import * as THREE from 'three';
import type { RGB } from '../../render/clay';
import { C, defineAssets } from '../kit';

// Veicoli. Davanti = +x, origine a terra (tranne ruota e volante: origine al mozzo).

export const CAR_COLORS: RGB[] = [
  [0.82, 0.78, 0.66], // beige
  [0.86, 0.86, 0.84], // bianco
  [0.45, 0.1, 0.12], // ciliegia
  [0.45, 0.6, 0.75], // celeste
  [0.38, 0.42, 0.25], // verde oliva
  [0.65, 0.45, 0.15], // senape
];

/** cuscini dei posti della berlina della banda, a terra (0 = guida, a sinistra) */
export const GANG_SEATS: [number, number, number][] = [
  [0.05, 0.52, -0.36],
  [0.05, 0.52, 0.36],
  [-0.85, 0.52, -0.36],
  [-0.85, 0.52, 0.36],
];
/** raggio delle ruote della berlina (anche per la fisica) */
export const WHEEL_R = 0.3;

const TYRE: RGB = [0.08, 0.08, 0.08];

export const VEICOLI = defineAssets([
  {
    id: 'berlina',
    name: 'Berlina squadrata anni 70',
    cat: 'veicoli',
    slots: { carrozzeria: CAR_COLORS[0]! },
    // parcheggiata: con ruote e collisori · in-strada: luci accese a parte (tag "luci")
    // banda: senza vetri né ruote (girano a parte), materasso sul tetto, tag "fari" e "stop"
    variants: ['parcheggiata', 'in-strada', 'banda'],
    build(k) {
      sedan(k, k.c.carrozzeria!, k.variant);
    },
  },
  {
    id: 'ruota',
    name: 'Ruota con coppa cromata',
    cat: 'veicoli',
    build(k) {
      // gomma, cerchio chiaro, coppa cromata con un bottone scuro: si vede che gira
      k.cyl(0, 0, 0, WHEEL_R, 0.17, TYRE, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0, 0, 0, WHEEL_R * 0.62, 0.178, [0.55, 0.55, 0.52], { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0, 0, 0, WHEEL_R * 0.42, 0.19, C.chrome, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0, 0, 0, 0.04, 0.2, C.black, { rot: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        k.box(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0, 0.035, 0.035, 0.185, C.black);
      }
    },
  },
  {
    id: 'volante',
    name: 'Volante',
    cat: 'veicoli',
    build(k) {
      // anello nel piano YZ: gira attorno a x
      k.torus(0, 0, 0, 0.15, C.black, { rot: [0, Math.PI / 2, 0] });
      k.box(0, 0, 0, 0.03, 0.28, 0.04, C.black);
    },
  },
  {
    id: 'fuoristrada-milizia',
    name: 'Fuoristrada della milizia',
    cat: 'veicoli',
    build(k) {
      const paint: RGB = [0.85, 0.82, 0.55];
      // squadrato, giallo con la fascia blu, lampeggianti a parte (tag lampA / lampB)
      k.box(0, 0.85, 0, 3.9, 0.9, 1.75, paint);
      k.box(-0.3, 1.6, 0, 2.5, 0.7, 1.7, paint);
      k.box(0, 0.9, 0, 3.92, 0.18, 1.77, [0.15, 0.25, 0.6]);
      k.box(-0.3, 1.62, 0, 2.3, 0.5, 1.72, [0.05, 0.06, 0.08], { layer: 'glow' });
      for (const x of [-1.25, 1.25])
        for (const z of [-0.85, 0.85])
          k.cyl(x, 0.38, z, 0.38, 0.25, TYRE, { rot: [Math.PI / 2, 0, 0] });
      k.box(1.96, 0.6, 0, 0.06, 0.2, 1.6, C.chrome);
      for (const z of [-0.6, 0.6]) k.box(1.96, 1.0, z, 0.05, 0.16, 0.2, [0.85, 0.85, 0.75]);
      k.box(-0.3, 2.03, -0.25, 0.3, 0.15, 0.2, [0.3, 0.5, 1], { layer: 'glow', tag: 'lampA' });
      k.box(-0.3, 2.03, 0.25, 0.3, 0.15, 0.2, [0.3, 0.5, 1], { layer: 'glow', tag: 'lampB' });
    },
  },
  {
    id: 'filobus',
    name: 'Filobus',
    cat: 'veicoli',
    // n: z della corsia rispetto al centro del viale (le aste salgono ai fili, sopra z = ±0.6)
    n: -1.8,
    build(k) {
      // aste: dal tetto, inclinate all'indietro fino ai fili a 6.6 m
      for (const wz of [-0.6, 0.6]) {
        const dz = wz - k.n,
          dy = 6.6 - 3.0,
          dx = -4.5;
        const len = Math.hypot(dx, dy, dz);
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(dx, dy, dz).normalize(),
        );
        const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
        k.part('cyl', 1 + dx / 2, 3 + dy / 2, dz / 2, 0.04, len, 0.04, [0.15, 0.15, 0.15], {
          rot: [e.x, e.y, e.z],
        });
      }
      // crema e blu
      const cream: RGB = [0.86, 0.82, 0.68],
        blue: RGB = [0.2, 0.32, 0.55];
      k.box(0, 1.65, 0, 11, 2.5, 2.5, cream);
      k.box(0, 0.75, 0, 11.04, 0.5, 2.54, blue);
      k.box(0, 2.0, 0, 11.06, 0.8, 2.4, [0.08, 0.1, 0.12]);
      k.box(5.53, 2.0, 0, 0.04, 0.9, 2.2, [0.08, 0.1, 0.12]);
      k.box(0, 2.95, 0, 9, 0.12, 2.2, [0.6, 0.6, 0.58]);
      for (const x of [-3.5, 3.5])
        for (const s of [-1, 1])
          k.cyl(x, 0.5, s * 1.2, 0.5, 0.3, TYRE, { rot: [Math.PI / 2, 0, 0] });
    },
  },
  {
    id: 'bicicletta',
    name: 'Bicicletta',
    cat: 'veicoli',
    slots: { telaio: [0.2, 0.35, 0.6] },
    build(k) {
      const f = k.c.telaio!;
      for (const x of [-0.5, 0.5]) k.torus(x, 0.33, 0, 0.33, TYRE);
      k.cyl(0, 0.55, 0, 0.02, 0.85, f, { rot: [0, 0, Math.PI / 2] });
      k.cyl(-0.25, 0.45, 0, 0.02, 0.6, f, { rot: [0, 0, 0.7] });
      k.cyl(0.25, 0.45, 0, 0.02, 0.6, f, { rot: [0, 0, -0.7] });
      k.blob(-0.3, 0.85, 0, 0.12, 0.03, 0.06, C.black);
      k.post(-0.3, 0.55, 0, 0.015, 0.3, f);
      k.post(0.45, 0.55, 0, 0.015, 0.4, f);
      k.cyl(0.45, 0.95, 0, 0.015, 0.5, C.chrome, { rot: [Math.PI / 2, 0, 0] });
    },
  },
]);

/**
 * La berlina: tre volumi squadrati di fine anni 70 (cofano lungo, baule piatto, montanti sottili),
 * quattro fari tondi nella calandra larga, paraurti cromati con i rostri di gomma, fanali orizzontali.
 * Ruote: passo 2.42, carreggiata 1.36, raggio WHEEL_R. Davanti +x, origine a terra.
 */
function sedan(k: import('../kit').Kit, body: RGB, variant: string) {
  const banda = variant === 'banda';
  const solid = variant === 'parcheggiata';
  const L = 4.06,
    W = 1.61;
  const shade = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
  const GLASS: RGB = [0.05, 0.06, 0.08];
  const RUBBER: RGB = [0.06, 0.06, 0.06];
  const o = (extra: object = {}) => ({ solid, ...extra });

  // ---- carrozzeria: fiancata fino alla cintura, cofano e baule appena più bassi
  k.block(-L / 2, L / 2, 0.3, 0.84, -W / 2, W / 2, body, o());
  k.block(0.98, L / 2 - 0.02, 0.84, 0.88, -W / 2 + 0.03, W / 2 - 0.03, shade(body, 0.96)); // cofano
  k.block(-L / 2 + 0.02, -1.3, 0.84, 0.89, -W / 2 + 0.03, W / 2 - 0.03, shade(body, 0.96)); // baule
  // piega laterale cromata e il sotto scuro
  for (const s of [-1, 1]) {
    k.block(-L / 2 + 0.1, L / 2 - 0.1, 0.7, 0.72, s * (W / 2 + 0.005) - 0.005, s * (W / 2 + 0.005) + 0.005, C.chrome);
    k.block(-1.6, 1.6, 0.24, 0.31, s * (W / 2 - 0.05) - 0.03, s * (W / 2 - 0.05) + 0.03, RUBBER);
    // passaruota: archi scuri attorno alle ruote
    for (const x of [-1.21, 1.21]) k.blob(x, 0.36, s * (W / 2 - 0.02), 0.42, 0.34, 0.08, RUBBER);
    // giunture delle portiere e maniglie
    for (const x of [0.92, 0.0, -0.95])
      k.box(x, 0.58, s * (W / 2 + 0.006), 0.012, 0.52, 0.006, shade(body, 0.55), { layer: 'decal' });
    for (const x of [0.1, -0.85]) k.box(x, 0.78, s * (W / 2 + 0.012), 0.12, 0.025, 0.02, C.chrome);
    // specchietto sulla portiera
    k.box(0.85, 0.95, s * (W / 2 + 0.06), 0.06, 0.08, 0.1, C.chrome);
  }

  // ---- abitacolo: montanti sottili, tetto piatto con le gocciolatoie, vetri (non nella banda)
  const ROOF = 1.4;
  k.block(-1.05, 0.45, ROOF - 0.05, ROOF, -0.73, 0.73, body, o());
  for (const s of [-1, 1]) {
    k.block(-1.05, 0.45, ROOF - 0.03, ROOF - 0.01, s * 0.735 - 0.01, s * 0.735 + 0.01, C.chrome);
    // montante A inclinato, B dritto, C inclinato all'indietro
    k.box(0.71, 1.14, s * 0.72, 0.05, 0.6, 0.05, body, { rot: [0, 0, 0.55] });
    k.box(-0.38, 1.12, s * 0.74, 0.08, 0.56, 0.05, body);
    k.box(-1.18, 1.14, s * 0.72, 0.05, 0.58, 0.05, body, { rot: [0, 0, -0.45] });
  }
  if (!banda) {
    k.box(0.72, 1.14, 0, 0.02, 0.6, 1.42, GLASS, { rot: [0, 0, 0.55], layer: 'glow' }); // parabrezza
    k.box(-1.18, 1.14, 0, 0.02, 0.58, 1.42, GLASS, { rot: [0, 0, -0.45], layer: 'glow' }); // lunotto
    for (const s of [-1, 1])
      k.block(-1.1, 0.6, 0.9, ROOF - 0.06, s * 0.725 - 0.005, s * 0.725 + 0.005, GLASS, { layer: 'glow' });
    // sedili visti da fuori
    for (const x of [0.05, -0.85]) k.block(x - 0.25, x + 0.25, 0.86, 1.02, -0.6, 0.6, [0.25, 0.17, 0.12]);
  }

  // ---- davanti: calandra larga a listelli, quattro fari tondi con la ghiera cromata
  const FX = L / 2 + 0.01;
  k.block(FX - 0.02, FX + 0.01, 0.56, 0.8, -0.66, 0.66, C.black);
  for (let i = 0; i < 4; i++) k.box(FX + 0.015, 0.6 + i * 0.055, 0, 0.012, 0.012, 0.6, C.chrome);
  const lampFront = banda ? { layer: 'glow' as const, tag: 'fari' } : variant === 'in-strada' ? { layer: 'glow' as const, tag: 'luci' } : {};
  const LIGHT: RGB = banda || variant === 'in-strada' ? [1, 0.95, 0.75] : [0.85, 0.85, 0.78];
  for (const z of [-0.6, -0.42, 0.42, 0.6]) {
    k.torus(FX + 0.02, 0.68, z, 0.08, C.chrome, { rot: [0, Math.PI / 2, 0] });
    // nella banda un faro guarda storto
    const tilt = banda && z === -0.6 ? 0.3 : 0;
    k.cyl(FX + 0.01, 0.68, z, 0.07, 0.04, LIGHT, { ...lampFront, rot: [0, tilt, Math.PI / 2] });
  }
  // frecce arancio sotto, targa bianca senza scritte
  for (const s of [-1, 1]) k.box(FX, 0.5, s * 0.66, 0.03, 0.05, 0.14, [0.9, 0.5, 0.1]);
  k.box(FX + 0.06, 0.36, 0, 0.01, 0.11, 0.48, [0.88, 0.88, 0.84]);

  // ---- dietro: fanali orizzontali rosso e arancio, targa, tubo di scappamento
  const BX = -L / 2 - 0.01;
  const stop = banda ? { layer: 'glow' as const, tag: 'stop' } : variant === 'in-strada' ? { layer: 'glow' as const, tag: 'luci' } : {};
  for (const s of [-1, 1]) {
    k.box(BX, 0.68, s * 0.58, 0.03, 0.13, 0.3, [0.8, 0.08, 0.05], stop);
    k.box(BX, 0.68, s * 0.37, 0.03, 0.13, 0.1, [0.9, 0.5, 0.1]);
  }
  k.box(BX - 0.005, 0.56, 0, 0.01, 0.11, 0.48, [0.88, 0.88, 0.84]);
  k.cyl(BX - 0.08, 0.24, 0.45, 0.03, 0.25, C.black, { rot: [0, 0, Math.PI / 2] });

  // ---- paraurti cromati con i rostri di gomma, che girano sui fianchi
  for (const s of [-1, 1]) {
    const bx = s * (L / 2 + 0.06);
    k.block(bx - 0.04, bx + 0.04, 0.38, 0.47, -0.8, 0.8, C.chrome, o());
    for (const z of [-0.8, 0.8]) k.block(bx - s * 0.25, bx, 0.38, 0.47, z - 0.03, z + 0.03, C.chrome);
    for (const z of [-0.35, 0.35]) k.box(bx + s * 0.03, 0.42, z, 0.06, 0.16, 0.08, RUBBER);
  }

  if (!banda) {
    // ruote ferme (la banda le ha a parte, girano)
    for (const x of [-1.21, 1.21])
      for (const z of [-0.68, 0.68]) {
        k.cyl(x, WHEEL_R, z, WHEEL_R, 0.17, TYRE, { rot: [Math.PI / 2, 0, 0] });
        k.cyl(x, WHEEL_R, z, WHEEL_R * 0.42, 0.19, C.chrome, { rot: [Math.PI / 2, 0, 0] });
      }
    return;
  }

  // ---- la macchina della banda: portiera rossa di un'altra macchina, ruggine, materasso sul tetto
  k.block(-0.92, -0.02, 0.34, 0.83, -W / 2 - 0.012, -W / 2 - 0.002, [0.5, 0.12, 0.12]);
  k.blob(-1.65, 0.45, W / 2 + 0.005, 0.25, 0.12, 0.01, [0.45, 0.28, 0.18], { layer: 'decal' });
  k.blob(1.6, 0.86, 0.3, 0.2, 0.01, 0.15, [0.45, 0.28, 0.18], { layer: 'decal' });
  k.block(-1.0, 0.4, ROOF, ROOF + 0.17, -0.65, 0.65, [0.85, 0.82, 0.72]);
  for (let i = 0; i < 6; i++)
    k.block(-0.95 + i * 0.24, -0.88 + i * 0.24, ROOF + 0.002, ROOF + 0.172, -0.652, 0.652, [0.45, 0.55, 0.75]);
  for (const x of [-0.7, 0.15]) k.block(x - 0.015, x + 0.015, ROOF - 0.08, ROOF + 0.19, -0.8, 0.8, [0.75, 0.68, 0.45]);
  // dentro: pavimento, cruscotto con il santino, volante a parte, sedili
  k.block(-1.5, 0.9, 0.3, 0.34, -0.74, 0.74, [0.15, 0.13, 0.12]);
  k.block(0.62, 0.86, 0.72, 0.9, -0.74, 0.74, [0.2, 0.18, 0.16]);
  k.box(0.7, 0.94, 0.25, 0.05, 0.08, 0.05, [0.85, 0.7, 0.25]);
  for (const [sx, sy, sz] of GANG_SEATS) {
    k.box(sx, sy - 0.06, sz, 0.5, 0.12, 0.6, [0.35, 0.2, 0.15]);
    k.box(sx - 0.28, sy + 0.26, sz, 0.1, 0.56, 0.6, [0.35, 0.2, 0.15], { rot: [0, 0, -0.15] });
  }
}
