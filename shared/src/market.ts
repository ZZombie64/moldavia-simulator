import { tl } from './lang';
import type { Vec3 } from './index';
import type { ToolId } from './gear';

// Il minimarket Sputnik, sul viale accanto al palazzo della banda: si compra di giorno, coi soldi della cassa
// della banda, da Filipp Rotonov al bancone. Deciso da Phil: c'è il negozio, si vendono alette di
// pollo, acqua e acquamelone a 10, 5 e 10 lei. Richiesta di Davide (15 dicembre): anche vino e biscotti,
// e la spesa si consuma coi tasti 1–5 (l'ordine di GROCERY_IDS) per gli effetti di GROCERY_PERK. Phil (16 dicembre):
// buff a tutto quello che vende lo Sputnik (effetti più forti e più lunghi, il vino meno lungo, il salame più svelto).

/**
 * Dove sta, in coordinate del mondo: centro, larghezza (x) e profondità (z). Dritto, con la porta a
 * nord sul marciapiede del viale. Il server non legge la pianta: questi numeri devono essere quelli
 * della voce `sputnik` di client/src/world/city/pianta.json (plan.ts lo controlla all'avvio). Lo
 * costruisce client/src/world/city/market.ts.
 */
export const MARKET_ID = 'sputnik';
export const MARKET = { x: -103, z: 8, w: 14, d: 8 } as const;
/** dove sta il cassiere, dietro il bancone: lì si guarda per comprare */
export const MARKET_CASHIER: Vec3 = [MARKET.x - 4.6, 0, MARKET.z - 1.1];
/** fino a che distanza dal cassiere si compra (il server lo controlla) */
export const MARKET_REACH = 4;
export const nearCashier = (p: Vec3) =>
  Math.hypot(p[0] - MARKET_CASHIER[0], p[2] - MARKET_CASHIER[2]) < MARKET_REACH && p[1] < 2.5;

export const MARKET_NAME = 'SPUTNIK';
export const CASHIER_NAME = 'Filipp Rotonov';

export type GroceryId = 'alette' | 'acqua' | 'acquamelone' | 'vino' | 'biscotti';
export const GROCERIES: Record<GroceryId, { name: string; desc: string; price: number }> = {
  alette: tl(
    {
      name: 'Alette di pollo',
      desc: 'Fritte, nella carta unta. Passo più svelto del 40% per 8 minuti',
      price: 10,
    },
    {
      name: 'Chicken wings',
      desc: 'Fried, in greasy paper. 40% faster on your feet for 8 minutes',
    },
    {
      name: 'Alitas de pollo',
      desc: 'Fritas, en papel grasiento. Andas un 40% más rápido durante 8 minutos',
    },
  ),
  acqua: tl(
    {
      name: 'Acqua',
      desc: 'Una bottiglia, quasi fresca. Fa passare la sbronza e dà il fiato: passo +20% per 2 minuti',
      price: 5,
    },
    {
      name: 'Water',
      desc: 'A bottle, almost cold. Sobers you up and gives you a second wind: +20% pace for 2 minutes',
    },
    {
      name: 'Agua',
      desc: 'Una botella, casi fresca. Quita la borrachera y da aliento: paso +20% durante 2 minutos',
    },
  ),
  acquamelone: tl(
    {
      name: 'Acquamelone',
      desc: 'Dalla gabbia davanti alla porta. Scassi il 50% più in fretta per 8 minuti',
      price: 10,
    },
    {
      name: 'Watermelon',
      desc: 'From the crate by the door. You break in 50% faster for 8 minutes',
    },
    {
      name: 'Sandía',
      desc: 'De la jaula de delante de la puerta. Fuerzas cerraduras un 50% más rápido durante 8 minutos',
    },
  ),
  vino: tl(
    {
      name: 'Vino',
      desc: 'Rosso della casa, senza etichetta. Ubriaco per 40 secondi',
      price: 15,
    },
    { name: 'Wine', desc: 'House red, no label. Drunk for 40 seconds' },
    { name: 'Vino', desc: 'Tinto de la casa, sin etiqueta. Borrachera de 40 segundos' },
  ),
  biscotti: tl(
    {
      name: 'Biscotti',
      desc: 'Un pacco di biscotti secchi. Disarmi le trappole il 50% più in fretta per 8 minuti',
      price: 5,
    },
    {
      name: 'Biscuits',
      desc: 'A packet of dry biscuits. You disarm traps 50% faster for 8 minutes',
    },
    {
      name: 'Galletas',
      desc: 'Un paquete de galletas secas. Desarmas trampas un 50% más rápido durante 8 minutos',
    },
  ),
};
export const GROCERY_IDS = Object.keys(GROCERIES) as GroceryId[];
export const isGrocery = (id: unknown): id is GroceryId =>
  typeof id === 'string' && Object.hasOwn(GROCERIES, id);

/**
 * Attrezzi che vende Filipp e non l'armadio dello Zio Tolea (richiesta di Davide, 15 dicembre): restano
 * attrezzi (TOOLS in gear.ts, stesso prezzo, si portano alla cintura), ma si comprano solo qui.
 */
export const MARKET_TOOLS = ['salame'] as const satisfies readonly ToolId[];
export type MarketToolId = (typeof MARKET_TOOLS)[number];
export const isMarketTool = (id: unknown): id is MarketToolId =>
  (MARKET_TOOLS as readonly unknown[]).includes(id);

/**
 * Cosa fa la spesa consumata (vale solo per chi la consuma, la tiene il suo client): alette = passo, anguria =
 * scasso (ogni lavoro a E tenuto: porte, bauli, casseforti, trappole), vino = ubriaco (la vista ondeggia e
 * ogni tanto i comandi di movimento si invertono), acqua = via la sbronza e un po' di passo, biscotti = disarmo
 * delle trappole (e un suono registrato che sentono anche i compagni vicini).
 */
export const GROCERY_PERK = {
  /** passo con le alette (camminare e correre) */
  speed: 1.4,
  /** scasso con l'anguria */
  pick: 1.5,
  /** disarmo delle trappole coi biscotti */
  disarm: 1.5,
  /** quanto durano alette, anguria e biscotti, in secondi */
  secs: 480,
  /** quanto dura la sbronza, in secondi */
  drunkSecs: 40,
  /** passo con l'acqua, e per quanti secondi (se ci sono anche le alette vale il più alto) */
  water: 1.2,
  waterSecs: 120,
} as const;

/** la spesa di ognuno: quanti pezzi ha comprato per tipo */
export type Pantry = Partial<Record<GroceryId, number>>;
