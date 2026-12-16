# 2026-12-16 · radio-chisinau-96 · XVII (con Claude)

## Cosa ho fatto

- Stazione 7 della radio, «Chișinău 96'», chiesta da XVII: suona il file `client/src/audio/musica/chisinau-96.mp3`
  (la versione nuova di «Chișinău, 1996», 2 minuti), che gira in tondo sull'orologio di tutti come la 6.
- `shared/src/index.ts`: `RADIO_STATIONS` da 6 a 7 e il nome nuovo in `RADIO_NAMES`. La cassetta passa da 7 a 8:
  tutto il codice usa `RADIO_TAPE`, niente numeri scritti a mano.
- `audio/sfx.ts`: il file nella tabella `RECORDS` (`7: chisinau96`).
- `docs/design.md`: la stazione nell'elenco della radio, come proposta.
- La musica della schermata iniziale (`chisinau-1996.mp3`) resta quella di prima.

## Parti di altri che ho toccato

- La lista delle stazioni (Davide e Phil): aggiunta una voce in fondo, le altre uguali.

## Provato

- Il file si scarica dal server di prova e si decodifica (2 minuti, stereo).
- La radio si sintonizza sulla 7 e il nome sul quadro è «Chișinău 96'»; dopo la 7 viene la cassetta.
- `npm run typecheck`, `npm run build`, `npm run controllo`.

## Non provato

- Ascoltata in macchina con due giocatori (a tempo per tutti funziona come la 6, che usa lo stesso codice).
