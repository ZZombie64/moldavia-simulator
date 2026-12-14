import type { RGB } from '../../../render/clay';
import { digitRects } from '../../digits';
import { C, type Kit } from '../../kit';

// La berlina squadrata di fine anni 70 (generica, nessuna marca): tre volumi, quattro fari tondi,
// paraurti cromati sottili, passaruota tondi. Davanti = +x, origine a terra, z a destra.
// Rifatta da zero il 12 dicembre, a strati: scocca, serra (montanti, tetto, vetri), muso, coda,
// abitacolo (cruscotto con le lancette, pedali e leva del cambio che si muovono).

/** cuscini dei posti, a terra (0 = guida, a sinistra) */
export const GANG_SEATS: [number, number, number][] = [
  [-0.15, 0.47, -0.37],
  [-0.15, 0.47, 0.37],
  [-0.88, 0.47, -0.31],
  [-0.88, 0.47, 0.31],
];
/** raggio delle ruote (anche per la fisica) */
export const WHEEL_R = 0.3;
/** assi: davanti sbalzo corto, dietro lungo (passo 2.42), carreggiata ±0.68 */
export const AXLE = { front: 1.385, rear: -1.035, track: 0.68 };
/** lunghezza, larghezza, tetto, cintura */
export const SEDAN = { L: 4.07, W: 1.61, roof: 1.42, belt: 0.88 };
/**
 * Pezzi che vehicles/car.ts muove (tag con perno): leva del cambio, pedali, lancette.
 * Leva: rotation.z < 0 la porta avanti, rotation.x > 0 a destra. Pedali: rotation.z > 0 premuti.
 * Lancette: rotation.x, 0 = in alto, positivo verso destra di chi guarda.
 */
export const SEDAN_PARTS = {
  lever: 'leva',
  pedals: ['pedale-frizione', 'pedale-freno', 'pedale-gas'] as const,
  tach: 'ago-giri',
  speedo: 'ago-vel',
  /** finestrella della marcia fra i due strumenti: una sola visibile */
  gears: ['R', 'N', '1', '2', '3', '4'].map((g) => `marcia-${g}`),
};
/** mozzo del volante (a terra) e quanto è inclinato: il bordo alto sta più avanti, il quadro si legge dentro */
export const STEERING = { x: 0.41, y: 0.95, tilt: -0.42 };
/** fondo scala degli strumenti: giri e km/h, su 270 gradi */
export const DIAL = { rpm: 7000, kmh: 160, red: 5800, from: -2.36, span: 4.72 };

const shade = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];

/**
 * Misure della scocca che servono anche ai pezzi a parte (ruggine, materasso, motore): sottoporta, raggio e cima
 * dei passaruota, pareti dei vani ruota, base del parabrezza e del lunotto, tetto, montante B, serra.
 */
const BODY = {
  SILL: 0.24,
  AR: 0.42,
  ARCH_TOP: 0.74,
  WELL: { front: 0.28, rear: 0.56 },
  COWL: 0.82,
  DECK: -1.3,
  ROOF_F: 0.22,
  ROOF_R: -0.95,
  BX: -0.27,
  GH: 0.69,
};
/** il vano motore, fra i vani delle ruote davanti (docs/auto/README.md): dove sta il motore, a terra */
export const ENGINE_BAY = { x: 1.36, y: 0.31, halfZ: 0.27, x0: 0.98, x1: 1.82, top: 0.8 };

export function sedan(k: Kit, body: RGB, variant: string) {
  const banda = variant === 'banda';
  const parked = variant === 'parcheggiata';
  const lit = banda || variant === 'in-strada';
  const { L, W, roof: ROOF, belt: BELT } = SEDAN;
  const HL = L / 2,
    HW = W / 2;
  const FA = AXLE.front,
    RA = AXLE.rear;
  const GLASS: RGB = [0.6, 0.7, 0.75];
  const RUBBER: RGB = [0.06, 0.06, 0.06];
  const DARK: RGB = [0.05, 0.05, 0.05];
  const CARPET: RGB = [0.16, 0.13, 0.11];
  const TRIM: RGB = banda ? [0.42, 0.24, 0.16] : [0.32, 0.22, 0.17];
  const VINYL: RGB = banda ? [0.38, 0.2, 0.13] : [0.3, 0.18, 0.12];
  const DASH: RGB = [0.13, 0.12, 0.12];
  const LINER: RGB = [0.78, 0.74, 0.64];
  const lip = shade(body, 0.9);
  const SILL = BODY.SILL;
  /** passaruota: raggio dell'arco attorno al mozzo, e dove la fiancata torna piena */
  const AR = BODY.AR;
  const ARCH_TOP = BODY.ARCH_TOP;
  /** parete interna del vano ruota (z): davanti profonda (la ruota sterza), dietro a filo della gomma */
  const WELL = BODY.WELL;
  /** faccia interna di portiere e fianchi dell'abitacolo: il vetro scende dietro */
  const IN = 0.665;
  /** fine del cofano (base del parabrezza), inizio del baule (base del lunotto) */
  const COWL = BODY.COWL,
    DECK = BODY.DECK;
  /** tetto sopra i vetri, montante B, mezza larghezza della serra */
  const ROOF_F = BODY.ROOF_F,
    ROOF_R = BODY.ROOF_R;
  const BX = BODY.BX;
  const GH = BODY.GH;
  const rx = Math.PI / 2;

  // ---- collisori (solo parcheggiata): scatole semplici invece della lamiera
  if (parked) {
    k.collider(0, (SILL + BELT) / 2, 0, L, BELT - SILL, W);
    k.collider(
      (ROOF_F + ROOF_R) / 2,
      (BELT + ROOF) / 2,
      0,
      ROOF_F - ROOF_R + 0.6,
      ROOF - BELT,
      W - 0.2,
    );
  }

  // ================= scocca =================
  const lowSegs: [number, number][] = [
    [FA + AR, HL - 0.04],
    [RA + AR, FA - AR],
    [-HL + 0.04, RA - AR],
  ];
  for (const s of [-1, 1]) {
    const z0 = s * (HW - 0.04),
      z1 = s * HW;
    // sotto: pannelli fra i passaruota; sopra: fiancata piena fino alla cintura
    for (const [x0, x1] of lowSegs) k.block(x0, x1, SILL, ARCH_TOP, z0, z1, body);
    k.block(-HL + 0.04, HL - 0.04, ARCH_TOP, BELT - 0.03, z0, z1, body);
    for (const a of [FA, RA]) {
      // l'arco tondo: colonnine a passo d'angolo dalla curva in su, e un bordo largo che copre i gradini
      const N = 24;
      for (let i = 0; i < N; i++) {
        const [t0, t1] = [(Math.PI * i) / N, (Math.PI * (i + 1)) / N];
        const ya = WHEEL_R + Math.sin((t0 + t1) / 2) * AR;
        if (ya < ARCH_TOP - 0.003)
          k.block(a + Math.cos(t1) * AR, a + Math.cos(t0) * AR, ya, ARCH_TOP, z0, z1, body);
      }
      const M = 14;
      for (let j = 0; j < M; j++) {
        const t = (Math.PI * (j + 0.5)) / M;
        k.box(
          a + Math.cos(t) * (AR + 0.004),
          WHEEL_R + Math.sin(t) * (AR + 0.004),
          s * (HW - 0.012),
          0.104,
          0.05,
          0.048,
          lip,
          {
            rot: [0, 0, t + Math.PI / 2],
          },
        );
      }
      for (const e of [-1, 1])
        k.box(
          a + e * (AR + 0.004),
          (SILL + WHEEL_R) / 2,
          s * (HW - 0.012),
          0.05,
          WHEEL_R - SILL + 0.01,
          0.048,
          lip,
        );
      // vano ruota chiuso (parete, testate, cielo): la ruota ci sta dentro e non tocca né pavimento né sedili
      const w = a === FA ? WELL.front : WELL.rear;
      const [zw0, zw1] = [s * w, s * (HW - 0.04)];
      k.block(a - AR, a + AR, SILL - 0.02, ARCH_TOP + 0.02, s * (w - 0.012), zw0, DARK);
      k.block(a - AR, a + AR, ARCH_TOP, ARCH_TOP + 0.02, zw0, zw1, DARK);
      for (const e of [-1, 1])
        k.block(a + e * AR, a + e * (AR + 0.012), SILL - 0.02, ARCH_TOP + 0.02, zw0, zw1, DARK);
    }
    // spalla arrotondata sotto la cintura, spigoli verticali tondi davanti e dietro
    k.capsule(0, BELT - 0.045, s * (HW - 0.012), 0.035, L - 0.2, shade(body, 1.04), {
      rot: [0, 0, rx],
    });
    for (const ex of [-1, 1])
      k.capsule(
        ex * (HL - 0.045),
        (SILL + BELT - 0.06) / 2,
        s * (HW - 0.045),
        0.045,
        BELT - SILL - 0.15,
        body,
      );
    // sottoporta nero fra gli archi, modanatura cromata, giunture e maniglie delle portiere
    k.block(RA + AR, FA - AR, SILL - 0.02, SILL + 0.05, z1 - 0.01 * s, z1 + 0.012 * s, RUBBER);
    for (const [x0, x1] of [
      [FA + 0.29, HL - 0.1],
      [RA + 0.29, FA - 0.29],
      [-HL + 0.1, RA - 0.29],
    ] as const)
      k.box((x0 + x1) / 2, 0.64, s * (HW + 0.004), x1 - x0, 0.018, 0.006, C.chrome, {
        layer: 'decal',
      });
    const seam = (x: number, y0: number, y1: number) =>
      k.box(x, (y0 + y1) / 2, s * (HW + 0.003), 0.008, y1 - y0, 0.005, shade(body, 0.45), {
        layer: 'decal',
      });
    seam(0.8, SILL + 0.05, BELT - 0.04);
    seam(BX + 0.025, SILL + 0.05, BELT - 0.04);
    seam(BX - 0.025, SILL + 0.05, BELT - 0.04);
    seam(-0.9, ARCH_TOP + 0.01, BELT - 0.04);
    k.box(0.11, SILL + 0.07, s * (HW + 0.003), 1.38, 0.008, 0.005, shade(body, 0.45), {
      layer: 'decal',
    });
    for (const x of [BX + 0.17, -0.8]) {
      k.box(x, 0.78, s * (HW + 0.012), 0.12, 0.022, 0.018, C.chrome);
      k.box(x + 0.04, 0.78, s * (HW + 0.004), 0.03, 0.03, 0.006, DARK, { layer: 'decal' });
    }
    // cintura: piano fra la fiancata e la serra, sopra le portiere
    k.block(DECK, COWL, BELT - 0.03, BELT, s * (GH - 0.02), s * HW, shade(body, 0.97));
  }
  // fondo, davanti e dietro della scocca
  for (const [x0, x1, z] of [
    [FA + AR, HL - 0.04, HW - 0.03],
    [FA - AR, FA + AR, WELL.front],
    [RA + AR, FA - AR, HW - 0.03],
    [RA - AR, RA + AR, WELL.rear],
    [-HL + 0.04, RA - AR, HW - 0.03],
  ] as const)
    k.block(x0, x1, SILL - 0.02, SILL + 0.03, -z, z, [0.1, 0.09, 0.08]);
  k.block(HL - 0.05, HL - 0.01, SILL, BELT - 0.05, -HW + 0.04, HW - 0.04, body);
  k.block(-HL + 0.01, -HL + 0.05, SILL, BELT - 0.03, -HW + 0.04, HW - 0.04, body);
  // gonnellino sotto il muso e sotto la coda, più scuro
  k.block(
    HL - 0.12,
    HL - 0.02,
    SILL - 0.035,
    SILL + 0.02,
    -HW + 0.045,
    HW - 0.045,
    shade(body, 0.75),
  );
  k.block(
    -HL + 0.02,
    -HL + 0.12,
    SILL - 0.035,
    SILL + 0.02,
    -HW + 0.045,
    HW - 0.045,
    shade(body, 0.75),
  );

  // cofano: piano con il bordo davanti arrotondato e due nervature. Nella banda si apre (tag "cofano", perno
  // sulla cerniera davanti al parabrezza): sotto c'è il vano motore
  const hood = banda ? { tag: 'cofano' } : {};
  if (banda) k.anchor('cofano', COWL + 0.02, BELT - 0.01, 0);
  k.block(
    COWL,
    HL - 0.03,
    BELT - 0.045,
    BELT - 0.005,
    -HW + 0.02,
    HW - 0.02,
    shade(body, 0.98),
    hood,
  );
  k.capsule(HL - 0.035, BELT - 0.03, 0, 0.028, W - 0.12, shade(body, 0.98), {
    ...hood,
    rot: [rx, 0, 0],
  });
  for (const z of [-0.36, 0.36])
    k.box((COWL + HL) / 2, BELT - 0.002, z, HL - COWL - 0.1, 0.006, 0.012, shade(body, 0.82), {
      ...hood,
      layer: 'decal',
    });
  if (banda) {
    // sotto il cofano: la lamiera di rinforzo, più scura
    k.block(
      COWL + 0.06,
      HL - 0.1,
      BELT - 0.06,
      BELT - 0.045,
      -HW + 0.12,
      HW - 0.12,
      shade(body, 0.55),
      hood,
    );
    engineBay(k, { COWL, HL, HW, SILL, FA, AR, WELL: WELL.front, DARK });
  }
  k.block(
    COWL - 0.02,
    COWL + 0.1,
    BELT - 0.04,
    BELT + 0.012,
    -HW + 0.05,
    HW - 0.05,
    [0.1, 0.1, 0.1],
  ); // griglia del parabrezza
  for (const z of [-0.25, 0.25])
    k.box(COWL + 0.13, BELT + 0.005, z, 0.02, 0.012, 0.02, C.black, hood); // spruzzini
  k.block(COWL - 0.03, COWL, SILL, BELT, -HW + 0.04, HW - 0.04, DASH); // paratia motore/abitacolo

  // ================= muso =================
  const FX = HL - 0.01;
  // cornice cromata dei fari a coppie, nera dentro; calandra a listelli in mezzo
  for (const s of [-1, 1]) {
    const za = s * 0.33,
      zb = s * 0.755;
    k.block(FX, FX + 0.02, 0.6, 0.78, Math.min(za, zb), Math.max(za, zb), C.chrome);
    k.block(
      FX + 0.02,
      FX + 0.025,
      0.612,
      0.768,
      Math.min(za, zb) + 0.012,
      Math.max(za, zb) - 0.012,
      DARK,
      { layer: 'decal' },
    );
    for (const z of [0.44, 0.64]) {
      const zz = s * z;
      k.torus(FX + 0.03, 0.69, zz, 0.074, C.chrome, { rot: [0, rx, 0] });
      k.cyl(FX + 0.024, 0.69, zz, 0.07, 0.012, [0.55, 0.57, 0.55], { rot: [0, 0, rx] });
      const tilt = 0;
      const lamp = banda
        ? { layer: 'glow' as const, tag: 'fari' }
        : variant === 'in-strada'
          ? { layer: 'glow' as const, tag: 'luci' }
          : {};
      k.cyl(FX + 0.034, 0.69, zz, 0.06, 0.012, lit ? [1, 0.95, 0.75] : [0.85, 0.85, 0.78], {
        ...lamp,
        rot: [0, tilt, rx],
      });
      k.blob(FX + 0.042, 0.71, zz - 0.02, 0.012, 0.015, 0.02, [1, 1, 1], { layer: 'decal' }); // riflesso
    }
    // freccia arancio sotto la cornice
    k.block(FX - 0.005, FX + 0.025, 0.52, 0.575, s * 0.56, s * 0.72, [0.95, 0.55, 0.12]);
  }
  k.block(FX, FX + 0.02, 0.585, 0.795, -0.31, 0.31, C.chrome);
  k.block(FX + 0.02, FX + 0.025, 0.597, 0.783, -0.298, 0.298, DARK, { layer: 'decal' });
  for (let i = 0; i < 5; i++) k.box(FX + 0.03, 0.62 + i * 0.037, 0, 0.012, 0.011, 0.58, C.chrome);
  for (const z of [-0.15, 0, 0.15]) k.box(FX + 0.032, 0.69, z, 0.01, 0.18, 0.01, C.chrome);
  k.blob(FX + 0.04, 0.69, 0, 0.012, 0.035, 0.05, C.chrome); // stemma senza nome
  k.box(FX + 0.01, 0.335, 0, 0.012, 0.11, 0.48, [0.88, 0.88, 0.84]); // targa bianca, niente scritte

  // ================= coda =================
  const RX = -HL + 0.01;
  const stop = banda
    ? { layer: 'glow' as const, tag: 'stop' }
    : variant === 'in-strada'
      ? { layer: 'glow' as const, tag: 'luci' }
      : {};
  for (const s of [-1, 1]) {
    const lo = (a: number, b: number) => [Math.min(s * a, s * b), Math.max(s * a, s * b)] as const;
    const [za, zb] = lo(0.4, 0.77);
    k.block(RX - 0.02, RX, 0.6, 0.78, za, zb, C.chrome);
    const [ra, rb] = lo(0.5, 0.755);
    k.block(RX - 0.03, RX - 0.015, 0.67, 0.765, ra, rb, [0.8, 0.08, 0.05], stop);
    k.block(RX - 0.028, RX - 0.015, 0.615, 0.66, ra, rb, [0.95, 0.55, 0.12]);
    const [wa, wb] = lo(0.415, 0.49);
    k.block(RX - 0.028, RX - 0.015, 0.615, 0.765, wa, wb, [0.85, 0.85, 0.8]);
  }
  k.block(RX - 0.012, RX, 0.58, 0.7, -0.24, 0.24, [0.88, 0.88, 0.84]); // targa
  k.box(RX - 0.02, 0.72, 0, 0.03, 0.02, 0.12, C.chrome); // luce targa
  k.cyl(RX - 0.04, 0.185, 0.45, 0.028, 0.24, C.black, { rot: [0, 0, rx] }); // scappamento

  // ================= paraurti cromati che girano sui fianchi, rostri di gomma =================
  for (const s of [-1, 1]) {
    const bx = s * (HL + 0.06);
    k.capsule(bx, 0.44, 0, 0.042, W - 0.12, C.chrome, { rot: [rx, 0, 0] });
    for (const z of [-1, 1])
      k.capsule(bx - s * 0.14, 0.44, z * (HW - 0.01), 0.04, 0.24, C.chrome, { rot: [0, 0, rx] });
    for (const z of [-0.33, 0.33])
      k.block(bx + s * 0.02, bx + s * 0.075, 0.37, 0.52, z - 0.04, z + 0.04, RUBBER);
    k.block(bx - s * 0.06, bx - s * 0.02, 0.41, 0.47, -0.4, 0.4, [0.2, 0.2, 0.2]); // staffe
  }

  // ================= serra: montanti, tetto, vetri =================
  const aAng = Math.atan2(COWL - ROOF_F, ROOF - BELT);
  const cAng = -Math.atan2(ROOF_R - DECK, ROOF - BELT);
  const aLen = Math.hypot(COWL - ROOF_F, ROOF - BELT),
    cLen = Math.hypot(ROOF_R - DECK, ROOF - BELT);
  const midY = (ROOF + BELT) / 2;
  // tetto con gli spigoli tondi e la gocciolatoia cromata
  k.block(ROOF_R, ROOF_F, ROOF - 0.05, ROOF, -GH + 0.03, GH - 0.03, body);
  for (const s of [-1, 1]) {
    k.capsule((ROOF_R + ROOF_F) / 2, ROOF - 0.03, s * (GH - 0.03), 0.03, ROOF_F - ROOF_R, body, {
      rot: [0, 0, rx],
    });
    k.box(
      (ROOF_R + ROOF_F) / 2,
      ROOF - 0.052,
      s * (GH + 0.002),
      ROOF_F - ROOF_R + 0.1,
      0.014,
      0.014,
      C.chrome,
    );
  }
  for (const x of [ROOF_F, ROOF_R])
    k.capsule(x, ROOF - 0.03, 0, 0.03, 2 * GH - 0.06, body, { rot: [rx, 0, 0] });
  k.block(ROOF_R - 0.03, ROOF_F + 0.03, ROOF - 0.075, ROOF - 0.05, -GH + 0.04, GH - 0.04, LINER); // cielo
  for (const s of [-1, 1]) {
    const z = s * (GH - 0.01);
    // (più corti della linea tetto-cintura, e spostati in giù: la punta resta dentro lo spigolo del tetto)
    const down = (ang: number, d: number): [number, number] => [
      Math.sin(ang) * d,
      -Math.cos(ang) * d,
    ];
    const [adx, ady] = down(aAng, 0.028),
      [cdx, cdy] = down(cAng, 0.045);
    k.box((COWL + ROOF_F) / 2 + adx, midY + ady, z, 0.055, aLen - 0.036, 0.05, body, {
      rot: [0, 0, aAng],
    });
    k.box(BX, midY, z, 0.08, ROOF - BELT, 0.05, body);
    k.box((DECK + ROOF_R) / 2 + 0.01 + cdx, midY + cdy, z, 0.13, cLen - 0.07, 0.05, body, {
      rot: [0, 0, cAng],
    });
    k.box(0.38, midY - 0.04, s * GH, 0.02, ROOF - BELT - 0.12, 0.03, C.chrome); // telaio del deflettore
    k.box(-0.985, midY - 0.02, s * GH, 0.02, ROOF - BELT - 0.06, 0.03, C.chrome); // e del vetrino dietro
    // guarnizione nera alla base dei vetri
    k.block(DECK, COWL, BELT, BELT + 0.012, s * (GH - 0.015), s * (GH + 0.01), RUBBER);
  }
  const gl = { layer: 'glass' as const };
  // tergicristalli appoggiati alla base del parabrezza
  for (const z of [-0.36, 0.2]) {
    k.box(COWL - 0.005, BELT + 0.035, z, 0.01, 0.014, 0.46, C.black, { rot: [0.05, 0, aAng] });
    k.cyl(COWL + 0.015, BELT + 0.018, z + 0.2, 0.012, 0.03, C.black);
  }
  k.box((COWL + ROOF_F) / 2 - 0.01, midY, 0, 0.012, aLen, 2 * GH - 0.04, GLASS, {
    ...gl,
    rot: [0, 0, aAng],
  });
  k.box((DECK + ROOF_R) / 2 + 0.01, midY, 0, 0.012, cLen, 2 * GH - 0.04, GLASS, {
    ...gl,
    rot: [0, 0, cAng],
  });
  // guarnizione nera attorno al parabrezza: sotto e sopra (ai lati ci sono i montanti)
  for (const t of [0.02, 0.98]) {
    const gx = COWL + (ROOF_F - COWL) * t - 0.012,
      gy = BELT + (ROOF - BELT) * t;
    k.box(gx, gy, 0, 0.02, 0.03, 2 * GH - 0.04, RUBBER, { rot: [0, 0, aAng] });
  }
  for (const s of [-1, 1]) {
    // deflettore davanti e vetrino fisso dietro: triangoli fatti a strisce sotto i montanti
    const N = 6;
    for (let i = 0; i < N; i++) {
      const y0 = BELT + ((ROOF - 0.05 - BELT) * i) / N,
        y1 = BELT + ((ROOF - 0.05 - BELT) * (i + 1)) / N;
      const t = ((y0 + y1) / 2 - BELT) / (ROOF - BELT);
      const ax = COWL + (ROOF_F - COWL) * t - 0.03,
        cx = DECK + (ROOF_R - DECK) * t + 0.05;
      if (ax > 0.4) k.block(0.39, ax, y0, y1, s * GH - 0.003, s * GH + 0.003, GLASS, gl);
      if (cx < -0.99) k.block(cx, -0.99, y0, y1, s * GH - 0.003, s * GH + 0.003, GLASS, gl);
    }
  }
  // finestrini delle portiere: perno alla cintura, vehicles/car.ts li accorcia (vetro-N). Così il vetro
  // abbassato sparisce nella portiera invece di spuntare nell'abitacolo o nella ruota
  const doors = [0, 1, 2, 3].map((seat) => ({ seat, s: seat % 2 ? 1 : -1 }));
  for (const d of doors) {
    const [x0, x1] = d.seat < 2 ? [BX + 0.04, 0.37] : [-0.98, BX - 0.04];
    const tag = `vetro-${d.seat}`;
    k.anchor(tag, (x0 + x1) / 2, BELT, d.s * GH);
    k.block(x0, x1, BELT, ROOF - 0.05, d.s * GH - 0.003, d.s * GH + 0.003, GLASS, { ...gl, tag });
    k.block(x0, x1, ROOF - 0.07, ROOF - 0.05, d.s * GH - 0.006, d.s * GH + 0.006, C.chrome, {
      tag,
    });
  }
  // specchietti: retrovisore interno e due sulle portiere (la superficie la mette vehicles/car.ts)
  k.box(0.3, ROOF - 0.12, 0, 0.03, 0.07, 0.22, [0.1, 0.1, 0.1]);
  k.cyl(0.272, ROOF - 0.095, 0, 0.008, 0.08, [0.1, 0.1, 0.1], { rot: [0, 0, 0.83] });
  k.anchor('specchio-c', 0.283, ROOF - 0.12, 0);
  for (const [s, side] of [
    [-1, 's'],
    [1, 'd'],
  ] as const) {
    k.box(0.72, BELT + 0.03, s * (HW + 0.03), 0.05, 0.03, 0.07, C.chrome);
    k.box(0.72, BELT + 0.1, s * (HW + 0.09), 0.046, 0.1, 0.136, C.chrome);
    k.blob(0.743, BELT + 0.1, s * (HW + 0.09), 0.025, 0.048, 0.066, C.chrome);
    k.anchor(`specchio-${side}`, 0.693, BELT + 0.1, s * (HW + 0.09));
  }

  // ================= baule: vano aperto in alto, coperchio con la cerniera davanti =================
  const TY = BELT - 0.02;
  k.block(-HL + 0.05, RA - AR - 0.012, 0.32, 0.35, -HW + 0.04, HW - 0.04, CARPET); // fondo, stretto fra le ruote
  k.block(RA - AR - 0.012, DECK, 0.32, 0.35, -WELL.rear + 0.012, WELL.rear - 0.012, CARPET);
  k.block(DECK - 0.02, DECK, 0.35, TY, -WELL.rear + 0.012, WELL.rear - 0.012, DASH); // schienale del divano visto dal baule
  k.block(DECK - 0.02, DECK, ARCH_TOP + 0.02, TY, -HW + 0.04, HW - 0.04, DASH);
  k.anchor('baule-dentro', (DECK - HL) / 2, 0.36, 0);
  k.anchor('baule', DECK, TY, 0);
  const lid = { tag: 'baule' };
  k.block(-HL + 0.02, DECK, TY, TY + 0.035, -HW + 0.02, HW - 0.02, shade(body, 0.98), lid);
  k.capsule(-HL + 0.035, TY + 0.012, 0, 0.026, W - 0.12, shade(body, 0.98), {
    ...lid,
    rot: [rx, 0, 0],
  });
  k.block(-HL + 0.1, DECK - 0.05, TY - 0.03, TY, -HW + 0.15, HW - 0.15, shade(body, 0.6), lid); // rinforzo sotto
  k.box(-HL + 0.02, TY - 0.03, 0, 0.03, 0.05, 0.1, C.chrome, lid); // serratura

  if (!banda) {
    // le ruote ferme (la banda le ha a parte: girano e molleggiano)
    for (const x of [FA, RA])
      for (const s of [-1, 1]) k.include('ruota', x, WHEEL_R, s * AXLE.track, s > 0 ? 0 : Math.PI);
    if (parked) return;
    // dalla strada si vede dentro: cruscotto, sedili e poco altro
    k.block(RA + AR + 0.012, COWL - 0.03, SILL + 0.02, 0.28, -HW + 0.04, HW - 0.04, CARPET);
    k.block(0.56, COWL - 0.05, 0.62, BELT + 0.03, -IN, IN, DASH);
    for (const [sx, sy, sz] of GANG_SEATS.slice(0, 2)) {
      k.box(sx, sy - 0.05, sz, 0.48, 0.12, 0.46, VINYL);
      k.box(sx - 0.27, sy + 0.3, sz, 0.1, 0.62, 0.46, VINYL, { rot: [0, 0, 0.14] });
    }
    k.block(-1.2, -0.66, 0.28, GANG_SEATS[2]![1], -0.53, 0.53, VINYL);
    k.box(-1.19, 0.68, 0, 0.1, 0.42, 1.06, VINYL, { rot: [0, 0, 0.07] });
    return;
  }

  // ================= abitacolo (solo la banda: ci si sta dentro) =================
  // moquette, tappetini di gomma, tunnel basso (la leva e il freno a mano ci stanno sopra)
  k.block(RA + AR + 0.012, COWL - 0.03, SILL + 0.02, 0.28, -HW + 0.05, HW - 0.05, CARPET);
  k.block(DECK, RA + AR + 0.012, SILL + 0.02, 0.28, -WELL.rear + 0.012, WELL.rear - 0.012, CARPET);
  for (const z of [-0.38, 0.38]) {
    k.block(0.2, 0.7, 0.28, 0.288, z - 0.2, z + 0.2, RUBBER);
    for (let i = 0; i < 6; i++)
      k.box(0.26 + i * 0.075, 0.289, z, 0.02, 0.004, 0.34, [0.13, 0.13, 0.13], { layer: 'decal' });
  }
  k.block(-0.6, COWL - 0.03, 0.28, 0.33, -0.115, 0.115, CARPET);
  k.part('cyl', 0.08, 0.31, 0, 0.08, 1.36, 0.115, CARPET, { rot: [0, 0, rx] }); // ovale: non buca il pianale

  const REAR_X = RA + AR + 0.03; // dove finisce il vano ruota, visto da dentro
  const WELL_IN = WELL.rear - 0.03;
  for (const d of doors) {
    const { s } = d;
    const front = d.seat < 2;
    const z = (inset: number) => s * (IN - inset);
    const [x0, x1] = front ? [BX + 0.03, COWL - 0.03] : [REAR_X, BX - 0.03];
    // pannello in finta pelle; dietro, sopra la ruota, continua solo la parte alta
    k.block(x0, x1, 0.28, BELT, z(0), z(-0.013), TRIM);
    const top0 = front ? x0 : DECK;
    if (!front) {
      k.block(DECK, REAR_X, ARCH_TOP + 0.02, BELT, z(0), z(-0.013), TRIM);
      // il passaruota visto da dentro, foderato: fianco, testata, cielo
      k.block(
        DECK,
        REAR_X,
        0.28,
        ARCH_TOP + 0.035,
        s * WELL_IN,
        s * (WELL_IN + 0.016),
        shade(TRIM, 0.85),
      );
      k.block(
        REAR_X - 0.016,
        REAR_X,
        0.28,
        ARCH_TOP + 0.035,
        s * WELL_IN,
        s * (HW - 0.05),
        shade(TRIM, 0.85),
      );
      k.block(
        DECK,
        REAR_X,
        ARCH_TOP + 0.021,
        ARCH_TOP + 0.035,
        s * WELL_IN,
        z(0),
        shade(TRIM, 0.85),
      );
    }
    k.block(top0, x1, BELT - 0.04, BELT + 0.012, z(0.025), z(-0.018), DASH); // davanzale, dentro il vetro
    k.cyl(x0 + (front ? 0.07 : 0.22), BELT + 0.028, z(0.004), 0.006, 0.036, C.chrome); // pomolino della sicura
    // fascia bassa di moquette, filo cromato, impunture
    k.block(x0 + 0.01, x1 - 0.01, 0.29, 0.4, z(0.006), z(0), CARPET);
    k.box((x0 + x1) / 2, 0.79, z(0.002), x1 - x0 - 0.03, 0.01, 0.006, C.chrome);
    for (const y of [0.45, 0.5])
      k.box((x0 + x1) / 2, y, z(0.001), x1 - x0 - 0.05, 0.005, 0.004, shade(TRIM, 0.65), {
        layer: 'decal',
      });
    // tasca (davanti), bracciolo, maniglia, manovella
    const ax = front ? 0.16 : -0.44;
    if (front) k.block(0.22, 0.62, 0.3, 0.42, z(0.036), z(0), shade(TRIM, 0.8));
    k.capsule(ax, 0.575, z(0.02), 0.026, front ? 0.3 : 0.16, VINYL, { rot: [0, 0, rx] });
    const hx = front ? 0.47 : -0.39;
    k.box(hx, 0.83, z(0.004), 0.1, 0.034, 0.008, DARK);
    k.box(hx + 0.01, 0.83, z(0.012), 0.07, 0.014, 0.012, C.chrome);
    const cx = front ? 0.41 : -0.45,
      cy = 0.69;
    const tag = { tag: `manovella-${d.seat}` };
    k.anchor(tag.tag, cx, cy, z(0.006));
    k.cyl(cx, cy, z(0.008), 0.022, 0.02, C.chrome, { ...tag, rot: [rx, 0, 0] });
    k.box(cx, cy + 0.035, z(0.019), 0.016, 0.085, 0.008, C.chrome, tag);
    k.cyl(cx, cy + 0.07, z(0.036), 0.013, 0.034, [0.12, 0.1, 0.09], { ...tag, rot: [rx, 0, 0] });
  }
  // montanti rivestiti di chiaro, appena dentro la lamiera e i vetri
  for (const s of [-1, 1]) {
    const z = s * 0.65;
    k.block(BX - 0.034, BX + 0.034, 0.28, ROOF - 0.06, z - 0.006, z + 0.006, LINER);
    k.box(
      (COWL + ROOF_F) / 2 - Math.cos(aAng) * 0.032,
      midY - Math.sin(aAng) * 0.032,
      z,
      0.05,
      aLen - 0.06,
      0.012,
      LINER,
      { rot: [0, 0, aAng] },
    );
    k.box(
      (DECK + ROOF_R) / 2 + Math.cos(cAng) * 0.05,
      midY + Math.sin(cAng) * 0.05,
      z,
      0.1,
      cLen - 0.08,
      0.012,
      LINER,
      { rot: [0, 0, cAng] },
    );
    k.block(ROOF_R, ROOF_F, ROOF - 0.085, ROOF - 0.06, s * 0.635, s * 0.665, LINER); // profilo sopra le portiere
  }

  // ---- cruscotto: plancia imbottita col bordo tondo, quadro con due strumenti, radio, cassetto
  const DX = 0.56;
  k.block(DX, COWL - 0.045, 0.6, BELT + 0.01, -IN + 0.005, IN - 0.005, DASH);
  k.block(DX - 0.04, COWL - 0.085, BELT, BELT + 0.045, -IN + 0.03, IN - 0.03, [0.09, 0.08, 0.08]);
  k.capsule(DX - 0.04, BELT + 0.02, 0, 0.026, 2 * IN - 0.115, [0.09, 0.08, 0.08], {
    rot: [rx, 0, 0],
  });
  // ---- quadro strumenti: una cuffia sopra la plancia, due quadranti grandi coi numeri, marcia e spie
  const WOOD: RGB = [0.4, 0.23, 0.12];
  const INK: RGB = [0.08, 0.07, 0.07];
  const QZ = -0.37,
    QY = 0.975,
    QX = DX - 0.02;
  // la scatola si assottiglia salendo, per stare sotto il parabrezza inclinato
  const glassX = (y: number) => COWL - ((y - BELT) * (COWL - ROOF_F)) / (ROOF - BELT);
  for (let i = 0; i < 6; i++) {
    const y0 = BELT + i * 0.03;
    k.block(
      QX + 0.008,
      Math.min(QX + 0.15, glassX(y0 + 0.03) - 0.035),
      y0,
      y0 + 0.031,
      QZ - 0.205,
      QZ + 0.205,
      [0.07, 0.065, 0.065],
    );
  }
  // cuffia: tettuccio che sporge e fianchi, così i vetri non riflettono
  k.block(
    QX - 0.035,
    glassX(1.072) - 0.035,
    1.058,
    1.072,
    QZ - 0.205,
    QZ + 0.205,
    [0.1, 0.09, 0.09],
  );
  k.capsule(QX - 0.035, 1.064, QZ, 0.009, 0.4, [0.12, 0.11, 0.11], { rot: [rx, 0, 0] });
  for (const s of [-1, 1])
    k.block(
      QX - 0.032,
      QX + 0.03,
      BELT + 0.03,
      1.062,
      QZ + s * 0.201 - 0.006,
      QZ + s * 0.201 + 0.006,
      [0.1, 0.09, 0.09],
    );
  k.block(QX, QX + 0.004, BELT + 0.005, 1.055, QZ - 0.192, QZ + 0.192, [0.06, 0.055, 0.055], {
    layer: 'glow',
  });
  const write = (txt: string, y: number, z: number, h: number, c: RGB, x: number, tag?: string) => {
    for (const r of digitRects(txt))
      k.box(x, y + r.v * h, z + r.u * h, 0.002, r.h * h, r.w * h, c, { layer: 'glow', tag });
  };
  const GR = 0.084;
  for (const g of [
    {
      z: QZ - 0.096,
      tag: SEDAN_PARTS.tach,
      max: DIAL.rpm,
      big: 1000,
      label: (v: number) => String(v / 1000),
    },
    {
      z: QZ + 0.096,
      tag: SEDAN_PARTS.speedo,
      max: DIAL.kmh,
      big: 20,
      label: (v: number) => (v % 40 ? '' : String(v)),
    },
  ]) {
    const at = (v: number) => DIAL.from + (v / g.max) * DIAL.span;
    k.cyl(QX - 0.003, QY, g.z, GR + 0.005, 0.008, [0.42, 0.42, 0.4], {
      layer: 'glow',
      rot: [0, 0, rx],
    });
    k.cyl(QX - 0.007, QY, g.z, GR, 0.006, [0.95, 0.9, 0.7], { layer: 'glow', rot: [0, 0, rx] });
    // fuori giri: l'arco rosso
    if (g.tag === SEDAN_PARTS.tach)
      for (let v = DIAL.red; v <= g.max; v += 150)
        k.box(
          QX - 0.0115,
          QY + Math.cos(at(v)) * GR * 0.92,
          g.z + Math.sin(at(v)) * GR * 0.92,
          0.002,
          0.012,
          0.012,
          [0.85, 0.08, 0.04],
          {
            rot: [at(v), 0, 0],
            layer: 'glow',
          },
        );
    // tacche: lunghe coi numeri, corte a metà
    for (let v = 0; v <= g.max; v += g.big / 2) {
      const long = v % g.big === 0;
      const a = at(v),
        len = long ? 0.016 : 0.009,
        r = GR * 0.96 - len / 2;
      k.box(
        QX - 0.013,
        QY + Math.cos(a) * r,
        g.z + Math.sin(a) * r,
        0.002,
        len,
        long ? 0.005 : 0.003,
        INK,
        { rot: [a, 0, 0], layer: 'glow' },
      );
      if (long && g.label(v))
        write(
          g.label(v),
          QY + Math.cos(a) * GR * 0.64,
          g.z + Math.sin(a) * GR * 0.64,
          v >= 100 ? 0.018 : 0.022,
          INK,
          QX - 0.013,
        );
    }
    // lancetta: perno al centro, gira attorno a x
    k.anchor(g.tag, QX - 0.018, QY, g.z);
    k.box(QX - 0.018, QY + GR * 0.36, g.z, 0.003, GR * 0.96, 0.007, [0.9, 0.12, 0.03], {
      layer: 'glow',
      tag: g.tag,
    });
    k.cyl(QX - 0.021, QY, g.z, 0.013, 0.004, C.black, {
      layer: 'glow',
      tag: g.tag,
      rot: [0, 0, rx],
    });
  }
  // la marcia: numero acceso in una finestrella nera fra i quadranti
  k.block(QX - 0.028, QX - 0.003, 0.968, 1.016, QZ - 0.019, QZ + 0.019, [0.02, 0.02, 0.02], {
    layer: 'glow',
  });
  for (const t of SEDAN_PARTS.gears)
    write(t.slice(-1), 0.992, QZ, 0.038, [1, 0.62, 0.15], QX - 0.031, t);
  // spie in basso fra i quadranti: olio, batteria, abbaglianti (spente)
  for (const [i, c] of (
    [
      [0.9, 0.2, 0.1],
      [0.9, 0.6, 0.1],
      [0.2, 0.4, 0.9],
    ] as RGB[]
  ).entries())
    k.cyl(QX - 0.005, 0.93 - i * 0.018, QZ, 0.006, 0.008, shade(c, 0.5), {
      layer: 'glow',
      rot: [0, 0, rx],
    });

  // ---- plancia: fascia di finto legno col filo cromato, interruttori, orologio, maniglia del passeggero
  k.block(DX - 0.008, DX, 0.805, 0.895, -0.14, IN - 0.02, WOOD);
  for (const [y, z] of [
    [0.822, 0.1],
    [0.845, 0.35],
    [0.868, 0.2],
    [0.882, 0.38],
  ] as const)
    k.box(DX - 0.01, y, z, 0.003, 0.004, 0.5, shade(WOOD, 0.72), { layer: 'decal' });
  for (const y of [0.803, 0.897]) k.box(DX - 0.011, y, 0.253, 0.006, 0.005, 0.785, C.chrome);
  for (let i = 0; i < 4; i++) {
    // levette basculanti a sinistra del piantone
    k.block(DX - 0.012, DX, 0.76, 0.8, -0.632 + i * 0.034, -0.608 + i * 0.034, [0.05, 0.05, 0.05]);
    k.box(DX - 0.016, 0.785, -0.62 + i * 0.034, 0.012, 0.018, 0.018, [0.75, 0.73, 0.68], {
      rot: [0, 0, 0.35],
    });
  }
  k.cyl(DX - 0.03, 0.72, -0.6, 0.006, 0.05, C.chrome, { rot: [0, 0, rx] }); // tirante dell'aria
  k.blob(DX - 0.055, 0.72, -0.6, 0.012, 0.015, 0.015, C.black);
  k.cyl(DX - 0.012, 0.85, 0.595, 0.034, 0.012, C.chrome, { rot: [0, 0, rx] }); // orologio fermo alle dieci e dieci
  k.cyl(DX - 0.018, 0.85, 0.595, 0.029, 0.006, [0.93, 0.9, 0.78], {
    layer: 'glow',
    rot: [0, 0, rx],
  });
  for (const [a, l] of [
    [-1.05, 0.018],
    [1.05, 0.024],
  ] as const)
    k.box(
      DX - 0.023,
      0.85 + Math.cos(a) * l * 0.5,
      0.595 + Math.sin(a) * l * 0.5,
      0.002,
      l,
      0.004,
      INK,
      { rot: [a, 0, 0], layer: 'glow' },
    );
  k.capsule(DX - 0.045, 0.85, 0.41, 0.011, 0.2, [0.12, 0.11, 0.11], { rot: [rx, 0, 0] }); // maniglia
  for (const z of [0.32, 0.5]) k.box(DX - 0.025, 0.85, z, 0.045, 0.018, 0.018, C.chrome);
  // cuciture sulla plancia imbottita
  k.box(DX - 0.02, BELT + 0.0465, 0.23, 0.004, 0.003, 0.76, [0.5, 0.45, 0.38], { layer: 'decal' });
  // radio: frontalino, finestrella delle stazioni (accesa a parte), due manopole, tasti
  k.anchor('radio', DX - 0.03, 0.72, 0.02);
  k.block(DX - 0.02, DX + 0.02, 0.66, 0.78, -0.12, 0.16, [0.2, 0.19, 0.18]);
  k.block(DX - 0.025, DX - 0.02, 0.7, 0.745, -0.07, 0.11, [0.25, 0.18, 0.08]);
  k.block(DX - 0.028, DX - 0.024, 0.705, 0.74, -0.065, 0.105, [1.0, 0.7, 0.3], {
    layer: 'glow',
    tag: 'radio-luce',
  });
  for (const z of [-0.095, 0.135])
    k.cyl(DX - 0.04, 0.72, z, 0.018, 0.04, C.chrome, { rot: [0, 0, rx] });
  for (let i = 0; i < 5; i++)
    k.box(DX - 0.026, 0.68, -0.05 + i * 0.035, 0.008, 0.015, 0.025, [0.1, 0.1, 0.1]);
  // bocchette con le alette e la rotellina, posacenere sotto la radio, cassetto con la serratura
  for (const z of [-0.585, 0.02]) {
    const y = z < 0 ? 0.84 : 0.85;
    k.block(DX - 0.014, DX - 0.008, y - 0.028, y + 0.028, z - 0.062, z + 0.062, C.chrome);
    k.block(DX - 0.018, DX - 0.012, y - 0.023, y + 0.023, z - 0.057, z + 0.057, [0.03, 0.03, 0.03]);
    for (let i = 0; i < 4; i++)
      k.box(DX - 0.02, y - 0.016 + i * 0.011, z, 0.012, 0.003, 0.11, [0.2, 0.19, 0.18], {
        rot: [0, 0, 0.4],
      });
    k.box(DX - 0.026, y, z, 0.01, 0.014, 0.01, C.chrome);
  }
  k.block(DX - 0.012, DX, 0.61, 0.645, -0.08, 0.12, [0.16, 0.15, 0.14]);
  k.box(DX - 0.016, 0.638, 0.02, 0.01, 0.006, 0.08, C.chrome);
  k.block(DX - 0.008, DX, 0.65, 0.79, 0.23, 0.63, [0.15, 0.14, 0.14]);
  for (const y of [0.652, 0.788])
    k.box(DX - 0.011, y, 0.43, 0.004, 0.004, 0.39, [0.04, 0.04, 0.04], { layer: 'decal' });
  k.box(DX - 0.014, 0.765, 0.43, 0.012, 0.018, 0.07, C.chrome);
  k.cyl(DX - 0.021, 0.765, 0.43, 0.005, 0.004, C.black, { rot: [0, 0, rx] });
  // piantone dello sterzo (il volante è a parte, in vehicles/car.ts) e leve dietro al volante
  const { x: VX, y: VY, tilt } = STEERING;
  const cxs = Math.cos(tilt),
    cys = Math.sin(tilt);
  k.cyl(VX + cxs * 0.17, VY + cys * 0.17, QZ, 0.032, 0.26, DASH, { rot: [0, 0, tilt + rx] });
  k.cyl(VX + cxs * 0.06, VY + cys * 0.06, QZ, 0.042, 0.07, [0.09, 0.08, 0.08], {
    rot: [0, 0, tilt + rx],
  });
  for (const s of [-1, 1]) {
    // leve di frecce e tergicristalli, col pomello
    k.cyl(VX + 0.055, VY - 0.03, QZ + s * 0.09, 0.006, 0.13, C.chrome, {
      rot: [rx - s * 0.12, 0, 0],
    });
    k.capsule(VX + 0.055, VY - 0.022, QZ + s * 0.15, 0.01, 0.03, C.black, { rot: [rx, 0, 0] });
  }
  // blocchetto con le chiavi, e il portachiavi che penzola
  k.cyl(VX + 0.1, VY - 0.07, QZ + 0.05, 0.013, 0.03, C.chrome, { rot: [rx, 0, 0] });
  k.box(VX + 0.1, VY - 0.1, QZ + 0.07, 0.004, 0.045, 0.02, [0.75, 0.6, 0.2]);

  // ---- pedaliera: tre pedali appesi sotto il cruscotto (frizione, freno, gas)
  SEDAN_PARTS.pedals.forEach((tag, i) => {
    const z = -0.5 + i * 0.12;
    const pz = i === 2 ? z + 0.02 : z;
    k.anchor(tag, 0.66, 0.6, pz);
    k.box(0.66, 0.48, pz, 0.018, 0.24, 0.018, [0.15, 0.15, 0.15], { tag, rot: [0, 0, 0.12] });
    if (i === 2)
      k.box(0.62, 0.38, pz, 0.025, 0.16, 0.05, [0.12, 0.12, 0.12], { tag, rot: [0, 0, 0.45] });
    else k.box(0.63, 0.37, pz, 0.025, 0.07, 0.07, [0.12, 0.12, 0.12], { tag, rot: [0, 0, 0.35] });
  });

  // ---- leva del cambio sul tunnel: cuffia di gomma, asta, pomello; perno alla base
  k.block(0.1, 0.3, 0.385, 0.402, -0.085, 0.085, [0.1, 0.09, 0.09]); // cornice della cuffia
  k.cone(0.2, 0.4, 0, 0.06, 0.09, [0.07, 0.07, 0.07]);
  for (const y of [0.415, 0.44])
    k.torus(0.2, y, 0, 0.052 - (y - 0.415) * 0.7, [0.11, 0.11, 0.11], { rot: [rx, 0, 0] });
  k.anchor(SEDAN_PARTS.lever, 0.2, 0.41, 0);
  k.cyl(0.2, 0.55, 0, 0.011, 0.34, C.chrome, { tag: SEDAN_PARTS.lever });
  k.blob(0.2, 0.73, 0, 0.034, 0.03, 0.034, [0.85, 0.82, 0.72], { tag: SEDAN_PARTS.lever });
  // schema delle marce sul pomello: R a destra in fondo
  k.box(0.2, 0.761, 0, 0.03, 0.004, 0.004, [0.2, 0.2, 0.2], {
    tag: SEDAN_PARTS.lever,
    layer: 'decal',
  });
  for (const z of [-0.011, 0, 0.011])
    k.box(0.2, 0.761, z, 0.004, 0.004, 0.03, [0.2, 0.2, 0.2], {
      tag: SEDAN_PARTS.lever,
      layer: 'decal',
    });
  // freno a mano fra i sedili
  k.block(-0.32, -0.12, 0.385, 0.4, -0.04, 0.04, [0.1, 0.09, 0.09]);
  k.box(-0.14, 0.44, 0, 0.3, 0.024, 0.03, C.chrome, { rot: [0, 0, 0.22] });
  k.capsule(-0.03, 0.465, 0, 0.018, 0.09, [0.1, 0.1, 0.1], { rot: [0, 0, rx + 0.22] });

  // ---- sedili: poltrone col bordo tondo e il poggiatesta, divano dietro, cappelliera
  for (const [sx, sy, sz] of GANG_SEATS.slice(0, 2)) {
    // seduta, schienale inclinato all'indietro, poggiatesta sui tubi cromati, bordino e impunture
    const PIPE = shade(VINYL, 1.5);
    k.box(sx, sy - 0.05, sz, 0.46, 0.1, 0.42, VINYL);
    k.capsule(sx + 0.23, sy - 0.045, sz, 0.052, 0.38, VINYL, { rot: [rx, 0, 0] });
    for (const s of [-1, 1])
      k.capsule(sx, sy - 0.03, sz + s * 0.2, 0.042, 0.4, VINYL, { rot: [0, 0, rx] });
    const LEAN = 0.14;
    const back = (y: number, out: number): [number, number] => [
      sx - 0.27 - Math.sin(LEAN) * (y - 0.28) + Math.cos(LEAN) * out,
      sy + 0.28 + Math.cos(LEAN) * (y - 0.28) + Math.sin(LEAN) * out,
    ];
    k.box(sx - 0.27, sy + 0.28, sz, 0.09, 0.56, 0.42, VINYL, { rot: [0, 0, LEAN] });
    for (const s of [-1, 1])
      k.capsule(sx - 0.265, sy + 0.28, sz + s * 0.2, 0.052, 0.5, VINYL, { rot: [0, 0, LEAN] });
    const [tx, ty] = back(0.55, 0);
    k.capsule(tx, ty, sz, 0.052, 0.38, VINYL, { rot: [rx, 0, 0] });
    for (const s of [-1, 1]) {
      const [px, py] = back(0.62, 0);
      k.cyl(px, py, sz + s * 0.07, 0.007, 0.12, C.chrome, { rot: [0, 0, LEAN] });
    }
    const [hx, hy] = back(0.71, 0);
    k.box(hx, hy, sz, 0.075, 0.13, 0.24, VINYL, { rot: [0, 0, LEAN] });
    for (const yy of [0.14, 0.26, 0.38, 0.5]) {
      const [lx, ly] = back(yy, 0.046);
      k.box(lx, ly, sz, 0.004, 0.01, 0.34, shade(VINYL, 0.65), {
        rot: [0, 0, LEAN],
        layer: 'decal',
      });
    }
    for (const xx of [-0.12, 0, 0.12])
      k.box(sx + xx, sy + 0.001, sz, 0.01, 0.004, 0.34, shade(VINYL, 0.65), { layer: 'decal' });
    const [bx, by] = back(0.25, -0.052); // tasca dietro lo schienale
    k.box(bx, by, sz, 0.018, 0.2, 0.3, shade(VINYL, 0.75), { rot: [0, 0, LEAN] });
    k.box(sx, sy - 0.101, sz, 0.44, 0.006, 0.4, PIPE);
    for (const s of [-1, 1])
      k.block(
        sx - 0.24,
        sx + 0.2,
        0.28,
        sy - 0.1,
        sz + s * 0.15 - 0.015,
        sz + s * 0.15 + 0.015,
        [0.12, 0.12, 0.12],
      ); // guide
  }
  // divano: sta fra i passaruota, schienale davanti al lunotto, cappelliera dietro
  const sy = GANG_SEATS[2]![1],
    RW = WELL_IN - 0.01;
  k.block(-1.2, -0.68, 0.28, sy, -RW, RW, VINYL);
  k.capsule(-0.685, sy - 0.05, 0, 0.05, 2 * RW - 0.1, VINYL, { rot: [rx, 0, 0] });
  k.box(-1.19, sy + 0.2, 0, 0.11, 0.42, 2 * RW, VINYL, { rot: [0, 0, 0.07] });
  k.capsule(-1.203, sy + 0.41, 0, 0.052, 2 * IN - 0.13, VINYL, { rot: [rx, 0, 0] });
  k.block(-1.26, -1.16, ARCH_TOP + 0.035, sy + 0.41, -IN + 0.005, IN - 0.005, VINYL);
  for (const z of [-0.33, -0.16, 0.16, 0.33]) {
    k.box(-0.93, sy + 0.001, z, 0.44, 0.004, 0.01, shade(VINYL, 0.65), { layer: 'decal' });
    k.box(-1.134, sy + 0.2, z, 0.004, 0.36, 0.01, shade(VINYL, 0.65), {
      layer: 'decal',
      rot: [0, 0, 0.07],
    });
  }
  k.box(-1.134, sy + 0.2, 0, 0.004, 0.4, 0.012, shade(VINYL, 0.5), {
    layer: 'decal',
    rot: [0, 0, 0.07],
  });
  k.block(
    DECK + 0.015,
    -1.24,
    BELT - 0.01,
    BELT + 0.004,
    -IN + 0.005,
    IN - 0.005,
    [0.15, 0.12, 0.1],
  );
  // plafoniera sul cielo e maniglie sopra le portiere dietro
  k.block(-0.42, -0.3, ROOF - 0.09, ROOF - 0.075, -0.06, 0.06, [0.9, 0.86, 0.7]);
  k.block(-0.43, -0.29, ROOF - 0.082, ROOF - 0.074, -0.07, 0.07, C.chrome);
  for (const s of [-1, 1])
    k.capsule(-0.7, ROOF - 0.12, s * (GH - 0.05), 0.011, 0.16, [0.12, 0.11, 0.11], {
      rot: [0, 0, rx],
    });
  // alette parasole
  for (const s of [-1, 1])
    k.box(0.18, ROOF - 0.094, s * 0.37, 0.18, 0.01, 0.36, LINER, { rot: [0, 0, 0.2] });

  // la ruggine, la portiera di un'altra macchina e il materasso sul tetto sono modelli a parte
  // (berlina-scassata, materasso): si tolgono senza toccare la carrozzeria, che così si rivernicia
  // santino sul cruscotto, deodorante appeso allo specchietto, cassette sul pianale
  k.box(DX + 0.05, BELT + 0.08, 0.3, 0.05, 0.08, 0.05, [0.85, 0.7, 0.25]);
  k.box(0.3, ROOF - 0.25, 0.02, 0.005, 0.1, 0.06, [0.2, 0.6, 0.25], { rot: [0, 0.4, 0] });
  k.box(0.35, 0.3, 0.3, 0.07, 0.02, 0.11, [0.9, 0.85, 0.7], { rot: [0, 0.5, 0] });
}

/** Il vano sotto il cofano della banda: fondo, radiatore, batteria, tubi. Il motore è un modello a parte. */
function engineBay(
  k: Kit,
  m: {
    COWL: number;
    HL: number;
    HW: number;
    SILL: number;
    FA: number;
    AR: number;
    WELL: number;
    DARK: RGB;
  },
) {
  const { COWL, HL, HW, FA, AR, WELL } = m;
  const GRIME: RGB = [0.14, 0.13, 0.12];
  // fondo del vano: stretto fra i vani delle ruote, largo davanti e dietro
  k.block(COWL + 0.01, HL - 0.06, 0.27, 0.3, -WELL + 0.01, WELL - 0.01, GRIME);
  for (const [x0, x1] of [
    [COWL + 0.01, FA - AR],
    [FA + AR, HL - 0.06],
  ] as const)
    k.block(x0, x1, 0.27, 0.3, -HW + 0.05, HW - 0.05, GRIME);
  // radiatore dietro la calandra, col tappo e i due tubi
  k.block(HL - 0.2, HL - 0.13, 0.34, 0.76, -0.5, 0.5, [0.12, 0.12, 0.12]);
  for (let i = 0; i < 9; i++)
    k.box(HL - 0.2, 0.37 + i * 0.045, 0, 0.004, 0.006, 0.96, [0.22, 0.22, 0.2], { layer: 'decal' });
  k.cyl(HL - 0.165, 0.79, 0.3, 0.03, 0.03, C.chrome);
  for (const y of [0.42, 0.68])
    k.capsule(HL - 0.27, y, -0.12, 0.022, 0.13, [0.08, 0.08, 0.08], { rot: [0, 0, Math.PI / 2] });
  // batteria nell'angolo dietro, coi morsetti; vaschetta del liquido dall'altra parte
  k.box(COWL + 0.09, 0.4, 0.5, 0.12, 0.2, 0.2, [0.1, 0.1, 0.11]);
  k.cyl(COWL + 0.09, 0.51, 0.45, 0.012, 0.02, [0.75, 0.15, 0.1]);
  k.cyl(COWL + 0.09, 0.51, 0.55, 0.012, 0.02, C.black);
  k.box(COWL + 0.08, 0.45, -0.52, 0.09, 0.16, 0.1, [0.85, 0.83, 0.75]);
  k.anchor('motore', ENGINE_BAY.x, ENGINE_BAY.y, 0);
}

/**
 * Il motore della banda, sotto il cofano (origine a terra sul fondo del vano, davanti = +x): ci sta fra i vani
 * delle ruote, largo al massimo 0,54 e alto fino a sotto il cofano (ENGINE_BAY). Tre motori da comprare.
 */
export function engine(k: Kit, variant: string) {
  const big = variant === 'grosso';
  const clean = variant !== 'serie';
  const BLOCK: RGB = big ? [0.22, 0.24, 0.27] : clean ? [0.3, 0.32, 0.33] : [0.2, 0.19, 0.17];
  const COVER: RGB = big ? C.chrome : clean ? [0.62, 0.12, 0.1] : [0.32, 0.3, 0.27];
  const OIL: RGB = [0.07, 0.06, 0.05];
  const hz = big ? 0.24 : 0.2;
  // basamento e coppa, testata col coperchio delle valvole
  k.block(-0.32, 0.26, 0, 0.26, -hz, hz, BLOCK);
  k.block(-0.28, 0.22, -0.02, 0.05, -hz + 0.04, hz - 0.04, OIL);
  k.block(-0.3, 0.24, 0.26, 0.34, -hz + 0.03, hz - 0.03, BLOCK);
  k.block(-0.28, 0.22, 0.34, 0.39, -hz + 0.05, hz - 0.05, COVER);
  for (let i = 0; i < 4; i++) k.cyl(-0.2 + i * 0.13, 0.4, hz - 0.08, 0.012, 0.02, C.black);
  // cinghia e pulegge davanti, alternatore di lato
  k.cyl(0.28, 0.12, 0, 0.07, 0.03, [0.15, 0.15, 0.15], { rot: [0, 0, Math.PI / 2] });
  k.cyl(0.28, 0.3, 0.12, 0.045, 0.03, [0.15, 0.15, 0.15], { rot: [0, 0, Math.PI / 2] });
  k.block(0.27, 0.29, 0.1, 0.3, -0.01, 0.13, [0.05, 0.05, 0.05]);
  k.cyl(0.18, 0.28, 0.2, 0.06, 0.12, clean ? [0.55, 0.55, 0.52] : [0.3, 0.29, 0.26], {
    rot: [0, 0, Math.PI / 2],
  });
  // collettore di scarico dall'altra parte
  for (let i = 0; i < 4; i++)
    k.capsule(-0.2 + i * 0.13, 0.2, -hz - 0.02, 0.02, 0.06, big ? C.chrome : [0.35, 0.22, 0.15], {
      rot: [Math.PI / 2, 0, 0],
    });
  if (big) {
    // due carburatori col filtro cromato tondo, e il cofano del rinforzo che ci sta sopra
    for (const x of [-0.13, 0.1]) {
      k.cyl(x, 0.43, 0, 0.05, 0.06, [0.5, 0.5, 0.48]);
      k.cyl(x, 0.47, 0, 0.11, 0.035, C.chrome);
    }
  } else {
    // un carburatore e il filtro tondo
    k.cyl(-0.03, 0.43, 0, 0.045, 0.06, [0.45, 0.45, 0.42]);
    k.cyl(
      -0.03,
      0.46,
      0,
      clean ? 0.13 : 0.12,
      0.04,
      clean ? [0.15, 0.15, 0.17] : [0.25, 0.24, 0.22],
    );
  }
  if (!clean) {
    // morchia e uno straccio dimenticato
    k.blob(-0.1, 0.27, hz - 0.01, 0.12, 0.05, 0.01, [0.06, 0.05, 0.04], { layer: 'decal' });
    k.box(0.05, 0.395, -0.06, 0.14, 0.01, 0.1, [0.55, 0.15, 0.12], { rot: [0, 0.4, 0] });
  }
}

/**
 * La berlina della banda com'è all'inizio, sopra la carrozzeria pulita: ruggine su passaruota, sottoporta e bordi,
 * ammaccature, la portiera dietro di un'altra macchina, il nastro sul fanale. Coi tag "cofano" e "baule" (stessi
 * perni della carrozzeria) quella sui bordi si apre insieme.
 */
export function rusty(k: Kit) {
  const { L, W, belt: BELT } = SEDAN;
  const HL = L / 2,
    HW = W / 2;
  const { SILL, AR, ARCH_TOP, COWL, DECK, BX } = BODY;
  const RUST: RGB = [0.45, 0.28, 0.18];
  const DEEP: RGB = [0.32, 0.18, 0.11];
  const DENT: RGB = [0.62, 0.58, 0.49];
  const decal = { layer: 'decal' as const };
  // portiera dietro sinistra di un'altra macchina (sopra l'arco dietro e poi fino in basso)
  const ODD: RGB = [0.5, 0.12, 0.12];
  k.block(-0.9, BX - 0.03, ARCH_TOP - 0.02, BELT - 0.035, -HW - 0.007, -HW + 0.002, ODD);
  k.block(
    AXLE.rear + AR + 0.02,
    BX - 0.03,
    SILL + 0.03,
    ARCH_TOP - 0.02,
    -HW - 0.007,
    -HW + 0.002,
    ODD,
  );
  for (const s of [-1, 1]) {
    const z = s * (HW + 0.005);
    // attorno ai passaruota, a macchie lungo l'arco
    for (const a of [AXLE.front, AXLE.rear])
      for (const t of [0.25, 0.75, 1.2, 1.9, 2.6, 2.95]) {
        if (s < 0 && a === AXLE.rear && t > 1.5) continue; // lì c'è la portiera rossa
        const r = AR + 0.03;
        k.blob(
          a + Math.cos(t) * r,
          WHEEL_R + Math.sin(t) * r,
          z,
          0.05,
          0.045,
          0.008,
          t % 1 > 0.5 ? DEEP : RUST,
          decal,
        );
      }
    // sottoporta mangiato fra le ruote
    for (let i = 0; i < 5; i++)
      k.blob(
        0.6 - i * 0.28,
        SILL + 0.07,
        z,
        0.08 + (i % 2) * 0.04,
        0.035,
        0.008,
        i % 2 ? DEEP : RUST,
        decal,
      );
    // ammaccature sulle portiere davanti
    if (s > 0) {
      k.blob(0.1, 0.56, z, 0.16, 0.08, 0.008, DENT, decal);
      k.blob(-0.65, 0.66, z, 0.1, 0.06, 0.008, DENT, decal);
    } else k.blob(0.3, 0.5, z, 0.12, 0.07, 0.008, DENT, decal);
  }
  // le macchie che c'erano già: coda, cofano, fianchi
  k.blob(-1.82, 0.5, HW + 0.004, 0.14, 0.1, 0.01, RUST, decal);
  k.blob(AXLE.front + 0.51, 0.56, -HW - 0.004, 0.07, 0.08, 0.01, RUST, decal);
  k.blob(AXLE.rear - 0.55, 0.8, -HW - 0.004, 0.1, 0.05, 0.01, RUST, decal);
  // bordi del cofano (si apre col cofano)
  const hood = { ...decal, tag: 'cofano' };
  k.anchor('cofano', COWL + 0.02, BELT - 0.01, 0);
  k.blob(1.6, BELT + 0.001, 0.3, 0.2, 0.006, 0.15, RUST, hood);
  for (const z of [-0.7, 0.7]) k.blob(1.7, BELT + 0.001, z, 0.18, 0.006, 0.06, DEEP, hood);
  k.blob(HL - 0.06, BELT + 0.001, -0.35, 0.05, 0.006, 0.12, RUST, hood);
  // bordi del baule (si apre col coperchio)
  const TY = BELT - 0.02;
  const lid = { ...decal, tag: 'baule' };
  k.anchor('baule', DECK, TY, 0);
  for (const z of [-0.65, 0.55]) k.blob(-HL + 0.15, TY + 0.036, z, 0.12, 0.006, 0.08, RUST, lid);
  k.blob(DECK - 0.1, TY + 0.036, 0.2, 0.08, 0.006, 0.2, DEEP, lid);
  // il faro davanti sinistro esterno: vetro crepato
  k.box(HL + 0.046, 0.7, -0.64, 0.004, 0.09, 0.006, [0.15, 0.15, 0.15], {
    rot: [0.6, 0, 0],
    layer: 'decal',
  });
  k.box(HL + 0.046, 0.68, -0.62, 0.004, 0.05, 0.005, [0.15, 0.15, 0.15], {
    rot: [-0.4, 0, 0],
    layer: 'decal',
  });
  // nastro americano sul fanale dietro sinistro
  k.box(-HL - 0.012, 0.69, -0.62, 0.006, 0.05, 0.22, [0.6, 0.6, 0.58], {
    rot: [0.3, 0, 0],
    layer: 'decal',
  });
  void W;
}

/** Il materasso legato sul tetto con due cinghie che si agganciano alla gocciolatoia. Si toglie in officina. */
export function mattress(k: Kit) {
  const ROOF = SEDAN.roof;
  const rx = Math.PI / 2;
  const TICK: RGB = [0.85, 0.82, 0.72];
  k.block(-0.92, 0.15, ROOF, ROOF + 0.17, -0.64, 0.64, TICK);
  for (const s of [-1, 1])
    k.capsule(-0.385, ROOF + 0.085, s * 0.64, 0.085, 0.9, TICK, { rot: [0, 0, rx] });
  for (let i = 0; i < 5; i++)
    k.block(
      -0.88 + i * 0.22,
      -0.81 + i * 0.22,
      ROOF + 0.002,
      ROOF + 0.172,
      -0.65,
      0.65,
      [0.45, 0.55, 0.75],
      {
        layer: 'decal',
      },
    );
  for (const x of [-0.65, -0.05]) {
    // la cinghia gira attorno al materasso e si aggancia alla gocciolatoia: non passa dentro il tetto
    const STRAP: RGB = [0.75, 0.68, 0.45];
    k.block(x - 0.015, x + 0.015, ROOF + 0.17, ROOF + 0.184, -0.742, 0.742, STRAP);
    for (const s of [-1, 1]) {
      k.block(x - 0.015, x + 0.015, ROOF - 0.05, ROOF + 0.184, s * 0.728, s * 0.742, STRAP);
      k.block(x - 0.015, x + 0.015, ROOF - 0.062, ROOF - 0.048, s * 0.69, s * 0.742, C.chrome);
    }
  }
}
