import * as THREE from 'three';
import { inWorkshop, wrapAngle } from '@game/shared';
import { sfx } from '../audio/sfx';
import { createWobble } from '../characters/wobble';
import { gaitOf, gesture, headTo, mix, pulse, speak, type createIdler } from './acting';

// Ponchutov, il meccanico (Phil, 26 dicembre): gira per la sua officina fra il motore sul cavalletto, il banco, la porta e
// l'auto nel muro, che usa come tavolino del tè. Il giro viene dall'ora del server, così tutti lo vedono allo stesso posto; se
// qualcuno gli va vicino si ferma, lo guarda e parla, poi riprende. Le coordinate sono dell'officina (shared/src/mechanic.ts).

type Job = 'motore' | 'banco' | 'te' | 'porta';
interface Stop {
  job: Job;
  at: [number, number];
  /** cosa guarda */
  to: [number, number];
  secs: number;
}
/** in ordine: fra una sosta e la dopo si va dritti senza toccare niente */
const ROUND: Stop[] = [
  { job: 'motore', at: [-2.3, 1.5], to: [-2.3, 2.6], secs: 34 },
  { job: 'banco', at: [-5.3, 2.32], to: [-5.3, 3.2], secs: 28 },
  { job: 'te', at: [-6.85, -0.75], to: [-7.9, -1.05], secs: 30 },
  { job: 'motore', at: [-2.3, 1.5], to: [-2.3, 2.6], secs: 30 },
  { job: 'porta', at: [0.7, 1.1], to: [6, -3], secs: 18 },
];
const LAP = ROUND.reduce((s, r) => s + r.secs, 0);
const SPEED = 1.1;
/** da quanto vicino si accorge di chi arriva, e fin dove gli dà retta (m) */
const NOTICE = 3.4;
const LEAVE = 4.4;

/** la sua testa, per chi lo guarda (game/night/aim.ts) */
export const PONCHUTOV_HEAD = new THREE.Vector3(...inWorkshop(-2.3, 1.5, 1.6));

export function createPonchutov(tags: Record<string, THREE.Group>): ReturnType<typeof createIdler> {
  const wobble = createWobble(tags, undefined, { ...gaitOf('nonno'), bend: 0.05, idle: true });
  const world = (p: [number, number]) => inWorkshop(p[0], p[1], 0);
  const stops = ROUND.map((r) => ({ ...r, at: world(r.at), to: world(r.to) }));
  let yaw = 0;
  let k = 0;
  let talking = 0;
  let guest = false;
  let look = 0;
  let beat = 0;
  let placed = false;
  return (dt, t, own, a) => {
    const o = a.me!;
    let u = t % LAP;
    let i = 0;
    while (u >= stops[i]!.secs) u -= stops[i++]!.secs;
    const stop = stops[i]!;
    const [ax, , az] = stop.at;
    if (!placed) o.position.set(ax, o.position.y, az);
    placed = true;
    const near = (a.near ?? [])
      .map((p) => ({ p, d: Math.hypot(p.x - o.position.x, p.z - o.position.z) }))
      .sort((p, q) => p.d - q.d)[0];
    guest = !!near && near.d < (guest ? LEAVE : NOTICE);
    // ---- dove va
    const [dx, dz] = [ax - o.position.x, az - o.position.z];
    const left = Math.hypot(dx, dz);
    const walk = !guest && left > 0.05;
    let want: number;
    if (guest) want = Math.atan2(o.position.x - near!.p.x, o.position.z - near!.p.z);
    else if (walk) want = Math.atan2(-dx, -dz);
    else want = Math.atan2(ax - stop.to[0], az - stop.to[2]);
    const off = wrapAngle(want - yaw);
    yaw += off * (1 - Math.exp(-dt * 6));
    // chi rientra da lontano lo trova già al suo posto
    if (left > 25) o.position.set(ax, o.position.y, az);
    else if (walk && Math.abs(off) < 0.9) {
      const go = Math.min(left, SPEED * dt);
      o.position.x += (dx / left) * go;
      o.position.z += (dz / left) * go;
    }
    o.rotation.y = yaw;
    wobble.update(dt, o.position, yaw);
    PONCHUTOV_HEAD.set(o.position.x, o.position.y + 1.6, o.position.z);
    // ---- cosa fa
    k += ((guest || walk ? 0 : 1) - k) * Math.min(1, dt * 4);
    talking += ((guest ? 1 : 0) - talking) * Math.min(1, dt * 4);
    const w = t + own;
    const { testa, busto } = tags;
    const [R, r, L, l] = [
      tags['braccio-d'],
      tags['avambraccio-d'],
      tags['braccio-s'],
      tags['avambraccio-s'],
    ];
    if (k > 0.01)
      switch (stop.job) {
        case 'motore': {
          // tre colpi di chiave e una stretta, chino sul motore; ogni tanto si raddrizza e si gratta la testa
          const up = pulse(w, 13, 3.2);
          const m = k * (1 - up);
          if (busto) busto.rotation.x -= 0.34 * m;
          const c = w % 4;
          const hit = c < 1.8 ? Math.max(0, Math.sin((c / 0.6) * Math.PI * 2)) : 0;
          mix(R, m, 0.95 + hit * 0.55, 0, c < 1.8 ? 0 : Math.sin(w * 5) * 0.2);
          mix(r, m, 0.55 + hit * 0.5, 0, 0);
          mix(L, m, 0.95, 0, -0.1);
          mix(l, m, 0.45, 0, 0.25);
          const n = Math.floor(c / 0.6);
          if (c < 1.8 && c % 0.6 > 0.5 && n !== beat && m > 0.8) {
            beat = n;
            sfx.wrench(o.position.toArray());
          } else if (c >= 1.8) beat = -1;
          gesture(tags, 'gratta', k * up, 1.3);
          if (testa) testa.rotation.x -= 0.18 * m;
          break;
        }
        case 'banco':
          // lima un pezzo nella morsa, poi si pulisce le mani
          if (w % 14 < 9.5) {
            const s = Math.sin(w * 7);
            mix(R, k, 0.95 + s * 0.16, 0, -0.15);
            mix(r, k, 0.75 - s * 0.24, 0, -0.1);
            mix(L, k, 0.9 + s * 0.1, 0, 0.12);
            mix(l, k, 0.85 - s * 0.14, 0, 0.2);
            if (busto) busto.rotation.x -= (0.16 + s * 0.02) * k;
            if (testa) testa.rotation.x -= 0.15 * k;
          } else wipe(k, w);
          break;
        case 'te':
          gesture(tags, 'beve', k, w);
          // guarda l'auto nel muro e scuote la testa
          if (testa) testa.rotation.y += Math.sin(w * 4) * 0.22 * k * pulse(w + 3, 9, 2.4);
          break;
        case 'porta':
          wipe(k, w);
          if (testa) testa.rotation.y += Math.sin(w * 0.8) * 0.6 * k;
          break;
      }
    if (talking > 0.01) speak(tags, talking * (0.35 + 0.65 * pulse(w, 6, 3.6)), w);
    const see = guest ? (headTo(o.position, yaw, near!.p) ?? 0) : 0;
    look += (see - look) * Math.min(1, dt * 5);
    if (testa) testa.rotation.y += look;

    /** lo straccio fra le mani */
    function wipe(q: number, time: number) {
      const s = Math.sin(time * 6);
      mix(R, q, 0.62 + s * 0.05, 0, -0.18);
      mix(r, q, 1.35 + s * 0.14, 0, -0.42);
      mix(L, q, 0.62 - s * 0.05, 0, 0.18);
      mix(l, q, 1.35 - s * 0.14, 0, 0.42);
      if (testa) testa.rotation.x -= 0.12 * q;
    }
  };
}
