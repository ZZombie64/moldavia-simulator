import { defineAssets } from '../../kit';

// Il palazzo col ballatoio (docs/design.md, «Tipi di scala»), rifatto il 30 dicembre, in Blender:
// blender/scale/casa_ballatoio.py. Pezzi da ripetere per piano (2,8 m) e per campata (3,6 m, stirata di poco). Li monta
// world/city/ballatoio.ts. Origine sul filo della facciata, al calpestio; davanti è +x.

export const SCALA_BALLATOIO = defineAssets([
  {
    // urti: soletta e ringhiera
    id: 'ballatoio',
    name: 'Ballatoio, una campata: soletta, trave e ringhiera verde con quello che ci tiene la gente',
    cat: 'palazzo',
    variants: ['vuoto', 'panni', 'piante', 'roba', 'toppa'],
    build: (k) => k.model('ballatoio'),
  },
  {
    id: 'ballatoio-testa',
    name: 'Ballatoio: la ringhiera che lo chiude in fondo',
    cat: 'palazzo',
    build: (k) => k.model('ballatoio-testa'),
  },
  {
    id: 'ballatoio-pilastro',
    name: 'Ballatoio: un piano di pilastro, calce sopra e smalto verde sotto',
    cat: 'palazzo',
    variants: ['terra', 'piano'],
    build: (k) => k.model('ballatoio-pilastro'),
  },
  {
    // colori muro e fascia; il vetro (z ±0,6, y 0,85–2,15) lo mette il gioco
    id: 'ballatoio-facciata',
    name: 'Ballatoio: il muro di una campata, con la finestra e la grata',
    cat: 'palazzo',
    variants: ['terra', 'raggi', 'cucina', 'tenda', 'cartone'],
    slots: { muro: [0.72, 0.58, 0.34], fascia: [0.36, 0.25, 0.18] },
    build: (k) => k.model('ballatoio-facciata'),
  },
  {
    id: 'ballatoio-portale',
    name: 'Ballatoio: le spalle della nicchia con le porte di casa, e la lampada',
    cat: 'palazzo',
    build: (k) => k.model('ballatoio-portale'),
  },
  {
    id: 'ballatoio-tettoia',
    name: 'Ballatoio: una campata di tettoia di lamiera rattoppata',
    cat: 'palazzo',
    build: (k) => k.model('ballatoio-tettoia'),
  },
  {
    // un piano della torre sulla testata: origine nell'angolo fra testata e facciata, x 0–2,7 verso fuori, due rampe verso
    // −z col pianerottolo di mezzo, davanti (z 0–1,4) il pianerottolo del piano. Urti: rampe lisce, pianerottoli,
    // ringhiere
    id: 'scala-esterna',
    name: 'Torre della scala esterna, un piano: due rampe, traforo di cemento, lampada',
    cat: 'palazzo',
    variants: ['terra', 'piano', 'cima'],
    build: (k) => k.model('scala-esterna'),
  },
  {
    // piano: 7 × 2,8, faccia su x 0 (porta a z -1,8 col pezzo porta, finestrella della cucina con le sbarre);
    // testata: dall'angolo davanti (origine) verso -x per 8 m, faccia su z 0; tetto: una casa di tetto a
    // padiglione, origine in cima ai muri sul filo della facciata, sporge 1,6 sopra il ballatoio; tetto-testata:
    // la falda di testa, dal colmo a 4 m dentro fino alla gronda oltre la testata (z 0)
    id: 'facciata-ballatoio',
    name: 'Palazzo basso col ballatoio: facciata, testata e tetto a padiglione',
    cat: 'palazzo',
    variants: ['piano', 'testata', 'tetto', 'tetto-testata'],
    build: (k) => k.model('facciata-ballatoio'),
  },
]);
