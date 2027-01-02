import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { files, packs } from 'virtual:modelli';

// I byte dei modelli di Blender, per nome del file: dai pacchi compressi nel gioco pubblicato, uno per uno in sviluppo
// (chi li prepara: client/modelli.ts).

/** legge anche i modelli alleggeriti dalla build */
export const gltfLoader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

const total = packs.reduce((s, p) => s + p.size, 0);
let got = 0;
let onProgress: (part: number) => void = () => {};
/** quanto è già arrivato, da 0 a 1 (in sviluppo non si chiama) */
export const watchModels = (f: (part: number) => void) => (onProgress = f);

async function open(url: string) {
  // una rete che cade per un attimo non deve lasciare fuori dal gioco
  for (let tries = 0; ; tries++) {
    const before = got;
    try {
      const res = await fetch(url);
      if (!res.ok || !res.body) throw new Error(`${url}: ${res.status}`);
      const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
        transform(chunk, out) {
          got += chunk.length;
          onProgress(Math.min(1, got / total));
          out.enqueue(chunk);
        },
      });
      const plain = res.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'));
      const buf = await new Response(plain).arrayBuffer();
      const head = new DataView(buf).getUint32(0, true);
      const index = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, head))) as [
        string,
        number,
      ][];
      let at = 4 + head;
      return index.map(([name, len]): [string, ArrayBuffer] => {
        at += len;
        return [name, buf.slice(at - len, at)];
      });
    } catch (err) {
      got = before;
      if (tries >= 2) throw err;
      await new Promise((r) => setTimeout(r, 800 * (tries + 1)));
    }
  }
}

type File = [string, ArrayBuffer];
/** un gruppo di modelli per scaricamento; si scarica una volta sola */
let groups: Promise<File[]>[] | undefined;
const load = () =>
  (groups ??= [
    ...Object.entries(files).map(async ([name, url]): Promise<File[]> => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      return [[name, await res.arrayBuffer()]];
    }),
    ...packs.map((p) => open(p.url)),
  ]);

/** Ogni modello appena arriva il suo pacco, così si preparano mentre gli altri si scaricano. */
export const eachModel = (use: (name: string, data: ArrayBuffer) => Promise<void>) =>
  Promise.all(
    load().map(async (g) => {
      for (const [name, data] of await g) if (name !== PUPAZZO) await use(name, data);
    }),
  );

const PUPAZZO = 'pupazzo-base';
/** il pupazzo ha le ossa e il suo caricatore (pupazzo.ts) */
export async function pupazzoFile() {
  for (const g of load()) {
    const b = (await g).find(([name]) => name === PUPAZZO);
    if (b) return b[1];
  }
  throw new Error('modello del pupazzo non trovato');
}
