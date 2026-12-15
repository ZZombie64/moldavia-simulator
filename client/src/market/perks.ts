import { GROCERIES, GROCERY_PERK, L, type GroceryId, type Vec3 } from '@game/shared';
import { playClip, sfx } from '../audio/sfx';
import cookies from '../audio/suoni/biscotti.mp3?url';
import { toast } from '../ui/screens';

// Cosa fa la spesa dello Sputnik a chi la consuma (tasti 1–5, il server toglie il pezzo e lo annuncia con
// 'ate'). Gli effetti sono solo di chi mangia o beve e li tiene il suo client: la velocità si vede comunque
// agli altri dalla posizione, la vista che ondeggia è solo sua. I numeri stanno in GROCERY_PERK (shared).
// Uno solo per tutta la partita: le alette mangiate di giorno valgono ancora quando comincia la notte, e
// ogni volta che si rifà il giocatore (game/night.ts) gli si riattaccano i modificatori.

/** quello che serve del giocatore: i modificatori che legge a ogni fotogramma (characters/player.ts) */
interface Mods {
  /** 0..1: quanto ondeggia la vista */
  drunk: number;
  /** comandi di movimento al contrario */
  invert: boolean;
}

function createPerks() {
  const d = { mods: { drunk: 0, invert: false } as Mods, toast };
  let fast = 0;
  let pick = 0;
  let disarm = 0;
  let drunk = 0;
  /** quanto si vede la sbronza: sale e scende piano, non di colpo */
  let sway = 0;
  /** fra quanto si girano (o si raddrizzano) i comandi */
  let flip = 0;

  const mmss = (s: number) => {
    const n = Math.ceil(s);
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  };
  const ended = (was: number, now: number, text: string) => {
    if (was > 0 && now <= 0) d.toast(text);
  };

  return {
    /** il server ha tolto il pezzo dalla mia spesa: ora fa effetto */
    apply(what: GroceryId) {
      sfx.pickup();
      const name = GROCERIES[what].name;
      switch (what) {
        case 'alette':
          fast = GROCERY_PERK.secs;
          d.toast(
            L(`${name}: gambe leggere per 5 minuti.`, `${name}: light on your feet for 5 minutes.`),
          );
          break;
        case 'acquamelone':
          pick = GROCERY_PERK.secs;
          d.toast(
            L(`${name}: dita svelte per 5 minuti.`, `${name}: nimble fingers for 5 minutes.`),
          );
          break;
        case 'acqua':
          d.toast(
            drunk > 0
              ? L('Acqua: la testa smette di girare.', 'Water: your head stops spinning.')
              : L('Acqua: fresca, quasi.', 'Water: almost cold.'),
          );
          drunk = 0;
          break;
        case 'vino':
          drunk = GROCERY_PERK.drunkSecs;
          flip = 4 + Math.random() * 4;
          d.toast(L('Vino: ti gira tutto.', 'Wine: everything is spinning.'));
          break;
        case 'biscotti':
          disarm = GROCERY_PERK.secs;
          playClip(cookies);
          d.toast(
            L(
              `${name}: mani ferme sulle trappole per 5 minuti.`,
              `${name}: steady hands on traps for 5 minutes.`,
            ),
          );
      }
    },

    update(dt: number) {
      const f = fast,
        p = pick,
        x = disarm,
        w = drunk;
      fast = Math.max(0, fast - dt);
      pick = Math.max(0, pick - dt);
      disarm = Math.max(0, disarm - dt);
      drunk = Math.max(0, drunk - dt);
      ended(f, fast, L('Le alette non fanno più effetto.', 'The wings wear off.'));
      ended(p, pick, L('L’anguria non fa più effetto.', 'The watermelon wears off.'));
      ended(x, disarm, L('I biscotti non fanno più effetto.', 'The biscuits wear off.'));
      ended(w, drunk, L('La sbronza è passata.', 'You’ve sobered up.'));
      sway += ((drunk > 0 ? 1 : 0) - sway) * Math.min(1, dt * 0.8);
      if (sway < 0.002) sway = 0;
      d.mods.drunk = sway;
      // ubriachi, ogni tanto i piedi vanno al contrario per un paio di secondi
      if (drunk > 0) {
        flip -= dt;
        if (flip <= 0) {
          d.mods.invert = !d.mods.invert;
          flip = d.mods.invert ? 1.5 + Math.random() * 2 : 5 + Math.random() * 7;
        }
      } else d.mods.invert = false;
    },

    /** moltiplica il passo (camminare e correre) */
    get walk() {
      return fast > 0 ? GROCERY_PERK.speed : 1;
    },
    /** moltiplica la velocità dei lavori a E tenuto (porte, bauli, casseforti, trappole) */
    get pick() {
      return pick > 0 ? GROCERY_PERK.pick : 1;
    },

    /** moltiplica la velocità del disarmo delle trappole */
    get disarm() {
      return disarm > 0 ? GROCERY_PERK.disarm : 1;
    },

    /** un compagno ha mangiato qualcosa lì (pos): dei biscotti si sente il suono */
    heard(what: GroceryId, pos: Vec3) {
      if (what === 'biscotti') playClip(cookies, pos);
    },

    /** le righe per l'inventario: cosa fa effetto adesso e per quanto */
    notes() {
      const on: string[] = [];
      if (fast > 0) on.push(`${GROCERIES.alette.name} · ${mmss(fast)}`);
      if (pick > 0) on.push(`${GROCERIES.acquamelone.name} · ${mmss(pick)}`);
      if (disarm > 0) on.push(`${GROCERIES.biscotti.name} · ${mmss(disarm)}`);
      if (drunk > 0) on.push(`${L('Ubriaco', 'Drunk')} · ${mmss(drunk)}`);
      return on;
    },

    /** il giocatore nuovo (a ogni giorno e a ogni notte) */
    attach(mods: Mods) {
      d.mods = mods;
      mods.drunk = sway;
    },
  };
}

export const perks = createPerks();
