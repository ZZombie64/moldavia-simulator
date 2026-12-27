import { tl } from './lang';
import type { TrophyId } from './trophies';

/**
 * I profumini appesi allo specchietto [chiesti da Phil, 27 dicembre; quali e dietro a cosa: proposta]: solo da vedere, uguali su
 * tutti i mezzi della banda. L'alberello c'è da subito; gli altri non si comprano, si sbloccano con un achievement e si scelgono
 * in officina. Come sono fatti: client/src/assets/catalog/oggetti/profumini.ts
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
  | 'capitana';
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
    ['Gatto che dorme', 'Neanche lui ha visto niente. Lavanda'],
    ['Sleeping cat', 'He didn’t see a thing either. Lavender'],
    ['Gato dormido', 'Él tampoco ha visto nada. Lavanda'],
  ),
  biscotto: f(
    'cookies',
    ['Biscotto', 'Era ancora caldo. Non è stato nessuno. Vaniglia'],
    ['Biscuit', 'Still warm when it went. Nobody did it. Vanilla'],
    ['Galleta', 'Aún estaba caliente. No ha sido nadie. Vainilla'],
  ),
  pesce: f(
    'acquario',
    ['Pesce nel sacchetto', 'L’unico salvato. Brezza marina, più o meno'],
    ['Fish in a bag', 'The only one you saved. Sea breeze, roughly'],
    ['Pez en su bolsa', 'El único que se salvó. Brisa marina, más o menos'],
  ),
  cassetta: f(
    'mixtape',
    ['Cassetta felice', 'Lato A: agrumi. Lato B: agrumi'],
    ['Happy cassette', 'Side A: citrus. Side B: citrus'],
    ['Casete feliz', 'Cara A: cítricos. Cara B: cítricos'],
  ),
  sardine: f(
    'pieno',
    ['Scatola di sardine', 'Tre amiche, stanno strette ma stanno bene. Per fortuna sa di limone'],
    ['Tin of sardines', 'Three friends, squeezed but happy. Luckily it smells of lemon'],
    ['Lata de sardinas', 'Tres amigas, apretadas pero contentas. Por suerte huele a limón'],
  ),
  papera: f(
    'unoScappa',
    ['Papera di gomma', 'Lei scappa sempre per prima. Bagnoschiuma'],
    ['Rubber duck', 'Always the first one out. Bubble bath'],
    ['Patito de goma', 'Siempre escapa primero. Gel de baño'],
  ),
  luna: f(
    'notti',
    ['Luna col berretto', 'Fa i vostri stessi orari. Camomilla'],
    ['Moon in a nightcap', 'Works the same hours as you. Camomile'],
    ['Luna con gorro', 'Tiene vuestro mismo horario. Manzanilla'],
  ),
  samovar: f(
    'samovar',
    ['Samovar', 'Piccolo, d’oro e contento. Tè nero'],
    ['Samovar', 'Small, golden and happy. Black tea'],
    ['Samovar', 'Pequeño, dorado y contento. Té negro'],
  ),
  capitana: f(
    'cartone',
    ['Mini Căpitana Zamă', 'Dal cartone in tv, col mestolo. Brodo di pollo'],
    ['Mini Căpitana Zamă', 'From the TV cartoon, ladle and all. Chicken broth'],
    ['Mini Căpitana Zamă', 'De los dibujos de la tele, con su cucharón. Caldo de pollo'],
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
