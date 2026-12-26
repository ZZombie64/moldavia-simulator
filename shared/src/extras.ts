import { L, tl } from './lang';

// Le spese facoltative [deciso da Phil, 25 dicembre; prezzi ed effetti: proposta]: si pagano di giorno dalla cassa,
// valgono una volta sola e nessuno è obbligato (niente debiti né rate). La mazzetta serve per la notte normale che viene,
// le altre per il prossimo colpo in banca.

export type ExtraId = 'mazzetta' | 'riserva' | 'giubbotti' | 'basista' | 'lamiere';
/** quelle del colpo: sulla lavagna del colpo; la mazzetta la porta lo Zio Tolea, le lamiere le salda Ponchutov (mechanic.ts) */
export type HeistExtra = Exclude<ExtraId, 'mazzetta'>;
export const HEIST_EXTRAS: readonly HeistExtra[] = ['basista', 'giubbotti', 'riserva', 'lamiere'];

/** quanto ci mette in più la milizia ad arrivare, tutta la notte (s) */
export const BRIBE_DELAY = 45;
/** quanta vita in più dà il giubbotto */
export const VEST_HP = 50;
/** con le lamiere l'auto della fuga prende solo questa parte dei danni */
export const PLATES_HURT = 0.75;

export const EXTRAS: Record<ExtraId, { name: string; desc: string; price: number }> = {
  mazzetta: tl(
    {
      name: 'Mazzetta alla pattuglia',
      desc: `Stanotte la milizia ci mette ${BRIBE_DELAY} secondi in più ad arrivare`,
      price: 400,
    },
    {
      name: 'Bribe for the patrol',
      desc: `Tonight the police take ${BRIBE_DELAY} seconds longer to arrive`,
    },
    {
      name: 'Mordida a la patrulla',
      desc: `Esta noche la milicia tarda ${BRIBE_DELAY} segundos más en llegar`,
    },
  ),
  basista: tl(
    {
      name: 'Il basista',
      desc: 'Uno che lavora in banca: sapete già in quali cassette di sicurezza c’è l’oro',
      price: 600,
    },
    {
      name: 'The inside man',
      desc: 'He works at the bank: you already know which deposit boxes hold gold',
    },
    {
      name: 'El soplón de dentro',
      desc: 'Trabaja en el banco: ya sabéis en qué cajas de seguridad hay oro',
    },
  ),
  giubbotti: tl(
    {
      name: 'Giubbotti antiproiettile',
      desc: `Per tutta la banda: ${VEST_HP} di vita in più a testa`,
      price: 250,
    },
    { name: 'Bulletproof vests', desc: `For the whole gang: ${VEST_HP} extra health each` },
    {
      name: 'Chalecos antibalas',
      desc: `Para toda la banda: ${VEST_HP} de vida más por cabeza`,
    },
  ),
  riserva: tl(
    {
      name: 'Riserva come si deve',
      desc: 'Se l’auto della fuga è andata, ne aspetta un’altra uguale, non la berlina scassata',
      price: 800,
    },
    {
      name: 'A proper spare',
      desc: 'If the getaway car is done for, another just like it is waiting, not the old wreck',
    },
    {
      name: 'Un repuesto decente',
      desc: 'Si el coche de la fuga queda destrozado, espera otro igual, no la berlina vieja',
    },
  ),
  lamiere: tl(
    {
      name: 'Lamiere sull’auto',
      desc: 'Ponchutov salda due lamiere: l’auto della fuga prende il 25% di danni in meno',
      price: 600,
    },
    {
      name: 'Steel plates on the car',
      desc: 'Ponchutov welds on some plates: the getaway car takes 25% less damage',
    },
    {
      name: 'Chapas en el coche',
      desc: 'Ponchutov suelda unas chapas: el coche de la fuga recibe un 25% menos de daño',
    },
  ),
};

/** quello che è già pagato per il prossimo colpo (HeistPrep.extras) */
export type HeistExtras = Partial<Record<HeistExtra, number>>;

/** si può ancora comprare? Ognuna una volta, per tutta la banda (i giubbotti erano uno a testa; Phil, 25 dicembre) */
export const extraLeft = (have: HeistExtras | undefined, id: HeistExtra) => !have?.[id];

export const extraPaid = () => L('✔ PAGATO', '✔ PAID', '✔ PAGADO');
