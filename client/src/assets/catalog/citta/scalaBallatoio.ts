import { defineAssets } from '../../kit';

// Il palazzo col ballatoio (docs/design.md, «Tipi di scala»; docs/persone-nuove.md punto 9), in Blender:
// blender/scale/ballatoio.py. Pezzi da ripetere per piano (2,8 m) e per casa (7 m di facciata). Solo i modelli: nel
// gioco il palazzo lo monta Phil.

export const SCALA_BALLATOIO = defineAssets([
  {
    // lungo 7 (z da -3,5 a 3,5), profondo 1,4 (x da 0 a 1,4): origine sul filo della facciata, al piano di
    // calpestio; ringhiera verso +x. Punto porta: sulla facciata, a z -1,8 (dove facciata-ballatoio ha la porta).
    // Urti: soletta e ringhiera
    id: 'ballatoio',
    name: 'Ballatoio di una casa: soletta, ringhiera verde scrostata, mensole',
    cat: 'palazzo',
    variants: ['vuoto', 'panni', 'piante'],
    build: (k) => k.model('ballatoio'),
  },
  {
    // un piano di scala, due rampe dritte col pianerottolo: muro dietro (x < 0), larga 1,2, sale verso +z
    // dall'origine (a terra, all'attacco) fino a z 7,2 e 2,8 m (punto arrivo). Urti: rampe lisce, pianerottolo,
    // ringhiera
    id: 'scala-esterna',
    name: 'Scala esterna di cemento, un piano, con la ringhiera del ballatoio',
    cat: 'palazzo',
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
