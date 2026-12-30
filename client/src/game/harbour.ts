import * as THREE from 'three';
import { L, LADDERS, LADDER_REACH, type Ladder, type Vec3 } from '@game/shared';
import { assetMesh } from '../assets';
import { LAKE_WATER, SHIPS, SHORE_E } from '../world/navi/layout';

// Il porto di notte dalla parte di chi gioca (docs/porto.md): le scalette e le reti che si salgono con E, la sirena, e
// la lancia della guardia che dopo l'allarme gira col faro acceso. La lancia è solo scena: dov'è lo dice l'orologio.

/** quanto ci si mette a salire o scendere (s) */
const CLIMB = 0.7;
/** la sirena: ogni quanto e per quanto suona (s) */
const WAIL = { every: 9, last: 45 };
export const SIREN_AT: Vec3 = [SHORE_E + 2, 1.2, -140];
/** la lancia: la velocità, e il giro al largo delle navi e ritorno */
const SPEED = 4;
const mooring = (() => {
  const [, beam, , z] = SHIPS.find(([id]) => id === 'lancia-guardia')!;
  return new THREE.Vector3(SHORE_E - 0.6 - beam / 2, LAKE_WATER, z);
})();
const ROUTE = new THREE.CatmullRomCurve3(
  [
    [288, -78],
    [281, -110],
    [279, -160],
    [277, -205],
    [270, -218],
    [264, -205],
    [266, -150],
    [272, -95],
    [280, -76],
  ].map(([x, z]) => new THREE.Vector3(x, LAKE_WATER, z)),
  true,
);

export function createHarbour(d: {
  scene: THREE.Scene;
  /** secondi della notte */
  clock(): number;
  /** da che secondo suona la sirena (WorldState.siren) */
  siren(): number | undefined;
  wail(at: Vec3): void;
}) {
  const calm = assetMesh('lancia-guardia', { variant: 'faro-spento' });
  const alert = assetMesh('lancia-guardia', { variant: 'faro-acceso' });
  const boat = new THREE.Group();
  boat.add(calm.group, alert.group);
  boat.position.copy(mooring);
  boat.rotation.y = Math.PI / 2;
  d.scene.add(boat);
  const length = ROUTE.getLength();
  let wailed = -1;
  let climb: { from: THREE.Vector3; to: THREE.Vector3; t: number; rises: boolean } | null = null;

  /** la scaletta a portata, e l'altro capo */
  const near = (feet: THREE.Vector3): { ladder: Ladder; to: Vec3; up: boolean } | null => {
    for (const ladder of LADDERS)
      for (const up of [true, false]) {
        const at = up ? ladder.low : ladder.top;
        if (Math.abs(feet.y - at[1]) > 0.9) continue;
        if (Math.hypot(feet.x - at[0], feet.z - at[2]) < LADDER_REACH)
          return { ladder, to: up ? ladder.top : ladder.low, up };
      }
    return null;
  };

  return {
    /** la lancia della guardia: dov'è */
    launch: boat.position,
    get climbing() {
      return !!climb;
    },
    prompt(feet: THREE.Vector3) {
      const n = near(feet);
      if (!n) return '';
      const net = n.ladder.kind === 'rete';
      if (n.up)
        return net
          ? L('E · arrampicati sulla rete', 'E · climb the net', 'E · trepa por la red')
          : L('E · sali la scaletta', 'E · climb the ladder', 'E · sube la escalerilla');
      return net
        ? L('E · scendi dalla rete', 'E · climb down the net', 'E · baja por la red')
        : L('E · scendi la scaletta', 'E · climb down the ladder', 'E · baja la escalerilla');
    },
    /** comincia a salire o scendere; torna dove si arriva, o null se qui non c'è niente */
    use(feet: THREE.Vector3): THREE.Vector3 | null {
      const n = near(feet);
      if (!n || climb) return null;
      const to = new THREE.Vector3(...n.to);
      climb = { from: feet.clone(), to, t: 0, rises: n.up };
      return to.clone();
    },
    /** dove sono i piedi mentre si sale: prima su, poi oltre il bordo (o il contrario) */
    step(dt: number): THREE.Vector3 | null {
      if (!climb) return null;
      const c = climb;
      c.t = Math.min(1, c.t + dt / CLIMB);
      const s = c.t * c.t * (3 - 2 * c.t);
      const flat = Math.max(0, Math.min(1, c.rises ? s * 2 - 1 : s * 2));
      const tall = Math.max(0, Math.min(1, c.rises ? s * 1.6 : s * 1.6 - 0.6));
      const p = new THREE.Vector3(
        c.from.x + (c.to.x - c.from.x) * flat,
        c.from.y + (c.to.y - c.from.y) * tall,
        c.from.z + (c.to.z - c.from.z) * flat,
      );
      if (c.t >= 1) climb = null;
      return p;
    },
    /** arrestato, a terra: la salita finisce lì */
    stop() {
      climb = null;
    },
    update() {
      const since = d.siren();
      const t = since === undefined ? -1 : d.clock() - since;
      const on = t >= 0;
      calm.group.visible = !on;
      alert.group.visible = on;
      if (!on) return;
      const n = Math.floor(t / WAIL.every);
      if (t < WAIL.last && n !== wailed) d.wail(SIREN_AT);
      wailed = n;
      // si stacca dal molo, poi gira
      const run = Math.max(0, t - 4) * SPEED;
      const lead = ROUTE.getPointAt(0).distanceTo(mooring);
      const [p, dir] =
        run < lead
          ? [
              mooring.clone().lerp(ROUTE.getPointAt(0), run / lead),
              ROUTE.getPointAt(0).sub(mooring),
            ]
          : [
              ROUTE.getPointAt(((((run - lead) / length) % 1) + 1) % 1),
              ROUTE.getTangentAt(((((run - lead) / length) % 1) + 1) % 1),
            ];
      boat.position.copy(p).setY(LAKE_WATER + Math.sin(t * 1.3) * 0.04);
      boat.rotation.y = Math.atan2(-dir.z, dir.x);
      // il faro spazza verso le navi
      if (alert.tags.faro) alert.tags.faro.rotation.y = Math.sin(t * 0.5) * 1.4;
    },
    dispose() {
      d.scene.remove(boat);
    },
  };
}
