import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

// Garage della banda, strada e cortili.

export const LEAVES: RGB[] = [
  [0.2, 0.34, 0.14],
  [0.25, 0.38, 0.16],
  [0.3, 0.36, 0.13],
  [0.18, 0.3, 0.16],
];

export const ESTERNI = defineAssets([
  // ---------------- garage ----------------
  {
    id: 'banco-lavoro',
    name: 'Banco da lavoro con morsa',
    cat: 'garage',
    build(k) {
      const w = C.darkWood;
      k.block(-0.35, 0.35, 0.85, 0.92, -0.9, 0.9, w, { solid: true });
      for (const x of [-0.3, 0.3])
        for (const z of [-0.85, 0.85]) k.block(x - 0.04, x + 0.04, 0, 0.85, z - 0.04, z + 0.04, w);
      k.block(-0.3, 0.3, 0.2, 0.24, -0.85, 0.85, w);
      // morsa, cassetta degli attrezzi, chiave inglese, barattolo di viti
      k.block(0.2, 0.36, 0.92, 1.05, 0.55, 0.75, C.metal);
      k.cyl(0.4, 1.0, 0.65, 0.012, 0.2, C.chrome, { rot: [0, 0, Math.PI / 2] });
      k.block(-0.2, 0.05, 0.92, 1.08, -0.7, -0.25, [0.7, 0.2, 0.15]);
      k.block(-0.05, 0.02, 1.08, 1.15, -0.5, -0.45, C.black);
      k.block(0.0, 0.25, 0.92, 0.94, 0.0, 0.05, C.chrome, { rot: [0, 0.4, 0] });
      k.post(-0.15, 0.92, 0.3, 0.06, 0.12, [0.75, 0.8, 0.8]);
      k.anchor('piano', 0, 0.92, 0.1);
    },
  },
  {
    id: 'scaffale',
    name: 'Scaffale di metallo',
    cat: 'garage',
    build(k) {
      for (const x of [-0.2, 0.2])
        for (const z of [-0.5, 0.5])
          k.block(x - 0.02, x + 0.02, 0, 1.9, z - 0.02, z + 0.02, C.metal);
      for (let s = 0; s < 4; s++)
        k.block(-0.22, 0.22, 0.2 + s * 0.55, 0.23 + s * 0.55, -0.52, 0.52, C.metal, {
          solid: s === 0,
        });
      // roba sopra: barattoli, scatole, un faro di ricambio
      k.block(-0.15, 0.15, 0.23, 0.45, -0.4, -0.05, [0.62, 0.5, 0.32]);
      k.post(0, 0.78, 0.25, 0.08, 0.18, [0.6, 0.25, 0.15]);
      k.post(0, 0.78, 0.0, 0.08, 0.18, [0.3, 0.45, 0.3]);
      k.block(-0.12, 0.12, 1.33, 1.5, -0.3, 0.3, [0.55, 0.45, 0.3]);
      k.blob(0, 1.92, 0.2, 0.1, 0.1, 0.06, C.chrome);
    },
  },
  {
    id: 'divano-sfondato',
    name: 'Divano sfondato',
    cat: 'garage',
    slots: { stoffa: [0.35, 0.3, 0.2] },
    build(k) {
      const s = k.c.stoffa!;
      k.block(-0.45, 0.45, 0, 0.35, -1.0, 1.0, s, { solid: true });
      k.block(-0.45, -0.2, 0.35, 0.9, -1.0, 1.0, s, { rot: [0, 0, 0.08] });
      for (const z of [-0.92, 0.92]) k.block(-0.45, 0.45, 0.35, 0.6, z - 0.08, z + 0.08, s);
      // un cuscino che manca, la molla che esce, la toppa
      k.blob(0.05, 0.37, -0.45, 0.32, 0.06, 0.42, s);
      k.torus(0.05, 0.4, 0.4, 0.06, C.metal, { rot: [Math.PI / 2, 0, 0] });
      k.block(-0.3, -0.18, 0.55, 0.75, 0.2, 0.45, [0.55, 0.45, 0.2], {
        layer: 'decal',
        rot: [0, 0, 0.08],
      });
    },
  },
  {
    id: 'gomme',
    name: 'Pila di gomme',
    cat: 'garage',
    build(k) {
      const n = 3 + Math.floor(k.rnd() * 3);
      for (let i = 0; i < n; i++) {
        const x = (k.rnd() - 0.5) * 0.08,
          z = (k.rnd() - 0.5) * 0.08,
          y = i * 0.21;
        k.post(x, y, z, 0.33, 0.2, C.black, { solid: i === 0 });
        k.post(x, y + 0.002, z, 0.17, 0.2, [0.22, 0.22, 0.22], { layer: 'decal' });
      }
      k.anchor('sopra', 0, n * 0.21, 0);
    },
  },
  {
    id: 'tanica',
    name: 'Tanica',
    cat: 'garage',
    slots: { colore: [0.25, 0.35, 0.2] },
    build(k) {
      k.block(-0.08, 0.08, 0, 0.45, -0.17, 0.17, k.c.colore!);
      k.block(-0.02, 0.02, 0.45, 0.52, -0.1, 0.1, k.c.colore!);
      k.post(0, 0.45, 0.12, 0.03, 0.06, C.metal);
      k.block(
        0.08,
        0.085,
        0.1,
        0.35,
        -0.12,
        0.12,
        [k.c.colore![0] * 0.7, k.c.colore![1] * 0.7, k.c.colore![2] * 0.7],
        {
          layer: 'decal',
        },
      );
    },
  },
  {
    id: 'materasso',
    name: 'Materasso con coperta militare',
    cat: 'garage',
    build(k) {
      k.block(-0.95, 0.95, 0, 0.16, -0.42, 0.42, [0.85, 0.82, 0.72]);
      for (let i = 0; i < 6; i++)
        k.block(-0.8 + i * 0.32, -0.72 + i * 0.32, 0.16, 0.165, -0.42, 0.42, [0.45, 0.55, 0.75], {
          layer: 'decal',
        });
      k.blob(0.2, 0.2, 0.05, 0.6, 0.07, 0.4, [0.3, 0.32, 0.22]);
      k.blob(-0.7, 0.21, 0, 0.18, 0.07, 0.28, C.linen);
    },
  },
  {
    id: 'radio',
    name: 'Radio',
    cat: 'garage',
    slots: { legno: C.wood },
    build(k) {
      k.block(-0.1, 0.1, 0, 0.22, -0.18, 0.18, k.c.legno!);
      k.block(0.1, 0.105, 0.04, 0.18, -0.15, 0.02, [0.75, 0.68, 0.5], { layer: 'decal' });
      k.block(0.1, 0.106, 0.13, 0.17, 0.05, 0.15, [0.9, 0.8, 0.5], { layer: 'glow' });
      for (const z of [0.07, 0.13]) k.blob(0.11, 0.07, z, 0.02, 0.025, 0.025, C.black);
      k.cyl(-0.05, 0.4, 0.1, 0.006, 0.4, C.chrome, { rot: [0.3, 0, 0] });
    },
  },

  // ---------------- strada e cortile ----------------
  {
    id: 'albero',
    name: 'Albero',
    cat: 'strada',
    // in Blender (blender/albero/). "a-caso" sceglie una specie e la gira: prende dal generatore gli stessi
    // numeri di prima (stesso ordine del vecchio city.ts), così il resto della città non si sposta
    variants: ['a-caso', 'tondo', 'pioppo', 'tiglio', 'betulla', 'salice', 'spoglio'],
    build(k) {
      if (k.variant !== 'a-caso') return k.model('albero');
      k.pick(LEAVES);
      const r = k.rnd();
      const poplar = r < 0.3;
      const h = k.rnd();
      if (poplar) for (let i = 0; i < 8; i++) k.rnd();
      else {
        const n = 4 + Math.floor(k.rnd() * 3);
        for (let i = 0; i < n * 6; i++) k.rnd();
      }
      const kind = poplar
        ? 'pioppo'
        : r < 0.62
          ? 'tondo'
          : r < 0.8
            ? 'tiglio'
            : r < 0.9
              ? 'betulla'
              : r < 0.96
                ? 'spoglio'
                : 'salice';
      k.include('albero', 0, 0, 0, h * Math.PI * 2, { variant: kind });
    },
  },
  {
    id: 'cestino',
    name: 'Cestino dei rifiuti',
    cat: 'strada',
    // fatto in Blender (blender/cestino/); il secchio di ferro è un pezzo a parte (tag "secchio"), col perno sul palo
    variants: ['cemento', 'ferro', 'bruciato', 'traboccante'],
    build: (k) => k.model('cestino'),
  },
  {
    id: 'panchina',
    name: 'Panchina',
    cat: 'strada',
    slots: { assi: [0.35, 0.5, 0.3] },
    // in Blender (blender/panchina/); le assi prendono il colore «assi»
    variants: ['sana', 'asse-mancante', 'cemento', 'ribaltata'],
    build: (k) => k.model('panchina'),
  },
  {
    id: 'cassonetto',
    name: 'Cassonetto',
    cat: 'strada',
    slots: { colore: [0.3, 0.38, 0.3] },
    // in Blender (blender/cassonetto/); il coperchio è un pezzo a parte (tag "coperchio") col perno sulla cerniera
    variants: ['chiuso', 'aperto', 'bruciato', 'senza-ruota'],
    build: (k) => k.model('cassonetto'),
  },
  {
    id: 'cabina-telefono',
    name: 'Cabina del telefono',
    cat: 'strada',
    // in Blender (blender/citta/citta.py): telaio rosso a riquadri, telefono a gettoni dentro, lampadina
    variants: ['sana', 'senza-cornetta', 'vetri-rotti'],
    build: (k) => k.model('cabina-telefono'),
  },
  // arredo di strada della mappa nuova (docs/mappa/modelli.md, righe B), in Blender (blender/citta/citta.py).
  // In città li mette world/city/arredo.ts
  {
    id: 'piazzola-rifiuti',
    name: 'Piazzola dei cassonetti',
    cat: 'strada',
    // 5×2, aperta verso +x: i cassonetti ci vanno dentro a parte
    variants: ['muretto', 'rete'],
    build: (k) => k.model('piazzola-rifiuti'),
  },
  {
    id: 'mucchio-rifiuti',
    name: 'Mucchio di immondizia',
    cat: 'strada',
    variants: ['sacchi', 'cartoni', 'misto'],
    build(k) {
      k.model('mucchio-rifiuti');
      // basso ma pieno: ci si nasconde accucciati (docs/mappa/modelli.md, «Nascondigli e urti»)
      k.collider(0.1, 0.3, 0, 2.1, 0.6, 1.7);
    },
  },
  {
    id: 'edicola',
    name: 'Edicola dei giornali',
    cat: 'strada',
    variants: ['aperta', 'chiusa'],
    build(k) {
      k.model('edicola');
      if (k.variant === 'aperta') k.light(1.4, 1.8, 0, [1.0, 0.72, 0.38], 0.8, 5);
    },
  },
  {
    id: 'colonna-manifesti',
    name: 'Colonna dei manifesti',
    cat: 'strada',
    build: (k) => k.model('colonna-manifesti'),
  },
  {
    id: 'semaforo',
    name: 'Semaforo',
    cat: 'strada',
    // le luci verso +x; il giallo resta acceso (lampeggiare lo deciderà il gioco), l'altro è spento e girato
    variants: ['giallo', 'spento-girato'],
    build: (k) => k.model('semaforo'),
  },
  {
    id: 'cassetta-frutta',
    name: 'Cassetta di frutta',
    cat: 'mercato',
    variants: ['pomodori', 'angurie', 'uva', 'peperoni'],
    build(k) {
      const w = C.lightWood;
      k.block(-0.25, 0.25, 0, 0.04, -0.35, 0.35, w);
      for (const z of [-0.33, 0.33]) k.block(-0.25, 0.25, 0, 0.22, z - 0.02, z + 0.02, w);
      for (const x of [-0.23, 0.23]) k.block(x - 0.02, x + 0.02, 0.08, 0.2, -0.35, 0.35, w);
      const fruit: Record<string, [RGB, number]> = {
        pomodori: [[0.8, 0.15, 0.1], 0.06],
        angurie: [[0.2, 0.4, 0.15], 0.17],
        uva: [[0.4, 0.2, 0.4], 0.05],
        peperoni: [[0.9, 0.55, 0.1], 0.07],
      };
      const [col, r] = fruit[k.variant] ?? fruit.pomodori!;
      for (let x = -0.2 + r; x <= 0.2 - r + 1e-6; x += r * 2)
        for (let z = -0.3 + r; z <= 0.3 - r + 1e-6; z += r * 2)
          k.blob(
            x,
            0.18 + r * 0.6,
            z,
            r,
            r * (k.variant === 'angurie' ? 0.85 : 1),
            r * (k.variant === 'angurie' ? 1.3 : 1),
            col,
          );
    },
  },

  // ---------------- mappa nuova: recinti, strade e pezzi dei negozi (in Blender, docs/mappa/modelli.md) ----------------
  // i pezzi lunghi (steccato, cancello, muro, tubi, cordolo, ponticello) corrono lungo z, come la ringhiera, e si
  // mettono uno dopo l'altro; quelli da appendere ai negozi hanno il retro a x 0 (contro il muro), il davanti
  // verso +x e l'origine in basso
  {
    id: 'steccato',
    name: 'Steccato (2 m)',
    cat: 'cortile',
    variants: ['intero', 'storto', 'assi-mancanti'],
    build: (k) => k.model('steccato'),
  },
  {
    id: 'cancello',
    name: 'Cancello',
    cat: 'cortile',
    // l'anta è un pezzo (tag "anta") col perno sul cardine; pedonale 1 m, carraio 3 m
    variants: ['pedonale', 'carraio', 'scardinato'],
    build: (k) => k.model('cancello'),
  },
  {
    id: 'muro-cemento',
    name: 'Muro di cemento a pannelli (3 m)',
    cat: 'cortile',
    // rotto: col buco per passarci, le scatole d'urto lo lasciano libero
    variants: ['intero', 'scritto', 'rotto'],
    build: (k) => k.model('muro-cemento'),
  },
  {
    id: 'ponticello',
    name: 'Ponticello sul fosso',
    cat: 'strada',
    // strada: 12 m sul fosso (lungo z), 8 di carreggiata; passerella di assi da 6 m per chi va a piedi
    variants: ['strada', 'passerella'],
    build: (k) => k.model('ponticello'),
  },
  {
    id: 'tubi-calore',
    name: 'Tubi del riscaldamento',
    cat: 'strada',
    // pezzi da 6 m; l'arco è da 12 m e passa a 5 m sopra la strada
    variants: ['dritto', 'angolo', 'arco', 'rotto'],
    build: (k) => k.model('tubi-calore'),
  },
  {
    id: 'cordolo',
    name: 'Cordolo (2 m)',
    cat: 'strada',
    variants: ['sano', 'rotto', 'interrato'],
    build: (k) => k.model('cordolo'),
  },
  {
    id: 'insegna-negozio',
    name: 'Insegna del negozio, col disegno',
    cat: 'strada',
    variants: [
      'pane',
      'chiave',
      'forbici',
      'croce',
      'pesce',
      'gomma',
      'boccale',
      'busta',
      'bilancia',
    ],
    build: (k) => k.model('insegna-negozio'),
  },
  {
    id: 'serranda-negozio',
    name: 'Serranda giù',
    cat: 'strada',
    variants: ['sana', 'ammaccata', 'scritta'],
    build: (k) => k.model('serranda-negozio'),
  },
  {
    id: 'vetrina-negozio',
    name: 'Vetrina del negozio',
    cat: 'strada',
    variants: ['piena', 'vuota', 'rotta'],
    build: (k) => k.model('vetrina-negozio'),
  },
]);
