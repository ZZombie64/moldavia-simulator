import { ITEMS, type ItemKind } from '@game/shared';
import type { RGB } from '../../../render/clay';
import { defineAssets, type Shape } from '../../kit';

// Il bottino: un modellino paffuto per ogni oggetto, colori pieni (devono leggersi sotto il VHS).
// Origine alla base. Varianti di tappeto e pelliccia: in-mano (arrotolato, piegata) e in-posto
// (appeso, sulla gruccia). items/itemModels.ts li ingrandisce se sono piccoli.

type V = [number, number, number];
type Part = [shape: Shape, color: RGB, pos: V, scale: V, rot?: V, lit?: boolean];

const BOX: Shape = 'box';
const TOR: Shape = 'ring';
const B = (c: RGB, p: V, s: V, r?: V): Part => [BOX, c, p, s, r];
const S = (c: RGB, p: V, s: V): Part => ['sphere', c, p, s];
const C = (c: RGB, p: V, s: V, r?: V): Part => ['cyl', c, p, s, r];

const BLACK: RGB = [0.07, 0.07, 0.08];
const SILVER: RGB = [0.62, 0.63, 0.62];
const GOLD: RGB = [0.85, 0.66, 0.2];
const WHITE: RGB = [0.92, 0.9, 0.86];
const RED: RGB = [0.78, 0.1, 0.08];

/** Le parti di ogni oggetto, con l'origine alla base. */
function parts(kind: ItemKind, inPlace: boolean): Part[] {
  const c = ITEMS[kind].color;
  switch (kind) {
    case 'orologio':
      return [
        [TOR, [0.35, 0.22, 0.12], [0, 0.02, 0], [0.05, 0.05, 0.08], [Math.PI / 2, 0, 0]],
        C(GOLD, [0, 0.03, 0], [0.03, 0.015, 0.03]),
        C(WHITE, [0, 0.04, 0], [0.025, 0.005, 0.025]),
      ];
    case 'anello':
      return [
        [TOR, GOLD, [0, 0.03, 0], [0.022, 0.022, 0.03]],
        S([0.7, 0.15, 0.2], [0, 0.055, 0], [0.012, 0.012, 0.012]),
      ];
    case 'banconote':
      return [
        B(c, [0, 0.03, 0], [0.16, 0.06, 0.08]),
        B([0.75, 0.3, 0.25], [0, 0.03, 0], [0.02, 0.065, 0.085]),
      ];
    case 'calzino':
      return [
        C(c, [0, 0.12, 0], [0.05, 0.22, 0.05]),
        S(c, [0, 0.03, 0.05], [0.055, 0.045, 0.09]),
        S([0.6, 0.15, 0.12], [0, 0.22, 0], [0.052, 0.02, 0.052]),
      ];
    case 'videocassetta':
      return [
        B(c, [0, 0.013, 0], [0.19, 0.025, 0.105]),
        B(WHITE, [0, 0.027, 0.01], [0.12, 0.003, 0.05]),
      ];
    case 'walkman':
      return [
        B(c, [0, 0.02, 0], [0.14, 0.035, 0.1]),
        B(SILVER, [0, 0.04, 0], [0.1, 0.005, 0.06]),
        C(BLACK, [0.05, 0.04, -0.03], [0.012, 0.01, 0.012]),
      ];
    case 'macchinaFoto':
      return [
        B(c, [0, 0.05, 0], [0.14, 0.09, 0.06]),
        C(BLACK, [0, 0.05, 0.05], [0.035, 0.05, 0.035], [Math.PI / 2, 0, 0]),
        C(SILVER, [0, 0.05, 0.078], [0.025, 0.005, 0.025], [Math.PI / 2, 0, 0]),
        B(SILVER, [0.04, 0.1, 0], [0.03, 0.02, 0.03]),
      ];
    case 'cognac':
      return [
        C(c, [0, 0.11, 0], [0.04, 0.22, 0.04]),
        C(c, [0, 0.25, 0], [0.015, 0.08, 0.015]),
        B([0.85, 0.75, 0.45], [0, 0.1, 0.04], [0.05, 0.06, 0.005]),
      ];
    case 'vodka':
      // bottiglia alta di vetro chiaro (plastilina chiara: il vetro vero, cotto nella casa, verrebbe scuro),
      // spalle tonde, tappo rosso, etichetta bianca con la fascia rossa. Nessun marchio
      return [
        C(c, [0, 0.105, 0], [0.034, 0.21, 0.034]),
        S(c, [0, 0.21, 0], [0.034, 0.028, 0.034]),
        C(c, [0, 0.24, 0], [0.012, 0.05, 0.012]),
        C(RED, [0, 0.275, 0], [0.015, 0.03, 0.015]),
        B(WHITE, [0, 0.1, 0.033], [0.048, 0.075, 0.006]),
        B(RED, [0, 0.115, 0.036], [0.044, 0.013, 0.004]),
        B([0.55, 0.45, 0.2], [0, 0.082, 0.036], [0.028, 0.006, 0.004]),
      ];
    case 'cetriolini':
      return [
        C([0.75, 0.82, 0.7], [0, 0.08, 0], [0.055, 0.16, 0.055]),
        C(c, [0, 0.08, 0], [0.045, 0.14, 0.045]),
        C(GOLD, [0, 0.17, 0], [0.058, 0.02, 0.058]),
      ];
    case 'telefono':
      return [
        B(c, [0, 0.04, 0], [0.18, 0.08, 0.2]),
        C(WHITE, [0, 0.085, 0.03], [0.06, 0.01, 0.06]),
        C(c, [0, 0.1, -0.05], [0.025, 0.2, 0.025], [0, 0, Math.PI / 2]),
        S(c, [-0.09, 0.1, -0.05], [0.035, 0.03, 0.04]),
        S(c, [0.09, 0.1, -0.05], [0.035, 0.03, 0.04]),
      ];
    case 'cellulare':
      // in piedi: il mattone nero, l'antenna, lo schermino verde che si accende e la tastiera
      return [
        B(c, [0, 0.11, 0], [0.065, 0.22, 0.04]),
        C(BLACK, [0.02, 0.27, -0.005], [0.006, 0.1, 0.006]),
        S(BLACK, [0.02, 0.32, -0.005], [0.01, 0.01, 0.01]),
        B([0.25, 0.25, 0.26], [0, 0.17, 0.021], [0.05, 0.035, 0.004]),
        [BOX, [0.45, 0.75, 0.35], [0, 0.17, 0.024], [0.042, 0.026, 0.003], undefined, true],
        B([0.55, 0.55, 0.55], [0, 0.085, 0.021], [0.05, 0.09, 0.004]),
        B(BLACK, [0, 0.125, 0.024], [0.05, 0.003, 0.003]),
        B(BLACK, [0, 0.1, 0.024], [0.05, 0.003, 0.003]),
        B(BLACK, [0, 0.075, 0.024], [0.05, 0.003, 0.003]),
        B(BLACK, [0, 0.05, 0.024], [0.05, 0.003, 0.003]),
        B(BLACK, [-0.008, 0.087, 0.024], [0.003, 0.08, 0.003]),
        B(BLACK, [0.008, 0.087, 0.024], [0.003, 0.08, 0.003]),
      ];
    case 'cristalli':
      return [
        C(c, [0, 0.12, 0], [0.07, 0.24, 0.07]),
        C(c, [0, 0.26, 0], [0.09, 0.04, 0.09]),
        S(c, [0, 0.05, 0], [0.09, 0.06, 0.09]),
      ];
    case 'icona':
      return [
        B([0.3, 0.18, 0.1], [0, 0.18, 0], [0.24, 0.32, 0.03]),
        B(c, [0, 0.18, 0.016], [0.2, 0.28, 0.005]),
        S([0.85, 0.65, 0.5], [0, 0.22, 0.02], [0.04, 0.05, 0.01]),
        [TOR, GOLD, [0, 0.23, 0.02], [0.06, 0.06, 0.02]],
      ];
    case 'trapano':
      return [
        B(c, [0, 0.12, 0], [0.22, 0.08, 0.07]),
        B(c, [-0.06, 0.05, 0], [0.06, 0.12, 0.06]),
        C(SILVER, [0.15, 0.12, 0], [0.012, 0.12, 0.012], [0, 0, Math.PI / 2]),
      ];
    case 'radio':
      return [
        B(c, [0, 0.1, 0], [0.48, 0.2, 0.12]),
        C(SILVER, [-0.14, 0.1, 0.06], [0.07, 0.01, 0.07], [Math.PI / 2, 0, 0]),
        C(SILVER, [0.14, 0.1, 0.06], [0.07, 0.01, 0.07], [Math.PI / 2, 0, 0]),
        B(BLACK, [0, 0.12, 0.061], [0.12, 0.07, 0.005]),
        C(SILVER, [0, 0.23, 0], [0.01, 0.5, 0.01], [0, 0, Math.PI / 2]),
      ];
    case 'videoregistratore':
      return [
        B(c, [0, 0.045, 0], [0.42, 0.09, 0.3]),
        B(BLACK, [-0.06, 0.05, 0.151], [0.2, 0.025, 0.005]),
        [BOX, [0.3, 1, 0.4], [0.13, 0.05, 0.152], [0.06, 0.015, 0.005], undefined, true],
      ];
    case 'servizio':
      return [
        C(WHITE, [0, 0.01, 0], [0.13, 0.02, 0.13]),
        C(WHITE, [0, 0.03, 0], [0.12, 0.02, 0.12]),
        C(WHITE, [0, 0.05, 0], [0.11, 0.02, 0.11]),
        C([0.25, 0.35, 0.65], [0, 0.061, 0], [0.09, 0.002, 0.09]),
        S(WHITE, [0.12, 0.1, 0], [0.06, 0.07, 0.06]),
      ];
    case 'pelliccia':
      return inPlace
        ? [S(c, [0, 0.55, 0], [0.25, 0.5, 0.12]), S(c, [0, 1.0, 0], [0.2, 0.08, 0.08])]
        : [
            S(c, [0, 0.08, 0], [0.3, 0.09, 0.22]),
            S([0.5, 0.36, 0.25], [0.1, 0.13, 0.05], [0.12, 0.06, 0.1]),
          ];
    case 'samovar':
      return [
        C(c, [0, 0.03, 0], [0.12, 0.06, 0.12]),
        S(c, [0, 0.22, 0], [0.16, 0.2, 0.16]),
        C(c, [0, 0.42, 0], [0.05, 0.08, 0.05]),
        S(c, [0, 0.48, 0], [0.06, 0.03, 0.06]),
        C(BLACK, [0.17, 0.18, 0], [0.012, 0.08, 0.012], [0, 0, Math.PI / 2]),
        [TOR, BLACK, [-0.17, 0.26, 0], [0.05, 0.05, 0.04]],
      ];
    case 'collana':
      return [
        ...Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return S(
            i === 0 ? GOLD : c,
            [Math.cos(a) * 0.05, 0.012, Math.sin(a) * 0.04],
            [0.011, 0.011, 0.011],
          );
        }),
        S([0.5, 0.1, 0.15], [0.065, 0.014, 0], [0.016, 0.012, 0.014]),
      ];
    case 'rame':
      return [
        ...[-0.035, 0, 0.035].map((z) =>
          C(c, [0, 0.03, z], [0.016, 0.34, 0.016], [0, 0, Math.PI / 2]),
        ),
        C([0.85, 0.5, 0.28], [0.02, 0.058, 0.016], [0.016, 0.3, 0.016], [0, 0, Math.PI / 2]),
        B([0.3, 0.3, 0.3], [-0.06, 0.04, 0.006], [0.02, 0.075, 0.12]),
      ];
    // (queste sono di Blender)
    case 'termosifone':
    case 'pistolaVecchia':
    case 'fucileCaccia':
      return [];
    case 'televisore':
      return [
        B(c, [0, 0.26, 0], [0.62, 0.5, 0.5]),
        B([0.15, 0.17, 0.2], [-0.06, 0.27, 0.251], [0.42, 0.36, 0.01]),
        C(SILVER, [0.22, 0.32, 0.252], [0.03, 0.01, 0.03], [Math.PI / 2, 0, 0]),
        C(SILVER, [0.22, 0.2, 0.252], [0.03, 0.01, 0.03], [Math.PI / 2, 0, 0]),
        C(SILVER, [-0.08, 0.6, 0], [0.008, 0.35, 0.008], [0, 0, 0.6]),
        C(SILVER, [0.08, 0.6, 0], [0.008, 0.35, 0.008], [0, 0, -0.6]),
      ];
    case 'tappeto':
      return inPlace
        ? [
            B(c, [0, 0, 0], [1.6, 1.1, 0.03]),
            B([0.12, 0.1, 0.25], [0, 0, 0.012], [1.3, 0.8, 0.03]),
            B([0.85, 0.65, 0.3], [0, 0, 0.02], [0.5, 0.4, 0.03]),
            B([0.85, 0.65, 0.3], [0, 0.45, 0.02], [1.5, 0.05, 0.03]),
            B([0.85, 0.65, 0.3], [0, -0.45, 0.02], [1.5, 0.05, 0.03]),
          ]
        : [
            C(c, [0, 0.13, 0], [0.13, 1.5, 0.13], [0, 0, Math.PI / 2]),
            C([0.85, 0.65, 0.3], [0.76, 0.13, 0], [0.11, 0.02, 0.11], [0, 0, Math.PI / 2]),
            C([0.85, 0.65, 0.3], [-0.76, 0.13, 0], [0.11, 0.02, 0.11], [0, 0, Math.PI / 2]),
          ];
    // fatti solo in Blender (blender/bottino/bottino2.py): niente versione in codice
    case 'macchinaScrivere':
    case 'ferroStiro':
    case 'mangianastri':
    case 'medaglie':
    case 'fisarmonica':
    // e blender/bottino/bottino3.py
    case 'binocolo':
    case 'violino':
    case 'videogioco':
    case 'proiettore':
    case 'matrioska':
    // e blender/bottino/bottino4.py
    case 'radioSovietica':
    // e blender/bottino/bottino5.py
    case 'nai':
    case 'camiciaRicamata':
    case 'brocca':
    // gli attrezzi hanno i loro (attrezzi.ts)
    case 'attrezzo':
    case 'candeliere':
    case 'calice':
    case 'timbri':
    case 'cassettaSoldi':
    case 'batteria':
    case 'vinoBuono':
    case 'motoreAuto':
    case 'generatore':
    // la roba della cucina: blender/cucina/cucina.py
    case 'caviale':
    case 'tritacarne':
    case 'pentolaPressione':
    case 'regalo':
    case 'damigiana':
    case 'motocoltivatore':
    case 'motoSidecar':
    case 'trapanoCaveau':
    case 'trapanoVecchio':
    case 'cassaArmi':
    case 'pianteBanca':
    case 'sacchiCadaveri':
    case 'samovarOro':
    case 'cassaSigarette':
    case 'cassaVodka':
    case 'cassaVino':
    case 'maialeArrosto':
    case 'cognacNudo':
    case 'tanicaAlcol':
    case 'bustaPaga':
    case 'bussola':
    case 'timone':
      return [];
    // il salame di casa, appeso con lo spago: in codice (attrezzo è fatto in codice, k.model prende solo Blender)
    case 'salameCasa':
      return [
        C([0.55, 0.2, 0.16], [0, 0.05, 0], [0.05, 0.26, 0.05], [0, 0, Math.PI / 2]),
        C([0.86, 0.8, 0.7], [0, 0.05, 0], [0.052, 0.012, 0.052], [0, 0, Math.PI / 2]),
        C([0.86, 0.8, 0.7], [0.15, 0.05, 0], [0.006, 0.06, 0.006], [0, 0, Math.PI / 2]),
      ];
    // l'ufficio NAVI: il banco di memoria verde coi chip neri e i contatti dorati
    case 'ram': {
      const out: Part[] = [B(c, [0, 0.004, 0], [0.13, 0.006, 0.03])];
      for (let i = 0; i < 4; i++)
        out.push(B(BLACK, [-0.045 + i * 0.03, 0.009, 0.002], [0.02, 0.004, 0.018]));
      out.push(B(GOLD, [0, 0.0045, -0.0135], [0.12, 0.0065, 0.004]));
      return out;
    }
    // il server da armadio: scatola grigia scura, il frontale con le lucine e i dischi, le maniglie
    case 'server': {
      const out: Part[] = [
        B(c, [0, 0.11, 0], [0.48, 0.2, 0.62]),
        B([0.3, 0.3, 0.33], [0, 0.11, 0.312], [0.46, 0.18, 0.01]),
        B(SILVER, [-0.25, 0.11, 0.3], [0.025, 0.14, 0.04]),
        B(SILVER, [0.25, 0.11, 0.3], [0.025, 0.14, 0.04]),
      ];
      for (let i = 0; i < 4; i++)
        out.push(B([0.14, 0.14, 0.15], [-0.15 + i * 0.075, 0.08, 0.318], [0.06, 0.05, 0.006]));
      out.push([
        BOX,
        [0.3, 0.95, 0.35],
        [0.17, 0.16, 0.319],
        [0.015, 0.015, 0.005],
        undefined,
        true,
      ]);
      out.push([
        BOX,
        [0.95, 0.6, 0.15],
        [0.2, 0.16, 0.319],
        [0.015, 0.015, 0.005],
        undefined,
        true,
      ]);
      return out;
    }
  }
}

/** gli oggetti rifatti in Blender: il loro caso in `parts` resta, ma non si usa più */
const BLENDER = new Set<ItemKind>([
  // le case degli operai di Navi (blender/turni/turni.py)
  'cognacNudo',
  'bustaPaga',
  'pelliccia',
  'samovar',
  'walkman',
  'termosifone',
  // rifatti da blender/bottino/bottino.py
  'televisore',
  'radio',
  'videoregistratore',
  'telefono',
  'icona',
  'trapano',
  'macchinaFoto',
  'cristalli',
  'servizio',
  'tappeto',
  'orologio',
  'anello',
  'banconote',
  'calzino',
  'videocassetta',
  'cognac',
  'vodka',
  'cetriolini',
  'cellulare',
  'collana',
  'rame',
  // nuovi, da blender/bottino/bottino2.py
  'macchinaScrivere',
  'ferroStiro',
  'mangianastri',
  'medaglie',
  'fisarmonica',
  // e da blender/bottino/bottino3.py (Phil, 22 dicembre)
  'binocolo',
  'violino',
  'videogioco',
  'proiettore',
  'matrioska',
  // le armi dei civili armati, canna verso +x, da blender/bottino/armi_civili.py (Phil, 24 dicembre)
  'pistolaVecchia',
  'fucileCaccia',
  // la radio che suona nelle case, da blender/bottino/bottino4.py
  'radioSovietica',
  // la roba moldava, da blender/bottino/bottino5.py (anche la pelliccia, rifatta: Phil, 1 gennaio)
  'nai',
  'camiciaRicamata',
  'brocca',
  // la cucina, da blender/cucina/cucina.py (Phil, 17 dicembre)
  'caviale',
  'tritacarne',
  'pentolaPressione',
  // municipio, chiesa e mercato di Navi, da blender/navi/interni.py
  'candeliere',
  'calice',
  'timbri',
  'cassettaSoldi',
  // le piante della banca, da blender/banca/banca.py
  'pianteBanca',
  // attorno alle villette nuove, da blender/villette/annessi.py
  'batteria',
  'vinoBuono',
  'motoreAuto',
  'generatore',
]);
/**
 * fatti in Blender con un altro modello, e con quale variante: le buste del regalo sono il cuscino ricamato dei
 * padrini, il vino di casa la damigiana piena della cantina (villette.ts). Solo modelli di Blender: k.model non prende
 * quelli fatti in codice
 */
const MODEL: Partial<Record<ItemKind, [string, string]>> = {
  regalo: ['cuscino-regalo', 'pieno'],
  damigiana: ['damigiana', 'piena'],
  motocoltivatore: ['motocoltivatore', 'fermo'],
  motoSidecar: ['moto-sidecar', 'ferma'],
  trapanoCaveau: ['trapano-caveau', 'intero'],
  trapanoVecchio: ['trapano-vecchio', 'intero'],
  cassaArmi: ['cassa-munizioni', 'chiusa'],
  sacchiCadaveri: ['scatola-sacchi', 'intero'],
  samovarOro: ['samovar-oro', 'intero'],
  cassaSigarette: ['cassa-sigarette', 'chiusa'],
  cassaVodka: ['cassa-vodka', 'chiusa'],
  bussola: ['bussola', ''],
  timone: ['timone', ''],
  tanicaAlcol: ['tanica', ''],
  cassaVino: ['cassa-vino', ''],
  maialeArrosto: ['maiale-arrosto', ''],
};

export const BOTTINO = defineAssets(
  (Object.keys(ITEMS) as ItemKind[])
    .filter((kind) => kind !== 'attrezzo')
    .map((kind) => ({
      id: `bottino-${kind}`,
      name: ITEMS[kind].name,
      cat: 'bottino' as const,
      variants:
        kind === 'tappeto' || kind === 'pelliccia'
          ? ['in-mano', 'in-posto']
          : MODEL[kind]
            ? [MODEL[kind][1]]
            : undefined,
      build(k) {
        // questi sono fatti in Blender (blender/bottino-<oggetto>/), con le stesse misure di prima
        const other = MODEL[kind];
        if (other) return k.model(other[0]);
        if (BLENDER.has(kind)) return k.model(`bottino-${kind}`);
        for (const [shape, color, p, s, r, lit] of parts(kind, k.variant === 'in-posto'))
          k.part(shape, ...p, ...s, color, { rot: r, layer: lit ? 'glow' : 'clay' });
      },
    })),
);
