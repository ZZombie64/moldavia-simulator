import * as THREE from 'three';
import { CAM, bankLocal, bankWorld, beamOn, camSees, camSwing, inBank } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { type BankDeps, V } from './kit';
import type { Stage } from './stage';

/** Chi mi vede: telecamere, raggi dell’anticamera, guardie che si insospettiscono. */
export function createWatch(d: BankDeps, stage: Stage) {
  const { st, floorY, men } = stage;

  const camAware: number[] = [];
  /** quanto ogni telecamera ha capito di un corpo o di un sacco che inquadra (decide il server) */
  const camBody: number[] = [];
  let beamIn = 0;
  let camWorst = 0;
  let camAt: THREE.Vector3 | null = null;
  /** fin dove vede ogni telecamera: un ventaglio di luce per terra, che si ferma ai muri e diventa rosso se vi vede */
  const RAYS = 18;
  const fans: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  const ray = new THREE.Vector3();
  let fanIn = 0;

  const drawFans = (dt: number) => {
    const live =
      !!st.h &&
      !!st.inside &&
      !d.isDay &&
      !st.h.loud &&
      !st.h.camsOff &&
      st.h.event?.what !== 'buio';
    const cams = live && st.me && inBank(st.me.feet.toArray()) ? st.inside!.cams : [];
    fans.forEach((f, i) => (f.visible = i < cams.length && !st.h!.camsBroken.includes(i)));
    if (!cams.length || (fanIn -= dt) > 0) return;
    fanIn = 0.05;
    cams.forEach(({ s }, i) => {
      if (st.h!.camsBroken.includes(i)) return;
      let f = fans[i];
      if (!f) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3));
        g.setIndex(Array.from({ length: RAYS }, (_, n) => [0, n + 1, n + 2]).flat());
        f = new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            // un foglio piatto: in due giri Three.js ricercherebbe lo shader due volte a ogni fotogramma
            forceSinglePass: true,
          }),
        );
        f.frustumCulled = false;
        fans[i] = f;
        d.scene.add(f);
      }
      const from = V(bankWorld(s));
      const floor = floorY + 0.06;
      const yaw = s.yaw + camSwing(d.now(), i);
      from.x += Math.cos(yaw) * 0.45;
      from.z -= Math.sin(yaw) * 0.45;
      from.y = floor + 0.9;
      const at = f.geometry.getAttribute('position') as THREE.BufferAttribute;
      at.setXYZ(0, from.x, floor, from.z);
      const half = Math.acos(CAM.cos);
      for (let n = 0; n <= RAYS; n++) {
        const a = yaw + half * ((n / RAYS) * 2 - 1);
        ray.set(Math.cos(a), 0, -Math.sin(a));
        const len = d.reach(from, ray, CAM.range);
        at.setXYZ(n + 1, from.x + ray.x * len, floor, from.z + ray.z * len);
      }
      at.needsUpdate = true;
      const k = Math.max(camAware[i] ?? 0, camBody[i] ?? 0);
      f.material.color.setRGB(1, 0.85 - k * 0.75, 0.35 - k * 0.3);
      f.material.opacity = 0.1 + k * 0.25;
    });
  };

  /** chi mi nota: una nota tesa quando comincia, una più forte quando mi ha visto */
  let tense = 0;

  const listen = () => {
    const w = !st.h || st.h.loud || d.isDay ? null : watcher();
    const now = !w ? 0 : w.chasing || w.aware >= 1 ? 2 : w.aware > 0.15 ? 1 : 0;
    if (now > tense) sfx.spotted(now === 2);
    tense = now;
  };

  function watchCams(dt: number) {
    camWorst = 0;
    camAt = null;
    if (
      !st.h ||
      !st.inside ||
      d.isDay ||
      st.h.loud ||
      st.h.camsOff ||
      st.h.event?.what === 'buio' ||
      !st.me
    )
      return;
    const lying = Object.values(st.h.fallen).filter((f) => !f.by && f.hid === undefined);
    const seen = !st.me.out && inBank(st.me.feet.toArray());
    const head = st.me.feet.clone().setY(st.me.feet.y + (st.me.crouching ? 0.9 : 1.4));
    st.inside.cams.forEach(({ s }, i) => {
      let hit = false;
      if (seen && !st.h!.camsBroken.includes(i)) {
        const from = V(bankWorld(s));
        const yaw = s.yaw + camSwing(d.now(), i);
        const v = head.clone().sub(from);
        const far = Math.hypot(v.x, v.z);
        const c = (v.x * Math.cos(yaw) - v.z * Math.sin(yaw)) / Math.max(0.01, far);
        from.x += Math.cos(yaw) * 0.45;
        from.z -= Math.sin(yaw) * 0.45;
        hit = far < CAM.range && c > CAM.cos && !d.blocked(from, head);
        if (hit && (camAware[i] ?? 0) >= camWorst) camAt = from;
      }
      const sees =
        !st.h!.camsBroken.includes(i) &&
        lying.some((f) => {
          const [x, , z] = bankLocal(f.at);
          return camSees(st.inside!.plan, st.h!, i, d.now(), { x, z }, 0.35);
        });
      camBody[i] = Math.max(0, Math.min(1, (camBody[i] ?? 0) + (sees ? dt / CAM.body : -dt * 0.3)));
      const was = camAware[i] ?? 0;
      const k = (camAware[i] = Math.max(0, Math.min(1, was + (hit ? dt / CAM.notice : -dt * 0.5))));
      camWorst = Math.max(camWorst, k);
      if (k >= 1 && was < 1) d.send({ a: 'cam', i });
    });
  }

  /** i raggi dell'anticamera: chi li attraversa accesi fa suonare tutto */
  function watchBeams(dt: number) {
    beamIn -= dt;
    if (
      !st.h ||
      !st.inside ||
      !st.me ||
      st.me.out ||
      d.isDay ||
      st.h.loud ||
      st.h.beamsOff ||
      beamIn > 0
    )
      return;
    if (st.h.event?.what === 'buio' || !inBank(st.me.feet.toArray())) return;
    const [x, , z] = bankLocal(st.me.feet.toArray());
    const now = d.now();
    st.inside.plan.raggi.forEach((b, i) => {
      if (x < b.x0 || x > b.x1 || Math.abs(z - b.z) > 0.24) return;
      // un attimo di grazia quando si riaccende
      if (!beamOn(now, i) || !beamOn(now - 180, i)) return;
      beamIn = 1;
      d.send({ a: 'beam' });
    });
  }

  function watcher(): {
    pos: THREE.Vector3;
    aware: number;
    chasing: boolean;
    /** quanto riempire il segno, se non è `aware` (la chiamata che va avanti) */
    fill?: number;
  } | null {
    if (!st.me || !inBank(st.me.feet.toArray()) || (st.h?.loud && !d.isDay)) return null;
    let best: ReturnType<typeof watcher> = null;
    for (const m of men.values()) {
      const calls = m.net.mode === 'chiama';
      const aware = calls ? 1 : m.net.mode === 'preso' ? 0 : (m.net.n ?? 0);
      if (aware > (best?.aware ?? 0.03))
        best = { pos: m.pos, aware, chasing: calls, fill: calls ? m.net.n : undefined };
    }
    if (camAt && camWorst > (best?.aware ?? 0.05))
      best = { pos: camAt, aware: camWorst, chasing: false };
    return best;
  }

  return { watcher, watchCams, watchBeams, drawFans, listen, fans };
}

export type Watch = ReturnType<typeof createWatch>;
