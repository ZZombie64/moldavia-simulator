import raveUrl from './musica/colpo-rave.mp3?url';

// Il rave dell'assalto in banca (suoni/colpo_stadio.py): lo suonano il colpo (heistMusic.ts) e, dopo averlo battuto,
// la radio (sfx.ts). Il file gira in tondo: c'è mezzo secondo in più per parte.
export { raveUrl };
/** quanto c'è in più davanti (s) */
export const RAVE_PAD = 0.5;
/** quanto dura il giro: 64 battute da 1,6 s */
export const RAVE_LEN = 102.4;
