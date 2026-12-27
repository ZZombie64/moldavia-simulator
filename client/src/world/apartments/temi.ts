import { CITY_SEED, hashSeed, mulberry32, type RoomKind } from '@game/shared';
import type { RGB } from '../../render/clay';
import type { Plan, Room } from './apartmentPlans';

// Le stanze a tema (Phil, 27 dicembre: «stanze per gli edifici più variate»): in casa c'è chi distilla, chi coltiva, chi
// alleva piccioni. Il tipo della stanza (cucina, studio…) resta quello, così la roba da rubare cade dove deve; cambiano i
// mobili (blender/tema/tema.py) e, nelle piante fatte apposta (apartmentPlans4.ts), anche muri e pavimento.

export type Theme =
  'distilleria' | 'orto' | 'oscura' | 'palestra' | 'radio' | 'piccionaia' | 'musica';

interface ThemeDef {
  /** in che stanze delle altre piante può capitare */
  rooms: RoomKind[];
  /** i mobili, dal più importante: senza il primo il tema non c'è */
  floor: string[];
  wall: string[];
  /** come sono muri e pavimento quando la stanza è fatta apposta (stanze.ts) */
  look: {
    finish: 'vernice' | 'piastrelle' | 'grezzo';
    floor: 'assi' | 'linoleum' | 'piastrelle' | 'cemento';
    oil?: RGB;
    /** fin dove arriva la vernice (m) */
    line?: number;
  };
}

export const THEMES: Record<Theme, ThemeDef> = {
  distilleria: {
    rooms: ['cucina', 'officina'],
    floor: ['banco-mosto', 'cassa-bottiglie', 'damigiane'],
    wall: [],
    look: { finish: 'grezzo', floor: 'cemento' },
  },
  orto: {
    rooms: ['cucina', 'soggiorno'],
    floor: ['banco-piantine', 'vasca-pomodori', 'pianta'],
    wall: ['calendario-casa'],
    look: { finish: 'piastrelle', floor: 'piastrelle' },
  },
  oscura: {
    rooms: ['studio', 'camera'],
    floor: ['banco-oscura', 'scatoloni'],
    wall: ['filo-foto'],
    look: { finish: 'vernice', floor: 'linoleum', oil: [0.15, 0.09, 0.09], line: 2.3 },
  },
  palestra: {
    rooms: ['camera', 'soggiorno', 'studio'],
    floor: ['panca-pesi', 'manubri', 'spalliera'],
    wall: ['specchio-parete'],
    look: { finish: 'vernice', floor: 'assi', oil: [0.24, 0.36, 0.46], line: 1.62 },
  },
  radio: {
    rooms: ['studio', 'camera', 'soggiorno'],
    floor: ['banco-radio'],
    wall: ['mappa-antenne'],
    look: { finish: 'vernice', floor: 'assi', oil: [0.33, 0.36, 0.27], line: 1.38 },
  },
  piccionaia: {
    rooms: ['officina', 'soggiorno', 'corridoio'],
    floor: ['gabbia-piccioni', 'sacchi-mangime'],
    wall: ['calendario-casa'],
    look: { finish: 'grezzo', floor: 'cemento' },
  },
  musica: {
    rooms: ['soggiorno', 'studio', 'cameretta'],
    floor: ['batteria-musica', 'amplificatore'],
    wall: ['cartoni-uova', 'cartoni-uova'],
    look: { finish: 'vernice', floor: 'assi', oil: [0.38, 0.13, 0.12], line: 1.54 },
  },
};
const ALL = Object.keys(THEMES) as Theme[];

/** quante case, fra quelle con una pianta normale, hanno una stanza a tema [proposta] */
const THEMED = 0.5;

/**
 * Le manie possibili di una casa con una pianta normale, in ordine: furnish.ts prende la prima il cui mobile principale
 * trova posto. Vuoto se la casa non ne ha, o se la pianta ne ha una fatta apposta
 */
export function themesOf(aptId: string, plan: Plan): { room: Room; theme: Theme }[] {
  if (plan.rooms.some((r) => r.theme)) return [];
  const rnd = mulberry32(hashSeed(CITY_SEED, `${aptId}/tema`));
  rnd();
  if (rnd() >= THEMED) return [];
  return plan.rooms
    .flatMap((room) =>
      ALL.filter((t) => THEMES[t].rooms.includes(room.kind)).map((theme) => ({ room, theme })),
    )
    .map((x) => ({ x, k: rnd() }))
    .sort((a, b) => a.k - b.k)
    .map(({ x }) => x);
}
