import * as THREE from 'three';
import { assetMesh } from '../../assets';
import { type BankDeps, V } from './kit';
import type { Stage } from './stage';

/** La roba che si porta: nel baule, sulla schiena dei compagni, caduta a terra. */
export function createLoads(d: BankDeps, stage: Stage) {
  const { st, dropped } = stage;

  /** quello che si vede nel baule e addosso ai compagni */
  const boot = new THREE.Group();
  let bootLook = '';
  const packs = new Map<string, { look: string; obj: THREE.Group; pos: THREE.Vector3 }>();

  /** il trapano sdraiato: a terra, nel baule, sulla schiena */
  const drillLying = (k = 1) => {
    const g = new THREE.Group();
    const m = assetMesh('trapano-caveau').group;
    // le gambe del treppiede di lato: poggia sul motore
    m.rotation.x = Math.PI / 2;
    m.position.set(-0.3, 0.4, -0.6);
    g.add(m);
    g.scale.setScalar(k);
    return g;
  };

  /** il baule: il trapano, le scatole, i borsoni caricati */
  const syncBoot = () => {
    if (!st.h || d.isDay) return;
    const ground = d.trunk().ground;
    if (boot.parent !== ground) ground.add(boot);
    const bags = Math.min(4, Math.ceil(st.h.car / 4));
    const key = [st.h.tool === 'auto', bags, st.h.stock.ammo > 0, st.h.stock.medkits > 0].join();
    if (key === bootLook) return;
    bootLook = key;
    boot.clear();
    const put = (o: THREE.Object3D, x: number, y: number, z: number, yaw = 0) => {
      o.position.set(x, y, z);
      o.rotation.y = yaw;
      boot.add(o);
    };
    if (st.h.tool === 'auto') put(drillLying(0.52), -1.58, 0.34, 0.06);
    if (st.h.stock.ammo) put(assetMesh('munizioni9').group, -1.8, 0.34, -0.52, 0.2);
    if (st.h.stock.medkits) {
      const m = assetMesh('medicazione').group;
      put(m, -1.8, 0.45, 0.6, Math.PI);
    }
    for (let i = 0; i < bags; i++) {
      const b = assetMesh('borsone', { variant: 'pieno' }).group;
      put(b, -1.47 - (i % 2) * 0.03, 0.34 + (i >> 1) * 0.24, i % 2 ? 0.42 : -0.42);
    }
  };

  /** il borsone o il trapano sulla schiena dei compagni: si vede chi ha cosa */
  const drawPacks = (dt: number) => {
    const seen = new Set<string>();
    for (const o of d.others()) {
      const m = st.h?.men[o.id];
      const look =
        !m || m.down || o.arrested || o.hidden
          ? ''
          : m.body
            ? 'sacco'
            : m.tool
              ? 'trapano'
              : m.bag
                ? 'borsone'
                : '';
      if (!look || o.id === st.me?.id) continue;
      seen.add(o.id);
      let p = packs.get(o.id);
      if (p?.look !== look) {
        if (p) d.scene.remove(p.obj);
        const obj = new THREE.Group();
        const x =
          look === 'trapano'
            ? drillLying(0.7)
            : look === 'sacco'
              ? assetMesh('sacco-cadavere').group
              : assetMesh('borsone', { variant: 'pieno' }).group;
        if (look === 'trapano') x.position.set(0, 0.75, 0.3);
        // il sacco di traverso sulle spalle
        else if (look === 'sacco') x.position.set(0, 1.35, 0.1);
        else {
          x.position.set(0, 0.72, 0.36);
          x.rotation.set(0, Math.PI / 2, 0);
        }
        obj.add(x);
        d.scene.add(obj);
        packs.set(o.id, (p = { look, obj, pos: V(o.pos) }));
      }
      p.pos.distanceTo(V(o.pos)) > 3
        ? p.pos.set(...o.pos)
        : p.pos.lerp(V(o.pos), Math.min(1, dt * 11));
      p.obj.position.copy(p.pos);
      p.obj.rotation.y = o.yaw;
    }
    for (const [k, p] of packs)
      if (!seen.has(k)) {
        d.scene.remove(p.obj);
        packs.delete(k);
      }
  };

  const syncDrops = () => {
    if (!st.h) return;
    const seen = new Set<string>();
    for (const x of st.h.drops) {
      const k = x.pos.map((v) => v.toFixed(1)).join();
      seen.add(k);
      if (dropped.has(k)) continue;
      const g = new THREE.Group();
      if (x.n) g.add(assetMesh('borsone', { variant: 'pieno' }).group);
      if (x.tool) {
        const s = drillLying();
        s.position.set(0.5, 0, 0);
        g.add(s);
      }
      g.position.set(...x.pos);
      d.scene.add(g);
      dropped.set(k, g);
    }
    for (const [k, o] of dropped)
      if (!seen.has(k)) {
        d.scene.remove(o);
        dropped.delete(k);
      }
  };

  return { syncDrops, syncBoot, drawPacks, boot, packs };
}

export type Loads = ReturnType<typeof createLoads>;
