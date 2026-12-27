import { C, defineAssets, type AssetDef } from '../../kit';

// I mobili delle stanze a tema (blender/tema/tema.py): chi in casa ci distilla, ci coltiva, ci sviluppa le foto… Li mette
// world/apartments/temi.ts. Davanti = +x, schiena al muro verso -x, larghezza lungo z; quelli «da parete» hanno la loro altezza.

/** un mobile fatto in Blender; `solid` = ingombro [x, z, altezza] su cui si sbatte */
const thing = (
  id: string,
  name: string,
  cat: AssetDef['cat'],
  solid?: [number, number, number],
): AssetDef => ({
  id,
  name,
  cat,
  slots: { legno: C.wood },
  build(k) {
    k.model(id);
    if (solid) k.collider(0, solid[2] / 2, 0, solid[0], solid[2], solid[1]);
  },
});

export const TEMA = defineAssets([
  thing(
    'banco-mosto',
    'Banco del mosto coi guanti di gomma sui vasi',
    'cucina',
    [0.46, 1.15, 0.95],
  ),
  thing(
    'cassa-bottiglie',
    'Casse di bottiglie di samogon, una sull’altra',
    'cucina',
    [0.36, 0.48, 0.55],
  ),
  thing('banco-piantine', 'Semenzaio nei cartoni del latte, col neon', 'cucina', [0.4, 1.2, 1.5]),
  thing(
    'vasca-pomodori',
    'Vasca da bagno coi pomodori legati alle canne',
    'soggiorno',
    [0.5, 1.14, 0.5],
  ),
  thing(
    'banco-oscura',
    'Banco della camera oscura: ingranditore e bacinelle',
    'camera',
    [0.56, 1.2, 0.8],
  ),
  thing('filo-foto', 'Fotografie ad asciugare sul filo (da parete)', 'camera'),
  thing('panca-pesi', 'Panca col bilanciere e i dischi spaiati', 'camera', [1.05, 1.3, 0.5]),
  thing('spalliera', 'Spalliera svedese con una stecca rotta', 'camera', [0.12, 0.96, 2.2]),
  thing(
    'manubri',
    'Manubri coi barattoli pieni di cemento, sullo scaffale',
    'camera',
    [0.32, 0.88, 0.6],
  ),
  thing('banco-radio', 'Banco del radioamatore', 'camera', [0.56, 1.2, 0.9]),
  thing('mappa-antenne', 'Mappa del mondo coi collegamenti radio (da parete)', 'camera'),
  thing('gabbia-piccioni', 'Gabbie dei piccioni viaggiatori', 'soggiorno', [0.48, 1.16, 1.44]),
  thing('sacchi-mangime', 'Sacchi di grano per i piccioni', 'soggiorno', [0.34, 0.72, 0.42]),
  thing(
    'batteria-musica',
    'Batteria messa insieme alla casa della cultura',
    'soggiorno',
    [0.95, 1.2, 0.75],
  ),
  thing('amplificatore', 'Amplificatore con la chitarra elettrica', 'soggiorno', [0.4, 0.85, 0.64]),
  thing('cartoni-uova', 'Cartoni delle uova al muro contro il rumore (da parete)', 'soggiorno'),
]);
