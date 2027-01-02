// Cosa vedono gli agenti (client/src/npc/militia/eyes.ts): buio e lampioni, fari spenti, chi cambia mezzo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { createEyes } from '../../client/src/npc/militia/eyes.js';
type Deps = Parameters<typeof createEyes>[0];
type Squad = Parameters<typeof createEyes>[1];
type Patrols = Parameters<typeof createEyes>[2];
type Eyes = ReturnType<typeof createEyes>;
type Sim = Parameters<Eyes['recognise']>[0];

interface Who {
  id: string;
  /** quanto davanti all'agente (guarda verso -z) */
  ahead: number;
  aside?: number;
  on?: 'auto' | 'moto';
  dark?: boolean;
  speed?: number;
}

/** un campo aperto: un agente in (0,0), la banda davanti */
function field({ lamp = false, raid = false } = {}) {
  let all: Who[] = [];
  const clock = { clock: 0 };
  const deps = {
    phys: { blocked: () => false },
    nav: { outdoor: () => true },
    seeThrough: () => undefined,
    raid: () => raid,
    lamps: () => (lamp ? [{ pos: new THREE.Vector3(0, 6, -10), range: 22 }] : []),
    players: () =>
      all.map((w) => ({ id: w.id, role: 'forte', pos: [w.aside ?? 0, 0, -w.ahead], yaw: 0 })),
  } as unknown as Deps;
  const squad = {
    caught: new Set(),
    sims: new Map(),
    st: clock,
    tracks: new Map(),
    rideOf: (id: string | null) => {
      const w = all.find((q) => q.id === id);
      return w?.on
        ? {
            key: w.on,
            pos: new THREE.Vector3(w.aside ?? 0, 0, -w.ahead),
            speed: w.speed ?? 10,
            top: 1,
            occupants: [w.id],
            dark: w.dark,
          }
        : null;
    },
  } as unknown as Squad;
  const eyes = createEyes(deps, squad, { cars: new Map() } as unknown as Patrols);
  const sim = (over: object = {}) =>
    ({
      id: 'm0',
      pos: new THREE.Vector3(),
      yaw: 0,
      mode: 'search',
      seat: null,
      chasing: null,
      doubt: null,
      crew: { drive: null },
      ...over,
    }) as unknown as Sim;
  return {
    sim,
    put: (...w: Who[]) => void (all = w),
    /** secondi per riconoscere qualcuno (Infinity: mai, in quattro secondi), e chi */
    time(s: Sim) {
      for (let t = 0; t < 4; t += 0.05) {
        clock.clock += 0.05;
        const p = eyes.recognise(s, 0.05);
        if (p) return { t, id: p.id };
      }
      return { t: Infinity, id: '' };
    },
  };
}

/** in macchina, dietro a qualcuno che era sull'auto */
const behind = (key: string, lost = 0) => ({
  seat: 0,
  chasing: 'a',
  mode: 'chase',
  crew: { drive: { why: 'chase', quarry: { key, lost } } },
});

test('al buio si è un’ombra, sotto un lampione in vetrina', () => {
  // di lato: fuori dal fascio della torcia
  const where = { id: 'a', ahead: 9, aside: 7 };
  const [dark, lit] = [field(), field({ lamp: true })];
  for (const f of [dark, lit]) f.put(where);
  assert.equal(dark.time(dark.sim()).t, Infinity);
  assert.ok(lit.time(lit.sim()).t < 3);
});

test('a fari spenti si sparisce molto prima', () => {
  const f = field();
  const far = { id: 'a', ahead: 50, on: 'auto' as const };
  f.put(far);
  assert.equal(f.time(f.sim(behind('auto'))).t, 0, 'coi fari accesi gli stanno dietro');
  f.put({ ...far, dark: true });
  assert.equal(f.time(f.sim(behind('auto'))).t, Infinity);
});

test('cercano l’auto: chi l’ha lasciata senza farsi vedere guadagna tempo, chi è visto scendere no', () => {
  const f = field();
  f.put({ id: 'a', ahead: 6 });
  const hidden = f.time(f.sim(behind('auto', 5))).t;
  assert.ok(hidden > 0.5, `riconosciuto in ${hidden}`);
  assert.equal(f.time(f.sim(behind('auto', 0))).t, 0);
  f.put({ id: 'a', ahead: 20, on: 'moto' });
  assert.ok(f.time(f.sim(behind('auto', 5))).t > 0.5, 'su un altro mezzo');
});

test('chi insegue non si distrae con uno più vicino, e nella fuga dalla banca non ci pensa su', () => {
  const f = field();
  f.put({ id: 'a', ahead: 8 }, { id: 'b', ahead: 7 });
  assert.deepEqual(f.time(f.sim({ chasing: 'a', mode: 'chase' })), { t: 0, id: 'a' });
  const bank = field({ raid: true });
  bank.put({ id: 'a', ahead: 8 });
  assert.equal(bank.time(bank.sim()).t, 0);
});
