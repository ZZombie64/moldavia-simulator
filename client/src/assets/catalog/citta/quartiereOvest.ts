import { defineAssets, type AssetDef } from '../../kit';

// L'arredo dei cortili, metà ovest (Phil, 22 dicembre). Tutto in Blender (blender/citta/quartiere_ovest.py); dove sta
// lo decide world/city/quartiere-ovest.ts. Davanti +x, origine a terra.

const model = (id: string, name: string, cat: AssetDef['cat']): AssetDef => ({
  id,
  name,
  cat,
  build: (k) => k.model(id),
});

export const QUARTIERE_OVEST = defineAssets([
  // aperta davanti: larga 3,8 lungo z, fonda 2,3
  model('tettoia-nonne', 'Tettoia delle nonne, con le panche e il tappeto', 'cortile'),
  // lunga 3,2 lungo z, larga 1,4
  model('aiuola-copertoni', 'Aiuola recintata coi copertoni dipinti', 'cortile'),
  model('cigno-copertone', 'Cigno ritagliato da un copertone, coi gerani', 'cortile'),
  // lungo 2,74 lungo z
  model('tavolo-pingpong', 'Tavolo da ping-pong di cemento', 'cortile'),
  // lunghe 5,2 lungo z
  model('sbarre-ginnastica', 'Sbarre, parallele e spalliera', 'cortile'),
  // larga 3 lungo z, fonda 2; la porta verso +x
  model('voliera', 'Voliera coi pappagalli e un gallo', 'cortile'),
  model('orso-cemento', 'Orso di cemento con la fisarmonica', 'cortile'),
  {
    ...model('auto-telo', 'Macchina ferma sotto il telo', 'strada'),
    slots: { telo: [0.42, 0.45, 0.36] },
  },
  // lunga 2,9 lungo z: il ceppo da una parte, la cassetta dall'altra
  model('griglia-bidone', 'Griglia fatta con mezzo bidone, con gli spiedini', 'cortile'),
]);
