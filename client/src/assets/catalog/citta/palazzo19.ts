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
    name: 'La rete attorno al vano dell’ascensore, un piano',
    cat: 'palazzo',
    build: (k) => k.model('ascensore-vano'),
  },
  {
    // pezzi anta-s e anta-d (perno sul cardine), punto tasto: il tasto di chiamata
    id: 'ascensore-porta',
    name: 'Le porte a battente dell’ascensore, con il tasto di chiamata',
    cat: 'palazzo',
    build: (k) => k.model('ascensore-porta'),
  },
  {
    // pezzo soffietto (la porta a pieghe: si chiude e si apre scalandola in z), punti tasto0…tasto8
    id: 'ascensore-cabina',
    name: 'La cabina dell’ascensore, stretta, con la porta a soffietto e la pulsantiera',
    cat: 'palazzo',
    build: (k) => k.model('ascensore-cabina'),
  },
]);
