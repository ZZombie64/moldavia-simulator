// L'inventario nuovo (Phil, 1 gennaio: «quando fai troppi upgrade diventa piccolo»): le borse sulla coperta ci stanno tutte,
// non si coprono e restano grandi anche con tutto comprato; i modelli di Blender hanno le misure della fisica.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ROLES, type Role } from '@game/shared';
import { BAGS, BAG_ROOM, type BagLook } from '../../client/src/assets/catalog/oggetti/borse.js';
import { layBags } from '../../client/src/items/bagLayout.js';

const file = (path: string) => new URL(`../../${path}`, import.meta.url);
const LOOKS = Object.keys(BAGS) as BagLook[];
const LEVELS = [0, 1, 2, 3, 4];

/** come containersFor in client/src/items/inventory.ts, che senza browser non si carica */
function looksFor(role: Role | null, bag: number): BagLook[] {
  const list: BagLook[] = ['tasca', 'tasca', 'tasca-interna'];
  if (bag === 1) list.push('sacco');
  if (bag >= 2) list.push('borsone');
  if (bag >= 3) list.push('sacchetto');
  if (bag >= 4) list.push('carrello');
  if (bag >= 1 && role === 'forte') list.push('zaino');
  if (bag >= 1 && role === 'scassinatore') list.push('astuccio');
  return list;
}

/** quanto deve allontanarsi la videocamera: più è grande, più le borse si vedono piccole */
const scale = ({ w, d }: { w: number; d: number }) => Math.max(w / 1.75, d);

/** l'ingombro di una borsa: la misura interna e quello che sporge */
const area = (k: BagLook, { x, z }: { x: number; z: number }) => {
  const { w, d } = BAGS[k];
  const [left, right, back, front] = BAG_ROOM[k];
  return {
    x0: x - w / 2 - left,
    x1: x + w / 2 + right,
    z0: z - d / 2 - back,
    z1: z + d / 2 + front,
  };
};

for (const bag of LEVELS)
  for (const role of [null, ...ROLES])
    test(`borse di livello ${bag}, ${role ?? 'senza ruolo'}: ognuna al suo posto sulla coperta`, () => {
      const looks = looksFor(role, bag);
      const laid = layBags(looks);
      assert.equal(laid.spots.length, looks.length);
      for (const n of [laid.w, laid.d, ...laid.spots.flatMap((s) => [s.x, s.z])])
        assert.ok(Number.isFinite(n), `coordinata non finita: ${n}`);
      const areas = looks.map((k, i) => area(k, laid.spots[i]!));
      const e = 1e-6;
      areas.forEach((a, i) => {
        assert.ok(
          a.x0 >= -laid.w / 2 - e &&
            a.x1 <= laid.w / 2 + e &&
            a.z0 >= -laid.d / 2 - e &&
            a.z1 <= laid.d / 2 + e,
          `${looks[i]} esce dalla coperta`,
        );
        areas.slice(i + 1).forEach((b, j) => {
          const apart =
            a.x1 <= b.x0 + e || b.x1 <= a.x0 + e || a.z1 <= b.z0 + e || b.z1 <= a.z0 + e;
          assert.ok(apart, `${looks[i]} e ${looks[i + 1 + j]} si coprono`);
        });
      });
      assert.deepEqual(layBags(looks), laid, 'stessa roba, posti diversi');
    });

test('con tutto comprato le borse non tornano piccole', () => {
  for (const role of [null, ...ROLES]) {
    const some = scale(layBags(looksFor(role, 3)));
    const all = scale(layBags(looksFor(role, 4)));
    // misurate il 1 gennaio: col massimo 1,21 al peggio (il Forte, con lo zaino)
    assert.ok(all <= some * 1.15, `${role}: ${all.toFixed(2)} contro ${some.toFixed(2)}`);
    assert.ok(all <= 1.25, `${role}: ${all.toFixed(2)}`);
  }
});

test('gli elenchi di questa prova sono quelli di containersFor', () => {
  const src = readFileSync(file('client/src/items/inventory.ts'), 'utf8');
  const body = src.slice(src.indexOf('export function containersFor'), src.indexOf('spillChance'));
  assert.deepEqual(
    [...body.matchAll(/if \((.*)\)|look: '([\w-]+)'/g)].map((m) => m[1] ?? m[2]),
    [
      ...['tasca', 'tasca', 'tasca-interna'],
      ...['bag === 1', 'sacco'],
      ...['bag >= 2', 'borsone'],
      ...['bag >= 3', 'sacchetto'],
      ...['bag >= 4', 'carrello'],
      ...["bag >= 1 && role === 'forte'", 'zaino'],
      ...["bag >= 1 && role === 'scassinatore'", 'astuccio'],
    ],
  );
});

test('i modelli di Blender hanno le misure della fisica', () => {
  const py = readFileSync(file('blender/borse/borse.py'), 'utf8');
  const table = /^MISURE = \{([\s\S]*?)^\}/m.exec(py)?.[1] ?? '';
  const sizes = Object.fromEntries(
    [...table.matchAll(/'([\w-]+)': \(([^)]+)\)/g)].map((m) => {
      const [w, d, h] = m[2]!.split(',').map(Number);
      return [m[1], { w, d, h }];
    }),
  );
  assert.deepEqual(sizes, { ...BAGS });
});

test('c’è il modello di ogni borsa, e la coperta', () => {
  for (const id of [...LOOKS.map((k) => `borsa-${k}`), 'coperta-borse'])
    assert.ok(existsSync(file(`blender/${id}/${id}.glb`)), `manca ${id}.glb`);
});
