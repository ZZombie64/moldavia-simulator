import { L, tl } from './lang';

// Le spese facoltative [deciso da Phil, 25 dicembre; prezzi ed effetti: proposta]: si pagano di giorno dalla cassa,
// valgono una volta sola e nessuno è obbligato (niente debiti né rate). La mazzetta serve per la notte normale che viene,
// le altre per il prossimo colpo in banca.

export type ExtraId = 'mazzetta' | 'riserva' | 'giubbotti' | 'basista';
/** quelle del colpo: sulla lavagna del colpo; la mazzetta la porta lo Zio Tolea */
export type HeistExtra = Exclude<ExtraId, 'mazzetta'>;
export const HEIST_EXTRAS: readonly HeistExtra[] = ['basista', 'giubbotti', 'riserva'];

/** quanto ci mette in più la milizia ad arrivare, tutta la notte (s) */
export const BRIBE_DELAY = 45;
/** quanta vita in più dà il giubbotto */
export const VEST_HP = 50;
/** e l'elmetto tattico (OUTFIT.hat in gear.ts) */
export const HELMET_HP = 25;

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
      name: 'Giubbotto antiproiettile',
      desc: `Uno a testa: ${VEST_HP} di vita in più`,
      price: 300,
    },
    { name: 'Bulletproof vest', desc: `One each: ${VEST_HP} extra health` },
    { name: 'Chaleco antibalas', desc: `Uno por cabeza: ${VEST_HP} de vida más` },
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
};

/** quello che è già pagato per il prossimo colpo (HeistPrep.extras); i giubbotti si contano */
export type HeistExtras = Partial<Record<HeistExtra, number>>;

/** si può ancora comprare? I giubbotti uno a testa, il resto una volta */
export const extraLeft = (have: HeistExtras | undefined, id: HeistExtra, players: number) =>
  (have?.[id] ?? 0) < (id === 'giubbotti' ? players : 1);

export const extraPaid = () => L('✔ PAGATO', '✔ PAID', '✔ PAGADO');
