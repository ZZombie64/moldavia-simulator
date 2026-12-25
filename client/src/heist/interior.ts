import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import {
  BANK,
  BANK_H,
  BANK_HX,
  BANK_HZ,
  BANK_Y,
  BEAM_Y,
  bankPlan,
  GRILLE,
  PANES,
  paneX,
  beamOn,
  camSwing,
  lampsOf,
  mulberry32,
  type BankDoorway,
  type CoverKind,
  pileLoads,
  type DoorId,
  type DrillDoor,
  type HeistState,
  type RoomId,
  type Spot,
  roomOf,
  vaultLeaf,
} from '@game/shared';
import { assetMesh, stampAsset, type AssetOpts } from '../assets';
import { clayDecal, clayMaterial, type RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import { StaticBatch } from '../world/batch';
import { addLight, solid, type BuildContext } from '../world/context';
import type { Physics } from '../world/physics';

// L'interno della banca di Navi, sotto la mappa (docs/colpo-banca.md). La pianta viene da shared/src/heist.ts: qui la si
// costruisce (muri, pavimenti, arredo, luci) e si tengono i pezzi che cambiano: porte, telecamere, oro, teca, trapano.
// Si fa quando serve (nel colpo, o di giorno avvicinandosi) e si butta via con la sessione.

const N = Math.PI / 2,
  S = -Math.PI / 2,
  E = 0,
  PI = Math.PI;
const FLOOR: Record<RoomId, RGB> = {
  atrio: [0.74, 0.7, 0.62],
  sportelli: [0.45, 0.36, 0.28],
  uffici: [0.33, 0.38, 0.35],
  direzione: [0.42, 0.16, 0.15],
  guardie: [0.42, 0.43, 0.42],
  archivio: [0.46, 0.42, 0.36],
  corridoio: [0.5, 0.5, 0.48],
  galleria: [0.47, 0.48, 0.46],
  cassette: [0.7, 0.66, 0.56],
  sicurezza: [0.36, 0.38, 0.42],
  tecnico: [0.4, 0.4, 0.38],
  bagni: [0.62, 0.68, 0.68],
  disimpegno: [0.48, 0.49, 0.47],
  zona: [0.38, 0.4, 0.43],
  conta: [0.3, 0.36, 0.33],
  anticamera: [0.4, 0.41, 0.44],
  caveau: [0.3, 0.31, 0.34],
  retro: [0.44, 0.43, 0.41],
};
const DADO: Partial<Record<RoomId, RGB>> = {
  atrio: [0.42, 0.24, 0.13],
  sportelli: [0.42, 0.24, 0.13],
  direzione: [0.36, 0.2, 0.12],
  uffici: [0.3, 0.42, 0.36],
  corridoio: [0.3, 0.42, 0.36],
  galleria: [0.36, 0.4, 0.3],
  guardie: [0.3, 0.38, 0.46],
  archivio: [0.42, 0.38, 0.3],
  retro: [0.36, 0.4, 0.36],
  cassette: [0.16, 0.27, 0.21],
  sicurezza: [0.3, 0.36, 0.44],
  tecnico: [0.42, 0.4, 0.28],
  bagni: [0.34, 0.52, 0.54],
  disimpegno: [0.3, 0.42, 0.36],
  zona: [0.44, 0.3, 0.27],
  conta: [0.26, 0.4, 0.32],
  anticamera: [0.33, 0.36, 0.41],
  caveau: [0.42, 0.44, 0.47],
};
/** le stanze coi pannelli di legno e la cornice in alto */
const ELEGANT: RoomId[] = ['atrio', 'sportelli', 'direzione', 'cassette'];
const TILE: RGB = [0.58, 0.54, 0.47];
const WALLC: RGB = [0.76, 0.73, 0.64];
const CEIL: RGB = [0.7, 0.68, 0.62];
const WARM: RGB = [1, 0.84, 0.6];
const COLD: RGB = [0.82, 0.92, 1];
const ALARM: RGB = [1, 0.12, 0.06];

export type BankInterior = ReturnType<typeof buildInterior>;

export function buildInterior(scene: THREE.Scene, phys: Physics, seed: number) {
  const plan = bankPlan(seed);
  const root = new THREE.Group();
  scene.add(root);
  const made: RAPIER.Collider[] = [];
  const track: Physics = {
    ...phys,
    box: (...a) => {
      const c = phys.box(...a);
      made.push(c);
      return c;
    },
    pane: (...a) => {
      const c = phys.pane(...a);
      made.push(c);
      return c;
    },
    // la banca si smonta a fine colpo: si tengono tutti
    still: (...a) => void track.box(...a),
  };
  const lights: PointLight[] = [];
  const ctx: BuildContext = {
    clay: new StaticBatch(),
    glow: new StaticBatch(),
    decal: new StaticBatch(),
    phys: track,
    lights,
    heightAt: () => BANK_Y,
  };
  const X = (x: number) => BANK.x + x,
    Z = (z: number) => BANK.z + z,
    Y = (y: number) => BANK_Y + y;
  const block = (
    r: { x0: number; x1: number; z0: number; z1: number },
    y0: number,
    y1: number,
    c: RGB,
  ) =>
    solid(
      ctx,
      X((r.x0 + r.x1) / 2),
      Y((y0 + y1) / 2),
      Z((r.z0 + r.z1) / 2),
      r.x1 - r.x0,
      y1 - y0,
      r.z1 - r.z0,
      c,
    );
  let n = 4100;
  const put = (id: string, x: number, y: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(ctx, id, X(x), Y(y), Z(z), yaw, { rnd: mulberry32(n++), ...o });

  // ---- pavimento, soffitto, muri ----
  const all = { x0: -BANK_HX - 0.4, x1: BANK_HX + 0.4, z0: -BANK_HZ - 0.4, z1: BANK_HZ + 0.4 };
  block(all, -0.4, 0, [0.4, 0.4, 0.38]);
  block(all, BANK_H, BANK_H + 0.3, CEIL);
  for (const w of plan.walls) block(w, 0, BANK_H, WALLC);
  for (const l of plan.lintels) block(l, l.y, BANK_H, WALLC);
  for (const r of plan.rooms) {
    const w = r.x1 - r.x0,
      d = r.z1 - r.z0,
      cx = (r.x0 + r.x1) / 2,
      cz = (r.z0 + r.z1) / 2;
    {
      // a pezzi da tre metri: un piano solo, su una stanza lunga, affonda a metà nel pavimento
      const nx = Math.ceil(w / 3),
        nz = Math.ceil(d / 3);
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++)
          ctx.decal.box(
            X(r.x0 + ((i + 0.5) * w) / nx),
            Y(0.012),
            Z(r.z0 + ((j + 0.5) * d) / nz),
            w / nx,
            0.012,
            d / nz,
            FLOOR[r.id],
          );
    }
    // l'atrio: marmo a scacchi, col bordo
    if (r.id === 'atrio')
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 4; j++)
          if ((i + j) % 2)
            ctx.decal.box(
              X(r.x0 + 1 + i * 2),
              Y(0.024),
              Z(r.z0 + 1.1 + j * 2.1),
              1.94,
              0.008,
              2.04,
              TILE,
            );
    if (r.id === 'direzione')
      ctx.decal.box(X(cx), Y(0.024), Z(cz), w - 1.4, 0.008, d - 2, [0.55, 0.22, 0.18]);
    // la camera delle cassette: marmo chiaro e verde a scacchi piccoli, col bordo scuro
    if (r.id === 'cassette') {
      const [nx, nz] = [Math.floor((w - 0.3) / 0.75), Math.floor((d - 0.3) / 0.75)];
      const [sx, sz] = [(w - 0.3) / nx, (d - 0.3) / nz];
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++)
          if ((i + j) % 2)
            ctx.decal.box(
              X(r.x0 + 0.15 + (i + 0.5) * sx),
              Y(0.03),
              Z(r.z0 + 0.15 + (j + 0.5) * sz),
              sx,
              0.008,
              sz,
              [0.2, 0.3, 0.25],
            );
      // una luce calda sopra ogni tavolo, e una nell'ingresso
      const bars = plan.decor.find((q) => q[0] === 'cancellata-cassette')![3];
      for (const c of plan.covers)
        if (c.kind === 'consulta') addLight(ctx, X(c.x), Y(2.4), Z(c.z), WARM, 1.25, 8.5);
      const lz = (bars + r.z1) / 2;
      put('plafoniera', cx, BANK_H - 0.02, lz, N);
      addLight(ctx, X(cx), Y(BANK_H - 0.6), Z(lz), WARM, 0.9, 7);
      continue;
    }
    // le luci: una ogni sei metri circa
    const cold = !['atrio', 'direzione', 'sportelli'].includes(r.id);
    for (const l of lampsOf(r)) {
      put(cold ? 'neon' : 'plafoniera', l.x, BANK_H - 0.02, l.z, w > d ? N : E);
      addLight(ctx, X(l.x), Y(BANK_H - 0.6), Z(l.z), cold ? COLD : WARM, cold ? 0.85 : 1.15, 8.5);
    }
  }
  // la passatoia rossa dalla porta agli sportelli, e le strisce davanti al caveau
  ctx.decal.box(X(0), Y(0.034), Z(16.2), 2.1, 0.008, 7, [0.72, 0.52, 0.2]);
  ctx.decal.box(X(0), Y(0.044), Z(16.2), 1.86, 0.008, 6.76, [0.45, 0.08, 0.09]);
  const vault = plan.doors.find((d) => d.id === 'caveau')!;
  const out = Math.sign(plan.trapani.caveau.x - vault.x);
  for (let i = 0; i < 12; i++)
    ctx.decal.box(
      X(vault.x + out * 2),
      Y(0.026),
      Z(vault.z - 1.65 + i * 0.3),
      0.22,
      0.008,
      0.3,
      i % 2 ? [0.08, 0.08, 0.08] : [0.82, 0.62, 0.1],
    );
  // lungo i muri di una stanza: una fascia alta h da y0, che sporge di t; di legno nelle stanze eleganti, dipinta altrove
  const strip = (r: { a: number; b: number; at: number; s: number; alongX: boolean }) => {
    return (y0: number, h: number, t: number, c: RGB, batch = ctx.clay) => {
      const m = (r.a + r.b) / 2,
        side = r.at + r.s * (0.15 + t / 2);
      if (r.alongX) batch.box(X(m), Y(y0 + h / 2), Z(side), r.b - r.a, h, t, c);
      else batch.box(X(side), Y(y0 + h / 2), Z(m), t, h, r.b - r.a, c);
    };
  };
  const trim = (id: RoomId, r: Parameters<typeof strip>[0], c: RGB) => {
    const put = strip(r);
    const k = (f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
    put(0, 0.13, 0.03, k(0.55));
    if (!ELEGANT.includes(id)) return put(1, 0.035, 0.016, k(0.6));
    put(0.98, 0.07, 0.045, k(1.25));
    put(BANK_H - 0.16, 0.16, 0.1, [0.82, 0.78, 0.68]);
    put(BANK_H - 0.24, 0.07, 0.05, [0.72, 0.56, 0.28]);
    // i riquadri
    const n = Math.floor((r.b - r.a) / 0.9);
    for (let i = 0; i < n; i++) {
      const w = (r.b - r.a) / n;
      strip({ ...r, a: r.a + i * w + 0.1, b: r.a + (i + 1) * w - 0.1 })(0.22, 0.66, 0.022, k(1.3));
    }
  };
  // la boiserie e la vernice: una fascia bassa lungo i muri
  for (const r of plan.rooms) {
    const c = DADO[r.id];
    if (!c) continue;
    for (const w of plan.walls) {
      const alongX = w.x1 - w.x0 > w.z1 - w.z0;
      if (alongX) {
        const a = Math.max(w.x0, r.x0 + 0.15),
          b = Math.min(w.x1, r.x1 - 0.15);
        if (b - a < 0.1) continue;
        for (const [at, s] of [
          [r.z0, 1],
          [r.z1, -1],
        ] as const)
          if (Math.abs((w.z0 + w.z1) / 2 - at) < 0.01) {
            ctx.decal.box(X((a + b) / 2), Y(0.5), Z(at + s * 0.156), b - a, 1, 0.012, c);
            trim(r.id, { a, b, at, s, alongX }, c);
          }
      } else {
        const a = Math.max(w.z0, r.z0 + 0.15),
          b = Math.min(w.z1, r.z1 - 0.15);
        if (b - a < 0.1) continue;
        for (const [at, s] of [
          [r.x0, 1],
          [r.x1, -1],
        ] as const)
          if (Math.abs((w.x0 + w.x1) / 2 - at) < 0.01) {
            ctx.decal.box(X(at + s * 0.156), Y(0.5), Z((a + b) / 2), 0.012, 1, b - a, c);
            trim(r.id, { a, b, at, s, alongX }, c);
          }
      }
    }
  }

  // ---- arredo: quello che ripara (covers) e il resto ----
  const MODEL: Record<string, string> = {
    scrivania: 'scrivania-ufficio',
    schedario: 'schedario',
    monitor: 'monitor-guardie',
    colonna: 'colonna-banca',
    moduli: 'banco-moduli',
    conta: 'banco-conta',
  };
  /** in mezzo alle stanze: più pezzi attorno al centro (dx, dz, verso) */
  const GROUP: Partial<Record<CoverKind, [id: string, dx: number, dz: number, yaw: number][]>> = {
    panche: [
      ['panca-banca', 0.37, 0, E],
      ['panca-banca', -0.37, 0, PI],
    ],
    scaffali: [
      ['scaffale-archivio', 0, 0, E],
      ['scaffale-archivio', 0, 0, PI],
    ],
    banchi: [
      ['tavolo-cassette', 0, 0, E],
      ['tavolo-cassette', 0, 0, PI],
    ],
    tavolo: [
      ['tavolo-cucina', 0, 0, E],
      ['sedia', 0.58, 0.1, PI],
      ['sedia', -0.58, -0.08, E],
    ],
    tavolino: [['tavolino', 0, 0, E]],
    consulta: [['tavolo-consulta', 0, 0, E]],
  };
  let wall = 0;
  for (const c of plan.covers) {
    // il cassone si apre: sta fra le cose che cambiano
    if (c.kind === 'cassone') continue;
    const [cos, sin] = [Math.cos(c.yaw), Math.sin(c.yaw)];
    for (const [id, dx, dz, yaw] of GROUP[c.kind] ?? [])
      put(id, c.x + cos * dx + sin * dz, 0, c.z - sin * dx + cos * dz, c.yaw + yaw);
    if (GROUP[c.kind]) continue;
    // questi hanno l'origine sul davanti: si spostano perché il corpo stia al centro
    if (c.kind === 'cassette') {
      // quelle da forzare hanno le due nicchie dove sta `cassetta-banca`
      const holes = plan.cassette.some((s) => Math.hypot(s.x - c.x, s.z - c.z) < 0.7);
      const variant = holes ? 'forzare' : 'abc'[wall++ % 3];
      put('cassette-sicurezza', c.x + cos * 0.24, 0, c.z - sin * 0.24, c.yaw, { variant });
      continue;
    }
    const back = { schedario: 0.3, scrivania: 0.4 }[c.kind as string] ?? 0;
    put(MODEL[c.kind]!, c.x + Math.cos(c.yaw) * back, 0, c.z - Math.sin(c.yaw) * back, c.yaw);
    if (c.kind === 'scrivania') {
      const dx = Math.cos(c.yaw),
        dz = -Math.sin(c.yaw);
      put('sedia-ufficio', c.x + dx * 0.75, 0, c.z + dz * 0.75, c.yaw + Math.PI);
    }
  }
  const desk = plan.doors.find((d) => d.id === 'bancone')!;
  for (let i = 0; i < 7; i++)
    put('sportello-banca', desk.x - 6 + i * 2, 0, desk.z, S, { skip: ['vetro'] });
  // il vetro degli sportelli: ci si vede e ci si spara attraverso, da tutte e due le parti
  const paneMat = clayMaterial({
    vertexColors: true,
    amp: 0,
    freq: 1,
    opacity: 0.13,
    unlit: true,
  });
  const panes = Array.from({ length: PANES }, (_, i) => {
    const pane = new StaticBatch();
    const x = X(paneX(plan, i));
    pane.box(x, Y(1.745), Z(desk.z), 1.88, 0.99, 0.014, [0.62, 0.8, 0.8]);
    // due riflessi di traverso: si capisce che il vetro c'è
    for (const [dx, w] of [
      [-0.35, 0.16],
      [-0.1, 0.05],
    ] as const)
      pane.box(x + dx, Y(1.745), Z(desk.z), w, 0.98, 0.018, [1, 1, 1], [0, 0, -0.32]);
    const whole = new THREE.Group();
    const hole = assetMesh('vetro-sportello', { variant: 'oblo' }).group;
    hole.position.set(x, BANK_Y, Z(desk.z));
    hole.rotation.y = S;
    whole.add(pane.build(paneMat), hole);
    // i pezzi rimasti nella cornice e i cocci: tre rotture diverse, girate una sì e una no
    const broken = assetMesh('vetro-sportello', { variant: `rotto${'abc'[i % 3]}` }).group;
    broken.position.set(x, BANK_Y, Z(desk.z));
    broken.rotation.y = i % 2 ? S : -S;
    broken.visible = false;
    root.add(whole, broken);
    return { whole, broken };
  });
  track.pane(X(desk.x), Y(1.72), Z(desk.z), 7, 0.62, 0.04);
  // sopra il vetro: il muro fino al soffitto, coi numeri, l'orologio e i cambi
  block(
    { x0: desk.x - 7, x1: desk.x + 7, z0: desk.z - 0.15, z1: desk.z + 0.15 },
    2.34,
    BANK_H,
    WALLC,
  );
  ctx.clay.box(X(desk.x), Y(2.72), Z(desk.z + 0.17), 14, 0.06, 0.05, [0.72, 0.56, 0.28]);
  put('insegne-sportelli', desk.x, 2.37, desk.z + 0.155, S);
  put('tabellone-cambi', desk.x + 3, 2.78, desk.z + 0.155, S, { scale: 0.88 });
  put('orologio-banca', desk.x - 1, 3.35, desk.z + 0.155, S);
  for (const [id, x, y, z, yaw, scale] of plan.decor) {
    put(id, x, y, z, yaw, { scale });
    // fra le sbarre non si passa, ma ci si vede e ci si spara
    if (id === 'cancellata-cassette')
      for (const s of [-1, 1])
        track.pane(
          X(x + (s * (GRILLE.gap + GRILLE.half)) / 2),
          Y(1.4),
          Z(z - 0.03),
          (GRILLE.half - GRILLE.gap) / 2,
          1.4,
          0.09,
        );
  }
  put('telefono-scrivania', plan.telefono.x, plan.telefono.y, plan.telefono.z, plan.telefono.yaw);
  // le colonnine dei raggi, da muro a muro
  for (const b of plan.raggi) {
    put('emettitore-raggi', b.x0, 0, b.z, E);
    put('emettitore-raggi', b.x1, 0, b.z, PI);
  }
  // il lampadario grande fa la sua luce
  addLight(ctx, X(0), Y(2.9), Z(15.75), WARM, 0.9, 9);
  for (const z of [14.6, 16.4])
    for (const s of [-1.2, 1.2]) put('paletto-cordone', desk.x + s, 0, z, E);
  put('munizioni9', plan.munizioni.x, plan.munizioni.y, plan.munizioni.z, plan.munizioni.yaw);
  put('tastierino', plan.tastierino.x, plan.tastierino.y, plan.tastierino.z, plan.tastierino.yaw);

  const IN = { amp: 0.006, freq: 3 };
  const glow = ctx.glow.build(clayMaterial({ vertexColors: true, unlit: true, ...IN }));
  root.add(
    ctx.clay.build(clayMaterial({ vertexColors: true, ...IN })),
    glow,
    ctx.decal.build(clayDecal({ vertexColors: true, ...IN })),
  );

  // ---- quello che cambia ----
  const thing = (id: string, s: Spot, o: AssetOpts = {}) => {
    const m = assetMesh(id, o);
    m.group.position.set(X(s.x), Y(s.y), Z(s.z));
    m.group.rotation.y = s.yaw;
    root.add(m.group);
    return m;
  };
  // (cancelli e uscite di sicurezza possono essere più di uno)
  const doors: {
    id: DoorId;
    d: BankDoorway;
    mesh: ReturnType<typeof assetMesh>;
    block: RAPIER.Collider;
    t: number;
    /** le porte di strada, spalancate dall'ondata: fermano chi cammina ma non i colpi */
    pane?: RAPIER.Collider;
    /** da che parte gira l'anta per aprirsi verso l'interno; per quanto resta aperta (s); a calci */
    swing: number;
    held: number;
    kicked: boolean;
  }[] = [];
  /** l'anta tonda del caveau, spalancata: ferma passi e colpi (il server ferma gli sguardi con lo stesso rettangolo) */
  const leafAt = vaultLeaf(plan.doors.find((d) => d.id === 'caveau')!);
  const vaultBox = track.box(
    X((leafAt.x0 + leafAt.x1) / 2),
    Y(1.12),
    Z((leafAt.z0 + leafAt.z1) / 2),
    (leafAt.x1 - leafAt.x0) / 2,
    1.12,
    (leafAt.z1 - leafAt.z0) / 2,
  );
  vaultBox.setEnabled(false);
  /** fuori dalle due porte è notte: una scatola buia, che si vede solo da dentro */
  const night = new THREE.MeshBasicMaterial({ color: 0x04060a, side: THREE.BackSide });
  const NIGHT_DEEP = 3;
  for (const d of plan.doors) {
    if (d.id === 'passaggio' || d.id === 'bancone') continue;
    const mesh = thing(
      d.id === 'caveau'
        ? 'porta-caveau'
        : d.id === 'blindata'
          ? 'porta-corazzata'
          : d.id === 'cancello'
            ? 'cancello-sbarre'
            : 'porta-blindata',
      { x: d.x, y: 0, z: d.z, yaw: d.yaw },
    );
    // volante e perni vanno con l'anta
    if (d.id === 'caveau')
      for (const t of ['volante', 'perni']) {
        root.updateMatrixWorld(true);
        mesh.tags.anta!.attach(mesh.tags[t]!);
      }
    const deep = d.id === 'caveau' ? 0.3 : d.id === 'blindata' ? 0.13 : 0.08;
    const half = d.w / 2;
    const block = track.box(
      X(d.x),
      Y(d.h / 2),
      Z(d.z),
      d.axis === 'x' ? half : deep,
      d.h / 2,
      d.axis === 'x' ? deep : half,
    );
    const gate = d.id === 'strada' || d.id === 'retro';
    const r = roomOf(plan, d.a);
    // verso l'interno, lungo l'asse che attraversa la porta
    const [ix, iz] =
      d.axis === 'x'
        ? [0, Math.sign((r.z0 + r.z1) / 2 - d.z)]
        : [Math.sign((r.x0 + r.x1) / 2 - d.x), 0];
    const swing = gate && ix * Math.cos(d.yaw) - iz * Math.sin(d.yaw) < 0 ? -1 : 1;
    let pane: RAPIER.Collider | undefined;
    if (gate) {
      pane = track.pane(
        X(d.x),
        Y(d.h / 2),
        Z(d.z),
        d.axis === 'x' ? half : deep,
        d.h / 2,
        d.axis === 'x' ? deep : half,
      );
      pane.setEnabled(false);
      const out = new THREE.Mesh(
        new THREE.BoxGeometry(d.axis === 'x' ? 3 : NIGHT_DEEP, 3, d.axis === 'x' ? NIGHT_DEEP : 3),
        night,
      );
      const far = 0.12 + NIGHT_DEEP / 2;
      out.position.set(X(d.x - ix * far), Y(1.49), Z(d.z - iz * far));
      root.add(out);
    }
    doors.push({ id: d.id, d, mesh, block, t: 0, pane, swing, held: 0, kicked: false });
    // la cornice tonda del caveau: si passa solo in mezzo
    if (d.id === 'caveau')
      for (const s of [-1, 1])
        track.box(
          X(d.x + (d.axis === 'x' ? s * 1.15 : 0)),
          Y(1.5),
          Z(d.z + (d.axis === 'z' ? s * 1.15 : 0)),
          d.axis === 'x' ? 0.38 : 0.25,
          1.5,
          d.axis === 'x' ? 0.25 : 0.38,
        );
  }
  // da dove entra la milizia: la grata si vede da subito, del muro prima solo le crepe
  const holes = plan.breaches.map((b, i) => {
    const vent = b.kind === 'grata';
    const [dx, dz] = vent ? [0, 0] : [Math.cos(b.yaw) * 0.15, -Math.sin(b.yaw) * 0.15];
    const s = { x: b.x + dx, y: vent ? BANK_H : 0, z: b.z + dz, yaw: b.yaw };
    const id = vent ? 'grata-soffitto' : 'varco-muro';
    const shut = thing(id, s, { variant: vent ? 'grata' : 'crepe' }).group;
    const open = thing(id, s, {
      variant: vent ? 'telaio' : 'aperto',
      rnd: mulberry32(i + 1),
    }).group;
    shut.visible = vent;
    open.visible = vent;
    return { b, vent, shut, open, home: shut.position.clone(), warn: 0, gone: false };
  });
  const cams = plan.telecamere.map((s) => {
    const whole = thing('telecamera-banca', s);
    const broken = thing('telecamera-banca', s, { variant: 'rotta' });
    broken.group.visible = false;
    return { s, whole, broken };
  });
  const panel = thing('quadro-allarme', plan.quadro);
  const sirens = plan.sirene.map((s) => ({ s, mesh: thing('sirena-allarme', s) }));
  const alarmLights = plan.sirene.map((s): PointLight => ({
    pos: new THREE.Vector3(X(s.x + Math.cos(s.yaw) * 0.6), Y(3.1), Z(s.z - Math.sin(s.yaw) * 0.6)),
    col: new THREE.Vector3(),
    range: 11,
  }));
  /** le luci della stanza, col loro colore: quando va via la corrente si abbassano */
  const full = lights.map((l) => l.col.clone());
  const notes = plan.note.map((s) => thing('biglietto-codice', s));
  const card = thing('tessera-banca', plan.tessera);
  const levers = plan.leve.map((s) => thing('leva-raggi', s));
  const chests = plan.cassoni.map((s) => ({ m: thing('cassone-banca', s), t: 0 }));
  const boxes = plan.cassette.map((s) =>
    ['', 'aperta'].map((variant) => thing('cassetta-banca', s, { variant })),
  );
  const red = new THREE.MeshBasicMaterial({
    color: 0xff2a18,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beams = plan.raggi.map((b) => {
    const g = new THREE.Group();
    const line = new THREE.CylinderGeometry(0.012, 0.012, b.x1 - b.x0 - 0.2, 5);
    for (const y of BEAM_Y) {
      const m = new THREE.Mesh(line, red);
      m.rotation.z = Math.PI / 2;
      m.position.set(X((b.x0 + b.x1) / 2), Y(y), Z(b.z));
      g.add(m);
    }
    root.add(g);
    return g;
  });
  const keys = thing('mazzo-chiavi', plan.chiavi);
  const kits = plan.medicazioni.map((s) => thing('medicazione', s));
  const piles = plan.piles.map((s) => {
    const v = ['vuota', 'poca', 'meta', 'piena'].map((variant) =>
      thing('pila-lingotti', s, { variant }),
    );
    track.box(X(s.x), Y(0.3), Z(s.z), 0.45, 0.3, 0.55);
    return v;
  });
  const caseWhole = thing('teca-samovar', plan.teca, { variant: 'intera' });
  const caseBroken = thing('teca-samovar', plan.teca, { variant: 'rotta' });
  // rotto il vetro resta il piedistallo: il samovar ci passa sopra
  track.box(X(plan.teca.x), Y(0.48), Z(plan.teca.z), 0.42, 0.48, 0.42);
  const glassBox = track.box(X(plan.teca.x), Y(1.4), Z(plan.teca.z), 0.42, 0.42, 0.42);
  // il trapano sta contro la porta: la punta la tocca
  const drill = thing('trapano-caveau', plan.trapani.blindata);
  const drillAt = (id: DrillDoor) => {
    const d = plan.doors.find((x) => x.id === id)!,
      s = plan.trapani[id];
    const far = Math.hypot(s.x - d.x, s.z - d.z) || 1;
    const k = (id === 'caveau' ? 0.98 : 0.56) / far;
    drill.group.position.set(X(d.x + (s.x - d.x) * k), Y(0), Z(d.z + (s.z - d.z) * k));
    drill.group.rotation.y = s.yaw;
  };

  let shown: HeistState | null = null;
  let dim = 1;
  /** il cassone col coperchio alzato */
  let chest = -1;
  return {
    /** la porta di strada o del retro si spalanca e resta aperta per tanto (s); kick: di colpo */
    openGate(id: DoorId, secs: number, kick = false) {
      const g = doors.find((q) => q.id === id);
      if (!g) return;
      g.held = Math.max(g.held, secs);
      if (kick) g.kicked = true;
    },
    lift(i: number) {
      chest = i;
    },
    plan,
    seed,
    /** la punta del trapano montato, e da che parte sputa i trucioli (via dalla porta); null: non c'è */
    drillTip(): { at: THREE.Vector3; out: THREE.Vector3 } | null {
      const bit = drill.tags.punta;
      if (!bit || !drill.group.visible) return null;
      // la punta è lunga 40 cm verso -x; il perno sta alla base
      drill.group.updateWorldMatrix(true, true);
      const at = bit.localToWorld(new THREE.Vector3(-0.4, 0, 0));
      const out = new THREE.Vector3(1, 0, 0).transformDirection(drill.group.matrixWorld);
      return { at, out: out.setY(0.35) };
    },
    root,
    get lights() {
      return shown?.loud ? [...lights, ...alarmLights] : lights;
    },
    doors,
    cams,
    holes,
    apply(h: HeistState) {
      const first = !shown;
      shown = h;
      for (const d of doors) {
        const { id } = d;
        const open = (h.open.includes(id) || (id === 'fuoco' && !!h.loud)) && !h.shut.includes(id);
        // le porte di strada non si attraversano: si preme E e si esce (lo stacco); le regola update
        if (!d.pane) d.block.setEnabled(!open);
        if (first && open && id !== 'strada' && id !== 'retro') d.t = 1;
      }
      cams.forEach((c, i) => {
        const broken = h.camsBroken.includes(i);
        c.whole.group.visible = !broken;
        c.broken.group.visible = broken;
      });
      panes.forEach((p, i) => {
        p.broken.visible = h.panes.includes(i);
        p.whole.visible = !p.broken.visible;
      });
      notes.forEach((n, i) => (n.group.visible = !h.code && !h.notes.includes(i)));
      card.group.visible = !h.card;
      boxes.forEach(([shut, forced], i) => {
        shut!.group.visible = !h.boxes.includes(i);
        forced!.group.visible = h.boxes.includes(i);
      });
      keys.group.visible = !h.keys;
      kits.forEach((k, i) => (k.group.visible = h.medkits.includes(i)));
      piles.forEach((v, i) =>
        v.forEach(
          (m, k) =>
            (m.group.visible = k === Math.ceil((3 * (h.piles[i] ?? 0)) / pileLoads(h.crew))),
        ),
      );
      caseWhole.group.visible = !h.glass;
      caseBroken.group.visible = h.glass;
      glassBox.setEnabled(!h.glass);
      const on = h.drill?.door ?? h.tool;
      drill.group.visible = on === 'blindata' || on === 'caveau';
      if (on === 'blindata' || on === 'caveau') drillAt(on);
      for (let i = 0; i < 4; i++) {
        const w = panel.tags[`filo-${i}`];
        if (w) w.scale.y = h.alarmOff && i % 2 ? 0.35 : 1;
      }
    },
    /** porte che si aprono, telecamere che girano, sirene, trapano; ms: l'ora del server, feet: dove sta chi gioca qui */
    update(dt: number, ms: number, feet?: THREE.Vector3) {
      const h = shown;
      if (!h) return;
      for (const d of doors) {
        const { id } = d;
        const gate = id === 'strada' || id === 'retro';
        d.held = Math.max(0, d.held - dt);
        const open = gate
          ? d.held > 0
          : (h.open.includes(id) || (id === 'fuoco' && !!h.loud)) && !h.shut.includes(id);
        const secs =
          id === 'caveau'
            ? 4.5
            : id === 'blindata'
              ? 2.2
              : gate && open
                ? d.kicked
                  ? 0.16
                  : 0.4
                : 0.7;
        d.t = Math.max(0, Math.min(1, d.t + (open ? dt : -dt) / secs));
        if (!open) d.kicked = false;
        if (d.pane) {
          // aperta: i colpi passano, chi gioca no
          const wide = d.t > 0.5;
          if (d.pane.isEnabled() !== wide) {
            d.pane.setEnabled(wide);
            d.block.setEnabled(!wide);
          }
        }
        const leaf = d.mesh.tags.anta;
        if (!leaf) continue;
        const ease = (a: number, b: number) => {
          const k = Math.max(0, Math.min(1, (d.t - a) / (b - a)));
          return k * k * (3 - 2 * k);
        };
        if (id === 'caveau') {
          // prima il volante, poi rientrano i perni, poi si apre piano
          const wheel = d.mesh.tags.volante,
            bolts = d.mesh.tags.perni;
          if (wheel) wheel.rotation.x = ease(0, 0.35) * Math.PI * 3;
          if (bolts) bolts.scale.set(1, 1 - ease(0.2, 0.45) * 0.14, 1 - ease(0.2, 0.45) * 0.14);
          // ad angolo retto col muro: è lì che la vedono anche il server e gli spari (vaultLeaf)
          leaf.rotation.y = (ease(0.42, 1) * Math.PI) / 2;
          // non si accende addosso a chi ci sta in mezzo: resterebbe incastrato
          const wide = d.t > 0.9;
          const clear =
            !feet ||
            feet.x < X(leafAt.x0) - 0.4 ||
            feet.x > X(leafAt.x1) + 0.4 ||
            feet.z < Z(leafAt.z0) - 0.4 ||
            feet.z > Z(leafAt.z1) + 0.4;
          if (vaultBox.isEnabled() !== wide && (!wide || clear)) vaultBox.setEnabled(wide);
        } else leaf.rotation.y = ease(0, 1) * 1.7 * d.swing;
      }
      holes.forEach((o, i) => {
        const at = h.breaches[i] ?? 0;
        o.gone = !!at && ms >= at;
        const shake = !o.gone && Math.max(at, o.warn) > ms;
        o.shut.visible = !o.gone && (o.vent || shake);
        if (!o.vent) o.open.visible = o.gone;
        // sempre più forte, fino a che cede
        const k = shake ? 1.4 - Math.min(1, (Math.max(at, o.warn) - ms) / 2300) : 0;
        o.shut.position.copy(o.home);
        o.shut.rotation.z = 0;
        if (o.vent && k) {
          o.shut.position.y += Math.sin(ms / 17) * 0.012 * k - 0.02 * k;
          o.shut.position.x += Math.sin(ms / 23) * 0.012 * k;
          o.shut.rotation.z = Math.sin(ms / 31) * 0.05 * k;
        } else if (k) o.shut.scale.setScalar(0.55 + 0.45 * Math.min(1, k));
      });
      const dark = h.event?.what === 'buio';
      // al ritorno i neon sfarfallano
      dim += ((dark ? 0.07 : 1) - dim) * Math.min(1, dt * (dark ? 20 : 5));
      const flick = !dark && dim < 0.96 && Math.floor(ms / 70) % 3 === 0 ? 0.3 : 1;
      full.forEach((c, i) => lights[i]!.col.copy(c).multiplyScalar(dim * flick));
      glow.visible = dim * flick > 0.4;
      beams.forEach((g, i) => (g.visible = !h.beamsOff && !dark && beamOn(ms, i)));
      const mine = (t: number, up: boolean, secs: number) =>
        Math.max(0, Math.min(1, t + (up ? dt : -dt) / secs));
      levers.forEach((l, i) => {
        const down = h.beamsOff || (h.levers[i] ?? 0) > ms;
        const leaf = l.tags.leva;
        if (leaf) leaf.rotation.z += ((down ? -2.2 : 0) - leaf.rotation.z) * Math.min(1, dt * 14);
      });
      chests.forEach((c, i) => {
        // si apre a chi ci porta un sacco, poi si richiude
        c.t = mine(c.t, i === chest, 0.5);
        const lid = c.m.tags.coperchio;
        if (lid) lid.rotation.z = c.t * 1.25;
      });
      cams.forEach((c, i) => {
        const head = c.whole.tags.testa;
        if (head) {
          const off = h.camsOff || dark;
          head.rotation.y = off ? 0 : camSwing(ms, i);
          head.rotation.z = off ? -0.5 : -0.28;
        }
      });
      const blink = h.loud && Math.floor(ms / 260) % 2 === 0 ? 1 : 0;
      alarmLights.forEach((l) =>
        l.col.set(...ALARM).multiplyScalar(h.loud ? 0.25 + blink * 1.5 : 0),
      );
      for (const s of sirens) s.mesh.group.scale.setScalar(h.loud ? 1 + blink * 0.03 : 1);
      if (h.drill && !h.drill.jam) {
        const bit = drill.tags.punta;
        if (bit) bit.rotation.x += dt * 34;
        drill.group.position.y = Y(0) + Math.sin(ms / 14) * 0.004;
      }
    },
    dispose() {
      scene.remove(root);
      root.traverse((o) => {
        // la geometria cotta qui è solo di questa banca
        if (o instanceof THREE.Mesh && o.parent?.parent === root) o.geometry.dispose();
      });
      for (const c of made) phys.world.removeCollider(c, false);
    },
  };
}
