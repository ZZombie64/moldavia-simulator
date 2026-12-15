import { tl } from './lang';
import type { Vec3 } from './index';
import type { ToolId } from './gear';

// Il minimarket Sputnik, sul viale accanto al palazzo della banda: si compra di giorno, coi soldi della cassa
// della banda, da Filipp Rotonov al bancone. Deciso da Phil: c'è il negozio, si vendono alette di
// pollo, acqua e acquamelone a 10, 5 e 10 lei. Cosa fanno dopo averle comprate: [proposta] per ora
// niente, restano nella spesa di chi le ha prese.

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

export type GroceryId = 'alette' | 'acqua' | 'acquamelone';
export const GROCERIES: Record<GroceryId, { name: string; desc: string; price: number }> = {
  alette: tl(
    { name: 'Alette di pollo', desc: 'Fritte, nella carta unta', price: 10 },
    { name: 'Chicken wings', desc: 'Fried, in greasy paper' },
  ),
  acqua: tl(
    { name: 'Acqua', desc: 'Una bottiglia, quasi fresca', price: 5 },
    { name: 'Water', desc: 'A bottle, almost cold' },
  ),
  acquamelone: tl(
    { name: 'Acquamelone', desc: 'Intero, dalla gabbia davanti alla porta', price: 10 },
    { name: 'Watermelon', desc: 'A whole one, from the crate by the door' },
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

/** la spesa di ognuno: quanti pezzi ha comprato per tipo */
export type Pantry = Partial<Record<GroceryId, number>>;
