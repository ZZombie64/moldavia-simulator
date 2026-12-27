/// <reference path="../../client/src/vite-env.d.ts" />
/// <reference types="vite/client" />
// Il banco dei mezzi della banda (auto.test.ts): la macchina vera (client/src/vehicles/car.ts), coi suoi modelli, su una
// spianata; al volante c'è chi prova, coi tasti di sempre. Niente grafica né suoni.
import { readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { type CarParts, type CarState, type PlayerState, NO_PARTS } from '@game/shared';
import { createPhysics } from '../../client/src/world/physics.js';

/** quello che il gioco chiede al browser, per finta */
const listeners = new Map<string, ((e: unknown) => void)[]>();
/** una pagina che dice di sì a tutto: nessuno qui la guarda */
const page: unknown = new Proxy(function () {}, {
  get: (_, k) =>
    k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : page,
  apply: () => page,
  construct: () => page as object,
  set: () => true,
});
Object.assign(globalThis, {
  document: page,
  window: globalThis,
  location: {
    search: '',
    href: 'http://prova/',
    origin: 'http://prova',
    host: 'prova',
    protocol: 'http:',
  },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  addEventListener: (t: string, f: (e: unknown) => void) =>
    listeners.set(t, [...(listeners.get(t) ?? []), f]),
  removeEventListener: () => {},
});
const key = (t: 'keydown' | 'keyup', code: string) => {
  for (const f of listeners.get(t) ?? []) f({ code, repeat: false });
};

const BLENDER = new URL('../../blender/', import.meta.url);
/** i modelli di Blender, per nome: li legge il caricatore del gioco (client/src/assets/modelFiles.ts) */
const files = Object.fromEntries(
  readdirSync(BLENDER, { recursive: true })
    .map((f) => String(f).replaceAll('\\', '/'))
    .filter((f) => f.endsWith('.glb'))
    .map((f) => [f.split('/').pop()!.replace('.glb', ''), new URL(f, BLENDER).href]),
);
globalThis.fetch = (async (url: string) =>
  new Response(readFileSync(new URL(url)))) as unknown as typeof fetch;
// i suoni e gli altri file che sono di Vite qui non servono: al loro posto il nome
registerHooks({
  load: (url, ctx, next) =>
    url === 'virtual:modelli'
      ? {
          format: 'module',
          source: `export const files = ${JSON.stringify(files)}, packs = []`,
          shortCircuit: true,
        }
      : /\.(mp3|ogg|wav|png|jpg|webp|woff2)(\?.*)?$/.test(url)
        ? { format: 'module', source: "export default ''", shortCircuit: true }
        : next(url, ctx),
});
const { loadModels } = await import('../../client/src/assets/blender.js');
const { loadPupazzo } = await import('../../client/src/assets/pupazzo.js');
await Promise.all([loadModels(), loadPupazzo()]);
const { createGangCar } = await import('../../client/src/vehicles/car.js');

export const DT = 1 / 60;
export const kmh = (v: number) => v * 3.6;

export async function bench(parts: CarParts = NO_PARTS, role = 'scassinatore') {
  const phys = await createPhysics();
  const { world } = phys;
  world.timestep = DT;
  phys.box(0, -0.5, 0, 2000, 0.5, 2000);
  const car = createGangCar(new THREE.Scene(), phys);
  car.setParts(parts);
  car.attach('io', () => {});
  const me = { id: 'io', name: 'Io', role, pos: [0, 0, 0], yaw: 0 } as unknown as PlayerState;
  const state = {
    seats: ['io', ...Array<null>(car.spec.seats.length - 1).fill(null)],
    pos: [0, 0.62, 0],
    rot: [0, 0, 0, 1],
    vel: [0, 0, 0],
    throttle: 0,
    steer: 0,
    horn: false,
  } as unknown as CarState;
  // prima ci compare, poi ci si siede
  const { body } = car.debug;
  body.setTranslation({ x: 0, y: 0.62, z: 0 }, true);
  body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
  car.apply(state, [me]);
  car.controls = true;
  const down = new Set<string>();
  /** tiene giù solo questi tasti */
  const hold = (...codes: string[]) => {
    for (const c of [...down]) if (!codes.includes(c)) (down.delete(c), key('keyup', c));
    for (const c of codes) if (!down.has(c)) (down.add(c), key('keydown', c));
  };
  /** passi fatti, e quando si è cambiato marcia l'ultima volta (s) */
  let steps = 0;
  let shifted = -9;
  const step = () => {
    steps++;
    car.preStep(DT);
    world.step();
  };
  const tilt = () => {
    const s = new THREE.Vector3(0, 0, 1).applyQuaternion(car.quaternion);
    return Math.asin(Math.max(-1, Math.min(1, s.y)));
  };
  return {
    car,
    phys,
    world,
    me,
    state,
    hold,
    step,
    /** quanto è piegata di lato (rad) */
    tilt,
    run(secs: number, each?: (t: number) => void) {
      for (let i = 0; i < Math.round(secs / DT); i++) {
        step();
        each?.(i * DT);
      }
    },
    /** cambia marcia quando il motore è alto di giri, come farebbe uno bravo */
    shiftUp(at: number, wait = 0) {
      if (steps * DT < shifted + wait) return;
      if (car.gear < 1 || (car.gear < car.spec.gears.length && car.rpm > at)) {
        key('keydown', 'KeyX');
        key('keyup', 'KeyX');
        shifted = steps * DT;
      }
    },
    tap(code: string) {
      key('keydown', code);
      key('keyup', code);
    },
  };
}
