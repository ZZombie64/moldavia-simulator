import { defineAssets } from '../../kit';

// Il palazzo 19 (docs/persone-nuove.md, «Palazzo 19 rifatto»): la scala a chiocciola attorno al vano
// dell'ascensore e l'ascensore sovietico, in Blender (blender/ascensore/ascensore.py). Tutti con l'origine
// sull'asse del vano, a terra del piano, il davanti (+x) verso il pianerottolo. Li mette world/city/stairwell.ts
// (scala, rete, porte) e world/elevator.ts (la cabina che si muove).

export const PALAZZO19 = defineAssets([
  {
    id: 'scala-chiocciola',
    name: 'Scala a chiocciola, un piano: sedici gradini attorno al vano dell’ascensore',
    cat: 'palazzo',
    build: (k) => k.model('scala-chiocciola'),
  },
  {
    id: 'ascensore-vano',
    name: 'La gabbia di ferro e rete dell’ascensore, un piano, col portale e la soglia',
    cat: 'palazzo',
    build: (k) => k.model('ascensore-vano'),
  },
  {
    // pezzi anta-s1, anta-s2, anta-d1, anta-d2 (perno sul loro cardine: a libro), spia e arrivo (le due luci), punto
    // tasto: il tasto di chiamata
    id: 'ascensore-porta',
    name: 'La porta a libro dell’ascensore, col vetro retinato e il tasto di chiamata',
    cat: 'palazzo',
    build: (k) => k.model('ascensore-porta'),
  },
  {
    // pezzo soffietto (la porta a pieghe: si chiude e si apre scalandola in z), acceso0…8 (il tasto premuto), piano0…8
    // (il numero sopra la porta), cavi (lunghi un metro: si allungano in y), punti tasto0…tasto8
    id: 'ascensore-cabina',
    name: 'La cabina dell’ascensore: finto legno, specchio crepato, corrimano e pulsantiera',
    cat: 'palazzo',
    build: (k) => k.model('ascensore-cabina'),
  },
  {
    // pezzo cavi, come quello della cabina
    id: 'ascensore-contrappeso',
    name: 'Il contrappeso dell’ascensore: pani di ghisa nel telaio',
    cat: 'palazzo',
    build: (k) => k.model('ascensore-contrappeso'),
  },
]);
