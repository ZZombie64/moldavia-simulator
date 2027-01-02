import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { before, test } from 'node:test';
import { MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { slim } from '../../client/modelli';

// I modelli alleggeriti per il browser (client/modelli.ts) devono restare gli stessi: ogni triangolo dell'originale
// c'è ancora, nello stesso punto, girato uguale e dello stesso colore. TUTTI=1 li guarda tutti.

const DIR = new URL('../../blender/', import.meta.url);
const all = readdirSync(DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) =>
    readdirSync(new URL(`${d.name}/`, DIR))
      .filter((f) => f.endsWith('.glb'))
      .map((f) => `${d.name}/${f}`),
  );
const SOME =
  /\/(pupazzo-base|nave-crociera|persona-nonna|coperta-borse|moto-sidecar|bottino-samovar)\.glb$/;
const files = all.filter((f) => process.env.TUTTI || SOME.test(f));

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function open(b: Uint8Array) {
  const { scene } = await loader.parseAsync(new Uint8Array(b).buffer, '');
  scene.updateMatrixWorld(true);
  const out: THREE.Mesh[] = [];
  scene.traverse((o) => o instanceof THREE.Mesh && out.push(o));
  return out;
}

/** un triangolo per riga: centro e verso nel mondo, colore e ossa medi */
function triangles(m: THREE.Mesh) {
  const { position, normal, color, skinIndex, skinWeight } = m.geometry.attributes;
  const idx = m.geometry.index;
  const n = (idx ?? position!).count;
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  const rows: number[][] = [];
  for (let t = 0; t < n; t += 3) {
    const v = [0, 1, 2].map((k) => (idx ? idx.getX(t + k) : t + k));
    v.forEach((i, k) => p[k]!.fromBufferAttribute(position!, i).applyMatrix4(m.matrixWorld));
    const mean = (a: typeof position, k: number) =>
      a ? v.reduce((s, i) => s + a.getComponent(i, k), 0) / 3 : 0;
    const face = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    const bone = v.reduce(
      (s, i) =>
        s +
        [0, 1, 2, 3].reduce(
          (w, k) =>
            w + (skinIndex ? skinIndex.getComponent(i, k) * skinWeight!.getComponent(i, k) : 0),
          0,
        ),
      0,
    );
    rows.push([
      ...p[0].clone().add(p[1]).add(p[2]).divideScalar(3).toArray(),
      ...[0, 1, 2].map((k) => mean(normal, k)),
      ...[0, 1, 2].map((k) => mean(color, k)),
      bone,
      ...face.toArray(),
      // quanto è sottile
      face.length() /
        Math.max(1e-9, p[0].distanceTo(p[1]), p[1].distanceTo(p[2]), p[2].distanceTo(p[0])),
    ]);
  }
  return rows;
}

const CELL = 0.002;
const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
function same(a: number[], b: number[]) {
  const near = (from: number, to: number, slack: number) =>
    a.slice(from, to).every((v, i) => Math.abs(v - b[from + i]!) <= slack);
  return (
    near(0, 3, 0.0003) &&
    near(3, 6, 0.012) &&
    near(6, 9, 0.006) &&
    near(9, 10, 0.001) &&
    // una scheggia più sottile di mezzo millimetro può anche girarsi: non si vede
    (a[13]! < 0.0005 || a.slice(10, 13).reduce((s, v, i) => s + v * b[10 + i]!, 0) > 0)
  );
}

before(async () => {
  await MeshoptEncoder.ready;
});

for (const f of files)
  test(`alleggerito ma uguale: ${f}`, async () => {
    const raw = readFileSync(new URL(f, DIR));
    const light = slim(raw);
    if (SOME.test(f)) assert.ok(light.length < raw.length / 2, 'pesa meno della metà');
    const [a, b] = [await open(raw), await open(light)];
    assert.deepEqual(
      b.map((m) => m.name),
      a.map((m) => m.name),
    );
    // chi unisce più pezzi (pupazzo.ts) li vuole tutti fatti allo stesso modo
    const kinds = new Set(b.map((m) => m.geometry.attributes.normal?.array.constructor.name));
    assert.equal(kinds.size, 1, `normali miste: ${[...kinds]}`);
    a.forEach((m, i) => {
      const was = triangles(m),
        now = triangles(b[i]!);
      assert.equal(now.length, was.length, `${m.name}: triangoli`);
      const grid = new Map<string, number[][]>();
      for (const t of now) {
        const k = key(
          ...(t.slice(0, 3).map((v) => Math.floor(v / CELL)) as [number, number, number]),
        );
        grid.get(k)?.push(t) ?? grid.set(k, [t]);
      }
      const lost = was.filter((t) => {
        const c = t.slice(0, 3).map((v) => v / CELL);
        // solo le caselle vicine davvero: il triangolo si sposta meno di un terzo di casella
        const around = c.map((v) => [...new Set([Math.floor(v - 0.32), Math.floor(v + 0.32)])]);
        for (const x of around[0]!)
          for (const y of around[1]!)
            for (const z of around[2]!)
              if (grid.get(key(x, y, z))?.some((o) => same(t, o))) return false;
        return true;
      });
      assert.equal(
        lost.length,
        0,
        `${m.name}: persi ${lost.length} su ${was.length}, es. ${lost[0]}`,
      );
    });
  });
