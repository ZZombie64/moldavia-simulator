import { L } from './lang';
import type { Vec3 } from './index';

// Il negozio di vestiti sul viale, al posto del vecchio alimentari chiuso (deciso da Phil, 15 dicembre): i vestiti
// si comprano solo qui, di giorno, coi soldi della cassa della banda, da Franciscu Conturv al bancone; l'armadio del
// garage mostra solo quelli già comprati. L'insegna dice in russo «Vedi le scarpe, vedi i soldi».

/**
 * Dove sta, in coordinate del mondo: centro, larghezza (x) e profondità (z). Dritto, con la porta a nord sul
 * marciapiede. Il server non legge la pianta: questi numeri devono essere quelli della voce `vestiti` di
 * client/src/world/city/pianta.json (plan.ts lo controlla all'avvio). Lo costruisce world/city/clothesShop.ts.
 */
export const CLOTHES_ID = 'vestiti';
export const CLOTHES_SHOP = { x: -18, z: 20, w: 16, d: 10 } as const;
/** dove sta il commesso, dietro il bancone a sinistra di chi entra: lì si guarda per comprare */
export const CLOTHES_CLERK: Vec3 = [CLOTHES_SHOP.x + 5.6, 0, CLOTHES_SHOP.z + 1.2];
/** fino a che distanza dal commesso si compra (il server lo controlla) */
export const CLOTHES_REACH = 4;
export const nearClerk = (p: Vec3) =>
  Math.hypot(p[0] - CLOTHES_CLERK[0], p[2] - CLOTHES_CLERK[2]) < CLOTHES_REACH && p[1] < 2.5;

/** l'insegna, in cirillico (due righe) */
export const CLOTHES_SIGN = ['ВИДИШЬ ТУФЛИ', 'ВИДИШЬ ДЕНЬГИ'] as const;
/** il nome come lo legge chi gioca: in cirillico e tradotto */
export const clothesShopName = () =>
  L(
    '«Видишь туфли — видишь деньги» (vedi le scarpe, vedi i soldi)',
    '“Видишь туфли — видишь деньги” (see the shoes, see the money)',
    '«Видишь туфли — видишь деньги» (ves los zapatos, ves el dinero)',
  );
export const CLERK_NAME = 'Franciscu Conturv';
