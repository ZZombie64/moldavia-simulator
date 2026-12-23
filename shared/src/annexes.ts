import { hashSeed, mulberry32 } from './rng';
import { villaAway, villaId, villaKind, type ItemKind, type VillaType } from './items';

// Quello che si ruba attorno alle villette nuove senza entrare in casa (Phil, 23 dicembre; docs/mappa/villette/README.md):
// il garage del funzionario, la cantina di terra del vignaiolo (beci), l'officina del meccanico, il cantiere della casa da
// finire. Le prime tre hanno una porta loro da scassinare: aperta, il server la mette in `openDoors` con l'id
// «annesso<palazzo>», e la roba si prende come in un appartamento aperto. Il cantiere è all'aperto: nessuna porta.
// Valgono solo le notti in cui la villetta è aperta (openVillas).

export type AnnexKind = 'garage' | 'beci' | 'officina' | 'cantiere';
const KIND_OF: Partial<Record<VillaType, AnnexKind>> = {
  funzionario: 'garage',
  vignaiolo: 'beci',
  meccanico: 'officina',
  cantiere: 'cantiere',
};
const ID = /^annesso(\d{1,4})$/;
export const annexId = (building: number) => `annesso${building}`;
/** la villetta di un annesso, o null se l'id non è di un annesso */
export function annexVilla(id: string): string | null {
  const n = ID.exec(id)?.[1];
  if (!n) return null;
  const apt = villaId(Number(n));
  return KIND_OF[villaKind(apt).type] ? apt : null;
}
export const annexKind = (id: string): AnnexKind | null => {
  const apt = annexVilla(id);
  return apt ? KIND_OF[villaKind(apt).type]! : null;
};
export const hasAnnexDoor = (id: string) => {
  const k = annexKind(id);
  return !!k && k !== 'cantiere';
};
/** le serrature [proposta]: il lucchetto del beci è grosso, la basculante del funzionario è buona */
export const ANNEX_LOCK: Record<AnnexKind, 0 | 1 | 2> = {
  garage: 2,
  beci: 1,
  officina: 1,
  cantiere: 0,
};

/** la cassaforte del funzionario si apre anche con la combinazione, che sta scritta dietro il calendario in cucina */
export const COMBO = '12 · 04 · 61';
export const comboKey = (apt: string) => `${apt}:combinazione`;
export const hasCombo = (apt: string) => villaKind(apt).type === 'funzionario';

/** il vignaiolo che dorme in cantina: numeri da portinaia (client/src/game/porters.ts) */
export const VINTNERS: Record<string, number> = { [annexId(139)]: 193, [annexId(951)]: 194 };
export const vintnerAt = (bi: number) =>
  Object.keys(VINTNERS).find((id) => VINTNERS[id] === bi) ?? null;

export interface AnnexLoot {
  id: string;
  kind: ItemKind;
  /** dalla porta dell'annesso (davanti +x, il dentro verso −x); nel cantiere dal centro della casa */
  at: [number, number, number];
  yaw: number;
  /** all'aperto: si prende senza aprire niente */
  yard?: boolean;
}
type Row = [ItemKind, [number, number, number], number];
const E = Math.PI / 2; // la roba guarda +z: girata così guarda +x
/** la roba che c'è sempre, e quella che cambia di notte in notte [proposta] */
const LOOT: Record<AnnexKind, { always: Row[]; n: number; some: Row[] }> = {
  garage: {
    always: [
      ['batteria', [-4.7, 0.03, -1.3], E],
      ['caviale', [-5.13, 0.985, -1.25], E],
      ['cristalli', [-5.13, 1.535, -1.2], E],
    ],
    n: 2,
    some: [
      ['cognac', [-5.13, 0.985, -0.85], E],
      ['binocolo', [-5.13, 0.985, -0.45], E],
      ['macchinaFoto', [-5.13, 1.535, -0.75], E],
      ['medaglie', [-5.13, 1.535, -0.35], E],
    ],
  },
  beci: {
    always: [
      ['vinoBuono', [-6.27, 1.07, -0.7], E],
      ['vinoBuono', [-6.27, 1.07, 0], E],
      ['damigiana', [-1.0, 0.03, 1.15], 0],
      ['damigiana', [-1.75, 0.03, 1.15], 0],
    ],
    n: 2,
    some: [
      ['vinoBuono', [-6.27, 0.67, 0.7], E],
      ['cetriolini', [-6.27, 1.47, -0.5], E],
      ['cognac', [-6.27, 1.47, 0.4], E],
      ['salameCasa', [-6.27, 1.47, 0], 0],
    ],
  },
  officina: {
    always: [
      ['motoreAuto', [-3.2, 0.05, 1.05], 0],
      ['batteria', [-2.0, 0.03, -1.35], 0],
      ['batteria', [-2.45, 0.03, -1.35], 0],
      ['trapano', [-4.35, 0.97, -0.6], E],
    ],
    n: 1,
    some: [
      ['cassettaSoldi', [-4.35, 0.97, 0.5], E],
      ['radio', [-4.35, 0.97, 0.5], E],
      ['banconote', [-4.35, 0.97, 0.3], E],
    ],
  },
  cantiere: {
    always: [
      ['generatore', [6.3, 0.02, -5.6], 0],
      ['rame', [0.2, 3.32, -2.9], 0.4],
      ['trapano', [1.5, 3.32, 0.7], 0.8],
    ],
    n: 1,
    some: [
      ['rame', [-2.9, 3.32, -0.9], 1.2],
      ['mangianastri', [-0.5, 3.32, 4.2], 0.3],
      ['vodka', [-2.9, 3.32, 4.2], 0],
    ],
  },
};

/** la roba di un annesso stanotte, uguale per tutti dal seed; niente se la famiglia è via */
export function annexLoot(seed: number, id: string): AnnexLoot[] {
  const apt = annexVilla(id);
  if (!apt || villaAway(seed, apt)) return [];
  const kind = annexKind(id)!;
  const r = mulberry32(hashSeed(seed, id));
  const { always, n, some } = LOOT[kind];
  const from = [...some];
  const rows = [...always];
  for (let i = 0; i < n; i++) rows.push(from.splice(Math.floor(r() * from.length), 1)[0]!);
  return rows.map(([k, at, yaw], i) => ({
    id: `${id}:${i}`,
    kind: k,
    at,
    yaw,
    ...(kind === 'cantiere' ? { yard: true } : {}),
  }));
}
