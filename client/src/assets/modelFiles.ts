import { files, packs } from 'virtual:modelli';

// I byte dei modelli di Blender, per nome del file: dai pacchi compressi nel gioco pubblicato, uno per uno in sviluppo
// (chi li prepara: client/modelli.ts).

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

/** nome → byte; si scarica una volta sola, poi chi l'ha letto lo lascia andare */
let all: Promise<Map<string, ArrayBuffer>> | undefined;
const load = () =>
  (all ??= (async () => {
    const one = async ([name, url]: [string, string]): Promise<[string, ArrayBuffer]> => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      return [name, await res.arrayBuffer()];
    };
    const parts = await Promise.all([
      Promise.all(Object.entries(files).map(one)),
      ...packs.map((p) => open(p.url)),
    ]);
    return new Map(parts.flat());
  })());

const PUPAZZO = 'pupazzo-base';
/** il pupazzo ha le ossa e il suo caricatore (pupazzo.ts) */
export async function pupazzoFile() {
  const m = await load();
  const b = m.get(PUPAZZO);
  if (!b) throw new Error('modello del pupazzo non trovato');
  return b;
}
export async function modelFiles() {
  return [...(await load())].filter(([name]) => name !== PUPAZZO);
}
