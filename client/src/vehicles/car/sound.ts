import * as THREE from 'three';
import { createEngine, createTyres, sfx } from '../../audio/sfx';
import type { Chassis } from './chassis';
import { IDLE, REST, WHEELS } from './data';

/** Quello che si sente: motore, gomme, molle, botte. */
export function createCarSound(chassis: Chassis) {
  const { spec, st, pos, aboard, redline, rpmShown, quat, far, lastVel } = chassis;

  /** la velocità cambia di colpo da `was` a `is`: dove ha preso, e quanto forte. I tonfi in verticale non contano */
  const struck = (
    at: THREE.Vector3,
    rot: THREE.Quaternion,
    was: THREE.Vector3,
    is: THREE.Vector3,
  ) => {
    const out = was.clone().sub(is).setY(0);
    const strength = out.length();
    if (strength < 3.2) return;
    out.normalize();
    const l = out.clone().applyQuaternion(rot.clone().invert());
    const long = Math.abs(l.x) * 0.8 > Math.abs(l.z) * 2;
    const side = spec().edge;
    const edge = long
      ? new THREE.Vector3(Math.sign(l.x) * side.x, 0, THREE.MathUtils.clamp(l.z * 2, -0.6, 0.6))
      : new THREE.Vector3(THREE.MathUtils.clamp(l.x * 2, -1.4, 1.4), 0, Math.sign(l.z) * side.z);
    st.hits.push({
      at: edge.applyQuaternion(rot).add(at),
      out,
      strength,
      vel: is.clone(),
      side: !long ? 'fianco' : l.x > 0 ? 'davanti' : 'dietro',
    });
  };

  const engine = createEngine();
  // le gomme (rombo e stridio) e l'ultima lunghezza delle molle, per sentire quando vanno a pacco
  const tyres = createTyres();
  const lastSusp = [-1, -1, -1, -1];
  let lastClunk = 0;

  /** motore, gomme e molle: di chi guida si sentono anche dalla strada */
  function sound(dt: number) {
    const p = pos();
    const inside = aboard();
    tyreSound();
    springSound(dt);
    // giri veri: di chi guida (anche per gli altri, dallo snapshot)
    // la sgasata dell'officina: il motore va su di giri da fermo, poi torna al minimo
    const rev = Math.max(0, st.revUntil - performance.now()) / 1100;
    const revRpm =
      rev > 0 ? IDLE + (redline() - IDLE) * Math.sin(Math.PI * Math.min(1, 1 - rev)) * 0.85 : 0;
    const load = (Math.max(rpmShown(), revRpm) - IDLE) / (redline() - IDLE);
    engine.set(
      !!st.seats[0] || rev > 0,
      Math.max(0, load),
      inside ? null : [p.x, p.y, p.z],
      st.driving ? st.gas : rev > 0.5 ? 1 : 0,
    );
  }

  /**
   * gomme: quanto la macchina va di lato rispetto a dove punta (sbandata, freno a mano) o striscia a ruote
   * ferme; e il rombo che sale con la velocità. Per tutti: anche dalla strada si sente chi sgomma
   */
  function tyreSound() {
    const p = pos();
    const r = quat();
    const inside = aboard();
    const lv = st.body.linvel();
    const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(r);
    const side = Math.abs(-fwd.z * lv.x + fwd.x * lv.z);
    const along = fwd.x * lv.x + fwd.z * lv.z;
    const grounded = WHEELS.some((_, i) =>
      st.driving ? st.wheels.list[i]!.touching : far.susp[i]! < REST + 0.3,
    );
    let slip = Math.max(0, side - 1.6) / 4;
    if ((st.driving ? st.handPulled : far.hand) && Math.abs(along) > 4) slip = Math.max(slip, 0.6);
    st.skidding = grounded ? slip : 0;
    tyres.set(
      grounded ? slip : 0,
      grounded ? Math.hypot(lv.x, lv.z) : 0,
      inside ? null : [p.x, p.y, p.z],
    );
  }

  /** le molle che vanno a pacco di colpo (un cordolo preso forte, una buca): un tonfo di gomma e ferro */
  function springSound(dt: number) {
    const p = pos();
    const inside = aboard();
    const now = performance.now();
    WHEELS.forEach((_, i) => {
      const len = st.driving ? st.wheels.list[i]!.len : far.susp[i]!;
      const rate = lastSusp[i]! >= 0 && dt > 0 ? (lastSusp[i]! - len) / dt : 0;
      lastSusp[i] = len;
      if (rate > 1.1 && now - lastClunk > 250) {
        lastClunk = now;
        sfx.clunk(inside ? null : [p.x, p.y, p.z], Math.min(1, (rate - 1.1) / 2.5 + 0.3));
      }
    });
  }

  /** botte: un salto di velocità improvviso */
  function feelCrash() {
    const p = pos();
    const v = st.body.linvel();
    const now = performance.now();
    const dv = Math.hypot(v.x - lastVel.x, v.y - lastVel.y, v.z - lastVel.z);
    if (dv > 3.2 && now - st.lastCrash > 400) {
      st.lastCrash = now;
      st.crashes++;
      sfx.carCrash([p.x, p.y, p.z], dv / 8);
      struck(pos(), quat(), lastVel, new THREE.Vector3(v.x, v.y, v.z));
    }
    lastVel.set(v.x, v.y, v.z);
  }

  /** la voce del motore e della marmitta montati */
  const voice = (looks: { marmitta: string; motore: string }) =>
    engine.voice(looks.marmitta, looks.motore === 'serie' ? spec().voice : looks.motore);

  return { engine, voice, struck, sound, feelCrash };
}

export type CarSound = ReturnType<typeof createCarSound>;
