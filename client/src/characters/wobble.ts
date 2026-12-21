import * as THREE from 'three';
import { shutEyes } from '../assets/gente';

// Pupazzi meno "ceppi di legno": i pezzi con un perno (tags di assetMesh) seguono il movimento con
// delle molle. Piedi che fanno i passi, mani o braccia che dondolano, busto che si piega in avanti
// quando accelera e di lato quando gira, testa che arriva in ritardo, schiacciata quando si ferma.
// Niente fisica vera: costa poco e sotto il VHS si legge come plastilina che si muove.

interface Spring {
  x: number;
  v: number;
}
const spring = (s: Spring, target: number, dt: number, k = 90, damp = 9) => {
  s.v += (target - s.x) * k * dt - s.v * damp * dt;
  s.x += s.v * dt;
  return s.x;
};

/** accovacciati: quanto scende il bacino (m), quanto si piega il busto, e gli angoli di coscia e stinco */
const DROP = 0.32;
const HUNCH = 0.55;
const THIGH = 1.5;
const SHIN = -2.25;

/** hunch: quanto si piega il busto da accovacciati (0 per il proprio corpo, se no copre la videocamera) */
export function createWobble(tags: Record<string, THREE.Group>, hunch = HUNCH) {
  let low = 0;
  const rest = new Map<THREE.Object3D, THREE.Vector3>();
  for (const g of Object.values(tags)) rest.set(g, g.position.clone());
  const get = (n: string) => tags[n];
  const last = new THREE.Vector3();
  let first = true;
  let phase = 0;
  let prevSpeed = 0;
  let prevYaw = 0;
  const lean: Spring = { x: 0, v: 0 };
  const side: Spring = { x: 0, v: 0 };
  const nod: Spring = { x: 0, v: 0 };
  const squash: Spring = { x: 0, v: 0 };
  const vel = new THREE.Vector3();
  /** ogni quanto sbatte le palpebre: ognuno coi suoi tempi (solo da vedere) */
  let blink = 2 + Math.random() * 3;

  const place = (g: THREE.Object3D | undefined, dx: number, dy: number, dz: number) => {
    if (!g) return;
    const r = rest.get(g)!;
    g.position.set(r.x + dx, r.y + dy, r.z + dz);
  };

  return {
    /**
     * pos: posizione dei piedi nel mondo, yaw: dove guarda (davanti = -z del pupazzo).
     * Con \`speedHint\` si passa la velocità quando la posizione salta (snapshot di rete).
     * crouch: accovacciato (ginocchia piegate, busto in avanti, passi bassi e corti).
     */
    update(dt: number, pos: THREE.Vector3, yaw: number, speedHint?: number, crouch = false) {
      if (dt <= 0) return;
      low = THREE.MathUtils.lerp(low, crouch ? 1 : 0, Math.min(1, dt * 9));
      const down = -DROP * low;
      const bend = hunch * low;
      /** un punto a h metri sopra il bacino, col busto piegato: quanto scende e quanto va avanti */
      const dipY = (h: number) => down - h * (1 - Math.cos(bend));
      const dipZ = (h: number) => -h * Math.sin(bend);
      if (first) {
        last.copy(pos);
        prevYaw = yaw;
        first = false;
      }
      vel.subVectors(pos, last).divideScalar(dt);
      last.copy(pos);
      vel.y = 0;
      const speed = speedHint ?? Math.min(8, vel.length());
      // avanti/indietro rispetto a dove guarda
      const fwd = -(vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw));
      const accel = (speed - prevSpeed) / dt;
      prevSpeed = speed;
      let turn = yaw - prevYaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn)) / dt;
      prevYaw = yaw;

      const walk = Math.min(1, speed / 3);
      phase += dt * (4 + speed * 2.2) * (walk > 0.05 ? 1 : 0);
      const sw = Math.sin(phase) * walk;
      const lift = Math.max(0, Math.cos(phase)) * walk;
      const lift2 = Math.max(0, -Math.cos(phase)) * walk;
      const dir = fwd >= -0.2 ? 1 : -1;

      // busto: in avanti con la velocità e l'accelerazione, di lato in curva
      const l = spring(
        lean,
        -0.08 * walk * dir - THREE.MathUtils.clamp(accel * 0.02, -0.25, 0.25),
        dt,
      );
      const sd = spring(side, THREE.MathUtils.clamp(-turn * speed * 0.03, -0.3, 0.3), dt, 60, 7);
      // quando si ferma di colpo si schiaccia un po'
      const sq = spring(squash, Math.abs(sw) * 0.04 + (accel < -6 ? 0.08 : 0), dt, 120, 8);
      const body = get('busto');
      if (body) {
        body.rotation.set(l - bend, 0, sd);
        body.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
        place(body, 0, down + Math.abs(sw) * 0.04, 0);
      }
      // testa: segue il busto in ritardo e annuisce ai passi
      const n = spring(nod, l * 1.4 + Math.abs(sw) * 0.06, dt, 50, 6);
      const head = get('testa');
      if (head) {
        head.rotation.set(n * 0.6, 0, sd * 1.3);
        place(head, -sd * 0.7, dipY(0.75) + Math.abs(sw) * 0.05 - sq * 0.3, dipZ(0.75) + l * 0.7);
      }
      const lids = get('palpebre');
      if (lids) {
        blink -= dt;
        if (blink < 0) blink = 2.5 + Math.random() * 3;
        shutEyes(tags, blink < 0.13);
      }
      // piedi del pupazzo: un passo avanti e su, l'altro indietro
      place(get('piede-s'), 0, lift * 0.09, -sw * 0.2 * dir);
      place(get('piede-d'), 0, lift2 * 0.09, sw * 0.2 * dir);
      // mani: al contrario dei piedi, un po' in fuori quando corre
      const out = walk * 0.05;
      place(get('mano-s'), -out, Math.abs(sw) * 0.05, sw * 0.22 * dir + l * 0.5);
      place(get('mano-d'), out, Math.abs(sw) * 0.05, -sw * 0.22 * dir + l * 0.5);
      // gambe e braccia delle persone: ruotano attorno all'anca e alla spalla
      const gs = get('gamba-s'),
        gd = get('gamba-d');
      const stride = sw * 0.55 * dir * (1 - low * 0.35);
      if (gs) gs.rotation.x = stride + THIGH * low;
      if (gd) gd.rotation.x = -stride + THIGH * low;
      // camminando bassi, lo stinco che sta dietro si stende
      const ks = get('stinco-s'),
        kd = get('stinco-d');
      if (ks) ks.rotation.x = SHIN * low - Math.max(0, -stride) * 0.6;
      if (kd) kd.rotation.x = SHIN * low - Math.max(0, stride) * 0.6;
      // le scarpe restano piatte per terra
      for (const [foot, thigh, shin] of [
        [get('scarpa-s'), gs, ks],
        [get('scarpa-d'), gd, kd],
      ] as const)
        if (foot && thigh && shin) foot.rotation.x = -(thigh.rotation.x + shin.rotation.x) * low;
      const bs = get('braccio-s'),
        bd = get('braccio-d');
      if (bs) bs.rotation.x = -sw * 0.5 * dir + low * 0.35;
      if (bd) bd.rotation.x = sw * 0.5 * dir + low * 0.35;
      // gomiti: appena piegati, di più correndo e da accovacciati
      for (const elbow of [get('avambraccio-s'), get('avambraccio-d')])
        if (elbow) elbow.rotation.x = 0.1 + walk * 0.45 + low * 0.4;
      if (ks) {
        place(gs, 0, down, 0);
        place(gd, 0, down, 0);
        place(bs, 0, dipY(0.45), dipZ(0.45));
        place(bd, 0, dipY(0.45), dipZ(0.45));
      }
    },
  };
}

export type Wobble = ReturnType<typeof createWobble>;
