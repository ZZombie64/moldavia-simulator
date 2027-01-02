import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { MeshoptEncoder } from 'meshoptimizer';
import type { Plugin } from 'vite';

// I modelli di Blender per il browser. In sviluppo si leggono uno per uno; nel gioco pubblicato stanno in pochi
// pacchi compressi (da soli sono 700 file e 90 MB). Ogni modello finisce sempre nello stesso pacco, scelto dal
// nome: cambiandone uno, chi ha già giocato riscarica solo quello. Li apre src/assets/modelFiles.ts.

const ID = 'virtual:modelli';
const PACKS = 12;
const DIR = fileURLToPath(new URL('../blender/', import.meta.url));

/** nome del file senza estensione → percorso */
function find() {
  const out = new Map<string, string>();
  for (const d of readdirSync(DIR, { withFileTypes: true }))
    if (d.isDirectory())
      for (const f of readdirSync(DIR + d.name))
        if (f.endsWith('.glb'))
          out.set(f.slice(0, -4), `${DIR}${d.name}/${f}`.replaceAll('\\', '/'));
  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : 1)));
}

const pad4 = (n: number) => (n + 3) & ~3;

/** quanto si può spostare un vertice nel gioco pubblicato, in metri: un ottavo di millimetro */
const SLACK = 0.000125;
const MESHOPT = 'EXT_meshopt_compression';

interface View {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
  target?: number;
  extensions?: Record<string, object>;
}
interface Accessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  count: number;
  normalized?: boolean;
  sparse?: object;
}
interface Gltf {
  accessors: Accessor[];
  bufferViews: View[];
  buffers: { byteLength: number }[];
  nodes?: { mesh?: number; scale?: number[]; matrix?: number[] }[];
  meshes?: {
    primitives: {
      attributes: Record<string, number>;
      indices?: number;
      mode?: number;
      targets?: object[];
    }[];
  }[];
  extensionsUsed?: string[];
  extensionsRequired?: string[];
}

const FLOAT = 5126,
  U16 = 5123,
  U32 = 5125;

/** sette cifre binarie buone per canale: la differenza è meno di un gradino di colore sullo schermo */
function roundColors(c: Uint16Array) {
  for (let i = 0; i < c.length; i++) {
    const step = 1 << Math.max(0, 25 - Math.clz32(c[i]!));
    c[i] = Math.min(65535, Math.round(c[i]! / step) * step);
  }
}

/**
 * Il modello alleggerito per il browser. Vertici e triangoli si rimettono in un ordine che si comprime bene
 * (meshoptimizer, lo apre il caricatore di Three.js) e si arrotonda quello che non si vede: posizioni (SLACK), normali
 * a un byte, colori. Quello che non riconosce lo lascia com'è.
 */
export function slim(glb: Uint8Array) {
  const src = Buffer.from(glb.buffer, glb.byteOffset, glb.byteLength);
  const jsonLen = src.readUInt32LE(12);
  const j = JSON.parse(src.toString('utf8', 20, 20 + jsonLen)) as Gltf;
  const bin = src.subarray(20 + jsonLen + 8);
  const views = j.bufferViews.map((v): Uint8Array =>
    bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength),
  );
  const uses = new Map<number, number>();
  for (const a of j.accessors)
    if (a.bufferView !== undefined) uses.set(a.bufferView, (uses.get(a.bufferView) ?? 0) + 1);
  const shared = new Map<number, number>();
  for (const m of j.meshes ?? [])
    for (const p of m.primitives)
      for (const i of Object.values(p.attributes)) shared.set(i, (shared.get(i) ?? 0) + 1);
  // pezzi fatti uguali (i guanti) usano lo stesso elenco di triangoli: riordinandoli a ognuno serve il suo
  const taken = new Set<number>();
  for (const m of j.meshes ?? [])
    for (const p of m.primitives) {
      if (p.indices === undefined) continue;
      const a = j.accessors[p.indices]!;
      if (taken.has(p.indices) && a.bufferView !== undefined) {
        j.bufferViews.push({ ...j.bufferViews[a.bufferView]! });
        views.push(views[a.bufferView]!);
        p.indices = j.accessors.push({ ...a, bufferView: views.length - 1 }) - 1;
        uses.set(views.length - 1, 1);
      }
      taken.add(p.indices);
      shared.set(p.indices, 1);
    }
  /** un dato tutto suo, in fila e senza salti: si può riscrivere */
  const plain = (i: number) => {
    const a = j.accessors[i]!;
    return (
      a.bufferView !== undefined &&
      shared.get(i) === 1 &&
      uses.get(a.bufferView) === 1 &&
      !a.byteOffset &&
      !a.sparse &&
      j.bufferViews[a.bufferView]!.byteStride === undefined
    );
  };
  const put = (a: Accessor, data: Uint8Array, stride: number, mode: string, filter?: string) => {
    const v = j.bufferViews[a.bufferView!]!;
    const packed = MeshoptEncoder.encodeGltfBuffer(data, a.count, stride, mode);
    views[a.bufferView!] = packed;
    v.byteLength = a.count * stride;
    if (mode === 'ATTRIBUTES') v.byteStride = stride;
    v.extensions = {
      [MESHOPT]: {
        buffer: 0,
        byteLength: packed.length,
        byteStride: stride,
        count: a.count,
        mode,
        filter,
      },
    };
  };
  let packed = false;
  j.meshes?.forEach((m, mi) => {
    const scale = Math.max(
      1,
      ...(j.nodes ?? [])
        .filter((n) => n.mesh === mi)
        .flatMap((n) => [...(n.scale ?? []), ...(n.matrix ?? []).slice(0, 11)].map(Math.abs)),
    );
    for (const p of m.primitives) {
      const ids = Object.values(p.attributes);
      if (p.indices === undefined || (p.mode ?? 4) !== 4 || p.targets) continue;
      if (![...ids, p.indices].every(plain)) continue;
      const ia = j.accessors[p.indices]!;
      if (ia.componentType !== U16 && ia.componentType !== U32) continue;
      const ib = new Uint8Array(views[ia.bufferView!]!).buffer;
      const index = Uint32Array.from(
        ia.componentType === U32 ? new Uint32Array(ib) : new Uint16Array(ib),
      );
      const before = j.accessors[ids[0]!]!.count;
      const [to, count] = MeshoptEncoder.reorderMesh(index, true, true);
      for (const [name, i] of Object.entries(p.attributes)) {
        const a = j.accessors[i]!;
        const old = views[a.bufferView!]!;
        const stride = old.length / before;
        const data = new Uint8Array(count * stride);
        for (let v = 0; v < before; v++)
          if (to[v]! < count) data.set(old.subarray(v * stride, (v + 1) * stride), to[v]! * stride);
        a.count = count;
        if (name === 'POSITION' && a.componentType === FLOAT) {
          const pos = new Float32Array(data.buffer);
          const far = pos.reduce((x, y) => Math.max(x, Math.abs(y)), 0) * scale;
          // sotto il metro la finezza del filtro non cambia più
          const bits = Math.min(24, Math.ceil(Math.log2(Math.max(1, far) / SLACK)));
          const exp = MeshoptEncoder.encodeFilterExp(pos, count, stride, bits, 'SharedComponent');
          put(a, exp, stride, 'ATTRIBUTES', 'EXPONENTIAL');
        } else if (name === 'NORMAL' && a.componentType === FLOAT) {
          const n = new Float32Array(data.buffer);
          const out = new Int8Array(count * 4);
          for (let v = 0; v < count; v++)
            for (let k = 0; k < 3; k++) out[v * 4 + k] = Math.round(n[v * 3 + k]! * 127);
          a.componentType = 5120;
          a.normalized = true;
          put(a, new Uint8Array(out.buffer), 4, 'ATTRIBUTES');
        } else {
          if (name === 'COLOR_0' && a.componentType === U16)
            roundColors(new Uint16Array(data.buffer));
          put(a, data, stride, 'ATTRIBUTES');
        }
      }
      ia.componentType = count > 65535 ? U32 : U16;
      const tri = count > 65535 ? index : Uint16Array.from(index);
      put(ia, new Uint8Array(tri.buffer), tri.BYTES_PER_ELEMENT, 'TRIANGLES');
      packed = true;
    }
  });
  if (packed) {
    j.extensionsUsed = [...(j.extensionsUsed ?? []), MESHOPT];
    j.extensionsRequired = [...(j.extensionsRequired ?? []), MESHOPT];
  }
  let at = 0;
  const parts: Uint8Array[] = [];
  j.bufferViews.forEach((v, i) => {
    const b = views[i]!;
    const ext = v.extensions?.[MESHOPT];
    if (ext) {
      Object.assign(ext, { byteOffset: at });
      v.byteOffset = 0;
    } else v.byteOffset = at;
    parts.push(b, Buffer.alloc(pad4(b.length) - b.length));
    at += pad4(b.length);
  });
  if (j.buffers[0]) j.buffers[0].byteLength = at;
  const text = Buffer.from(JSON.stringify(j));
  const json = Buffer.concat([text, Buffer.alloc(pad4(text.length) - text.length, 0x20)]);
  const head = Buffer.alloc(20);
  head.write('glTF');
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + json.length + at, 8);
  head.writeUInt32LE(json.length, 12);
  head.write('JSON', 16);
  const mid = Buffer.alloc(8);
  mid.writeUInt32LE(at, 0);
  mid.write('BIN\0', 4);
  return Buffer.concat([head, json, mid, ...parts]);
}

/** pacco: lunghezza dell'indice, indice JSON [nome, byte][], poi i file in fila; tutto compresso */
function pack(files: [string, string][]) {
  const data = files.map(([name, path]) => [name, slim(readFileSync(path))] as const);
  const text = Buffer.from(JSON.stringify(data.map(([name, b]) => [name, b.length])));
  const len = Buffer.alloc(4);
  len.writeUInt32LE(text.length);
  return gzipSync(Buffer.concat([len, text, ...data.map(([, b]) => b)]), { level: 9 });
}

export function modelli(): Plugin {
  let build = false;
  return {
    name: 'modelli',
    configResolved(c) {
      build = c.command === 'build';
    },
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    async load(id) {
      if (id !== `\0${ID}`) return;
      await MeshoptEncoder.ready;
      const all = find();
      if (!build) {
        const files = Object.fromEntries([...all].map(([n, p]) => [n, `/@fs/${p}`]));
        return `export const files = ${JSON.stringify(files)}; export const packs = [];`;
      }
      const groups: [string, string][][] = Array.from({ length: PACKS }, () => []);
      for (const f of all) {
        let h = 0;
        for (const ch of f[0]) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
        groups[h % PACKS]!.push(f);
      }
      const packs = groups
        .filter((g) => g.length)
        .map((g, i) => {
          const source = pack(g);
          const ref = this.emitFile({ type: 'asset', name: `modelli-${i}.pak`, source });
          return `{ url: import.meta.ROLLUP_FILE_URL_${ref}, size: ${source.length} }`;
        });
      return `export const files = {}; export const packs = [${packs.join(', ')}];`;
    },
    // un modello rigenerato si vede subito, senza riavviare
    handleHotUpdate({ file, server }) {
      if (file.endsWith('.glb')) server.hot.send({ type: 'full-reload' });
    },
    configureServer(server) {
      server.watcher.add(DIR);
      const fresh = (file: string) => {
        if (!file.endsWith('.glb')) return;
        const m = server.moduleGraph.getModuleById(`\0${ID}`);
        if (m) server.moduleGraph.invalidateModule(m);
        server.hot.send({ type: 'full-reload' });
      };
      server.watcher.on('add', fresh);
      server.watcher.on('unlink', fresh);
    },
  };
}
