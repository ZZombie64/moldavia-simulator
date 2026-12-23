import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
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

/**
 * Le normali da tre float a tre byte: è la direzione di una faccia, un centesimo di grado non si vede, ed è un terzo
 * del peso. Il resto del file resta com'è.
 */
function slim(glb: Buffer) {
  const jsonLen = glb.readUInt32LE(12);
  const j = JSON.parse(glb.toString('utf8', 20, 20 + jsonLen)) as {
    accessors: { bufferView?: number; byteOffset?: number; componentType: number; count: number }[];
    bufferViews: {
      byteOffset?: number;
      byteLength: number;
      byteStride?: number;
      target?: number;
    }[];
    buffers: { byteLength: number }[];
    meshes?: { primitives: { attributes: Record<string, number> }[] }[];
    extensionsUsed?: string[];
  };
  const bin = glb.subarray(20 + jsonLen + 8);
  const uses = new Map<number, number>();
  for (const a of j.accessors)
    if (a.bufferView !== undefined) uses.set(a.bufferView, (uses.get(a.bufferView) ?? 0) + 1);
  const views = j.bufferViews.map((v) =>
    bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength),
  );
  for (const m of j.meshes ?? [])
    for (const p of m.primitives) {
      const a = j.accessors[p.attributes.NORMAL ?? -1] as
        ((typeof j.accessors)[0] & { normalized?: boolean }) | undefined;
      if (a?.bufferView === undefined || a.componentType !== 5126) continue;
      const v = j.bufferViews[a.bufferView]!;
      if (uses.get(a.bufferView) !== 1 || a.byteOffset || v.byteStride) continue;
      const src = views[a.bufferView]!;
      const out = Buffer.alloc(a.count * 4);
      for (let i = 0; i < a.count; i++)
        for (let k = 0; k < 3; k++)
          out.writeInt8(Math.round(src.readFloatLE((i * 3 + k) * 4) * 127), i * 4 + k);
      views[a.bufferView] = out;
      v.byteStride = 4;
      a.componentType = 5120;
      a.normalized = true;
    }
  let at = 0;
  const parts: Buffer[] = [];
  j.bufferViews.forEach((v, i) => {
    const b = views[i]!;
    v.byteOffset = at;
    v.byteLength = b.length;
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
    load(id) {
      if (id !== `\0${ID}`) return;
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
