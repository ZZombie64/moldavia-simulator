import * as THREE from 'three';
import { ALARM_SHOUT, type BlockAlarm, L, mulberry32 } from '@game/shared';
import { raiseArm } from '../assets/gente';
import type { Kind } from '../assets/catalog/persone/persone';
import { clayMaterial } from '../render/clay';
import { toast } from '../ui/screens';
import { PANES, type Pane, buildingNumber } from '../world/city/plan';
import { PALETTE } from '../world/context';
import { personRig } from './life';
import { bow } from './rounds';

// Chi si sveglia per il baccano [chiesto da Phil, 2 gennaio]: prima si accende una finestra e uno si affaccia, poi va al
// telefono con la cornetta all'orecchio. Da lì c'è qualche secondo per stare zitti e farlo tornare a letto. Quando e dove
// lo dice il server (server/src/room/alarm.ts); qui si sceglie la finestra, la stessa per tutti.

/** sotto questo torna a letto: un po' più in basso di dove si è svegliato, se no va e viene */
const ASLEEP = ALARM_SHOUT * 0.6;
/** chi è a meno di così dalla finestra lo legge (m) */
const NEAR = 60;
const WHO: Kind[] = ['nonna', 'uomo', 'fazzoletto', 'nonno', 'donna'];

interface Waker {
  pane: Pane;
  lit: THREE.Mesh;
  who: ReturnType<typeof personRig>;
  rest: Map<THREE.Object3D, THREE.Euler>;
  /** quanto è affacciato (0..1), da quanto, e se è al telefono */
  out: number;
  t: number;
  phone: boolean;
}

/** la finestra di chi si sveglia: vicino al rumore, mai al pianterreno se c'è altro */
function pick(panes: readonly Pane[], at: readonly number[]) {
  let best: Pane | null = null;
  let least = Infinity;
  panes.forEach((p, i) => {
    const far =
      Math.hypot(p.x - at[0]!, p.z - at[2]!) +
      Math.abs(p.y - 1.5 - at[1]!) * 0.8 +
      (p.floor ? 0 : 40) +
      // non sempre la stessa
      mulberry32(i * 7 + Math.round(at[0]! / 6))() * 7;
    if (far < least) [best, least] = [p, far];
  });
  return best as Pane | null;
}

export function createWakers(scene: THREE.Scene) {
  const glass = clayMaterial({ color: PALETTE.litWindow, unlit: true, amp: 0 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const list = new Map<number, Waker>();

  function wake(b: number, at: readonly number[]) {
    const pane = pick(PANES.get(b) ?? [], at);
    if (!pane) return;
    const lit = new THREE.Mesh(box, glass);
    // un velo sopra il vetro spento
    lit.scale.set(pane.nx ? 0.14 : 1.3, 1.4, pane.nx ? 1.3 : 0.14);
    lit.position.set(pane.x + pane.nx * 0.05, pane.y, pane.z + pane.nz * 0.05);
    const seed = Math.round(pane.x * 31 + pane.z * 17 + pane.y * 7);
    const r = mulberry32(seed);
    const who = personRig(WHO[Math.floor(r() * WHO.length)]!, r);
    who.group.rotation.y = Math.atan2(-pane.nx, -pane.nz);
    const rest = new Map(
      Object.values(who.tags).map((o) => [o as THREE.Object3D, o.rotation.clone()]),
    );
    scene.add(lit, who.group);
    list.set(b, { pane, lit, who, rest, out: 0, t: 0, phone: false });
  }

  function gone(b: number) {
    const w = list.get(b);
    if (!w) return;
    scene.remove(w.lit, w.who.group);
    list.delete(b);
  }

  const near = (w: Waker, me: THREE.Vector3) => Math.hypot(w.pane.x - me.x, w.pane.z - me.z) < NEAR;

  return {
    /** a ogni fotogramma; `called`: la milizia è appena stata chiamata davvero */
    update(dt: number, blocks: readonly BlockAlarm[], me: THREE.Vector3, called: boolean) {
      for (const a of blocks) {
        if (!list.has(a.b) && (a.n >= ALARM_SHOUT || a.phone !== undefined)) wake(a.b, a.at);
        const w = list.get(a.b);
        if (!w) continue;
        const phone = a.phone !== undefined;
        if (phone !== w.phone) {
          w.phone = phone;
          const n = buildingNumber(a.b);
          const home = n ? L(`Palazzo ${n}`, `Building ${n}`, `Bloque ${n}`) : '';
          if (near(w, me) && phone)
            toast(
              L(
                `${home}: uno va al telefono. ZITTI, e magari torna a letto!`,
                `${home}: someone’s going to the phone. QUIET, and they might go back to bed!`,
                `${home}: uno va al teléfono. ¡SILENCIO, y a lo mejor vuelve a la cama!`,
              ),
            );
          else if (near(w, me) && !called)
            toast(
              L(
                '«Mah. Sarà stato il gatto.» Ha messo giù.',
                '“Bah. Must have been the cat.” They hung up.',
                '«Bah. Habrá sido el gato.» Ha colgado.',
              ),
            );
        }
      }
      for (const [b, w] of list) {
        const a = blocks.find((q) => q.b === b);
        const up = !!a && (a.n >= ASLEEP || a.phone !== undefined);
        w.t += dt;
        w.out = THREE.MathUtils.clamp(w.out + (up ? dt / 0.9 : -dt / 0.7), 0, 1);
        if (!up && !w.out) {
          gone(b);
          continue;
        }
        const { pane, who } = w;
        // dietro il muro fino alla vita, il busto fuori dalla finestra
        const k = THREE.MathUtils.smoothstep(w.out, 0, 1);
        const back = 0.5 - 0.42 * k;
        who.group.position.set(pane.x - pane.nx * back, pane.y - 1.5, pane.z - pane.nz * back);
        for (const [o, e] of w.rest) o.rotation.copy(e);
        const look = Math.sin(w.t * 0.9) * (w.phone ? 0.2 : 0.7);
        bow(who.tags, (w.phone ? 0.25 : 0.5) * k, -0.25 * k);
        if (who.tags.testa) who.tags.testa.rotation.y += look;
        if (w.phone) raiseArm(who.tags, 's', 2.2);
        else raiseArm(who.tags, 'd', 0.8 * k, 0.1);
      }
    },
    /** qualcuno è al telefono vicino a me: lo si può ancora far tornare a letto */
    calling: (me: THREE.Vector3) => [...list.values()].some((w) => w.phone && near(w, me)),
    /** per i test da console */
    list: () =>
      [...list].map(([b, w]) => ({ b, phone: w.phone, out: w.out, at: w.lit.position.toArray() })),
    dispose() {
      for (const b of [...list.keys()]) gone(b);
    },
  };
}
