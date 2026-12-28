import { tl } from './lang';
import type { TrophyId } from './trophies';

/**
 * I profumini appesi allo specchietto [chiesti da Phil, 27 dicembre; quali e dietro a cosa: proposta]: solo da vedere, uguali su
 * tutti i mezzi della banda. L'alberello c'è da subito; gli altri non si comprano, si sbloccano con un achievement e si scelgono
 * in officina. Come sono fatti: blender/profumini/profumini.py
 */
export type FreshenerId =
  | 'alberello'
  | 'gatto'
  | 'biscotto'
  | 'pesce'
  | 'cassetta'
  | 'sardine'
  | 'papera'
  | 'luna'
  | 'samovar'
  | 'capitana'
  | 'calorifero';
export interface Freshener {
  name: string;
  desc: string;
  /** l'achievement che lo dà; niente: c'è da subito */
  trophy?: TrophyId;
}
const f = (trophy: TrophyId | undefined, it: Text, en: Text, es: Text): Freshener =>
  tl(
    { name: it[0], desc: it[1], trophy } as Freshener,
    { name: en[0], desc: en[1] },
    { name: es[0], desc: es[1] },
  );
type Text = [name: string, desc: string];

export const FRESHENERS: Record<FreshenerId, Freshener> = {
  alberello: f(
    undefined,
    ['Alberello', 'Pino di montagna, dice. Sa di detersivo'],
    ['Little tree', 'Mountain pine, it says. Smells of washing-up liquid'],
    ['Arbolito', 'Pino de montaña, dice. Huele a lavavajillas'],
  ),
  gatto: f(
    'nessunoVisto',
    ['Gatto di legno', 'Intagliato a mano. Neanche lui ha visto niente. Lavanda'],
    ['Wooden cat', 'Carved by hand. He didn’t see a thing either. Lavender'],
    ['Gato de madera', 'Tallado a mano. Él tampoco ha visto nada. Lavanda'],
  ),
  biscotto: f(
    'cookies',
    ['Biscotto', 'Era ancora caldo. Non è stato nessuno. Vaniglia'],
    ['Biscuit', 'Still warm when it went. Nobody did it. Vanilla'],
    ['Galleta', 'Aún estaba caliente. No ha sido nadie. Vainilla'],
  ),
  pesce: f(
    'acquario',
    ['Pesce secco', 'L’unico rimasto dell’acquario. Brezza marina, più o meno'],
    ['Dried fish', 'The last one from the tank. Sea breeze, roughly'],
    ['Pescado seco', 'El último del acuario. Brisa marina, más o menos'],
  ),
  cassetta: f(
    'mixtape',
    ['Cassetta', 'Lato A: agrumi. Lato B: agrumi'],
    ['Cassette', 'Side A: citrus. Side B: citrus'],
    ['Casete', 'Cara A: cítricos. Cara B: cítricos'],
  ),
  sardine: f(
    'pieno',
    ['Scatola di sardine', 'Cinque, strette, e nessuna si lamenta. Per fortuna sa di limone'],
    ['Tin of sardines', 'Five of them, packed tight, no complaints. Luckily it smells of lemon'],
    ['Lata de sardinas', 'Cinco, apretadas, y ninguna se queja. Por suerte huele a limón'],
  ),
  papera: f(
    'unoScappa',
    ['Papera di gomma', 'Lei scappa sempre per prima. Bagnoschiuma'],
    ['Rubber duck', 'Always the first one out. Bubble bath'],
    ['Patito de goma', 'Siempre escapa primero. Gel de baño'],
  ),
  luna: f(
    'notti',
    ['Mezzaluna d’ottone', 'Fa i vostri stessi orari. Camomilla'],
    ['Brass crescent', 'Works the same hours as you. Camomile'],
    ['Media luna de latón', 'Tiene vuestro mismo horario. Manzanilla'],
  ),
  samovar: f(
    'samovar',
    ['Samovar', 'D’ottone, con la teiera sopra. Tè nero'],
    ['Samovar', 'Brass, teapot and all. Black tea'],
    ['Samovar', 'De latón, con su tetera. Té negro'],
  ),
  capitana: f(
    'cartone',
    ['Mini Căpitana Zamă', 'Dal cartone in tv, in divisa e col mestolo. Brodo di pollo'],
    ['Mini Căpitana Zamă', 'From the TV cartoon, in uniform, with her ladle. Chicken broth'],
    [
      'Mini Căpitana Zamă',
      'De los dibujos de la tele, de uniforme y con su cucharón. Caldo de pollo',
    ],
  ),
  // (Phil, 28 dicembre)
  calorifero: f(
    'termosifone',
    [
      'Calorifero',
      'Ghisa vera, ma questo sta in tasca. Polvere calda, come il primo giorno d’inverno',
    ],
    [
      'Radiator',
      'Real cast iron, but this one fits in a pocket. Warm dust, like the first day of winter',
    ],
    [
      'Radiador',
      'Hierro fundido de verdad, pero este cabe en el bolsillo. Polvo caliente, como el primer día de invierno',
    ],
  ),
};
export const FRESHENER_IDS = Object.keys(FRESHENERS) as FreshenerId[];

interface Smelly {
  freshener?: FreshenerId;
  trophies?: Partial<Record<TrophyId, unknown>>;
}
export const hasFreshener = (gang: Smelly, id: FreshenerId) => {
  const { trophy } = FRESHENERS[id];
  return !trophy || !!gang.trophies?.[trophy];
};
/** quello appeso adesso */
export const freshenerOf = (gang: Smelly): FreshenerId =>
  gang.freshener && hasFreshener(gang, gang.freshener) ? gang.freshener : 'alberello';

/** il canale del cartone (garage/decor/tvShows), e quanto bisogna guardarlo seduti sul divano per l'achievement (s) */
export const CARTOON = { channel: 2, seconds: 60 };
