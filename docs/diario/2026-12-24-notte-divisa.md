# night.ts diviso, documenti aggiornati

**Chi:** Phil (con Claude) · **Ramo:** `notte-divisa`

## Cosa cambia per chi gioca

Niente: è tutto spostamento. `client/src/game/night.ts` scende da 4968 a circa 3800 righe, e nove pezzi hanno un file loro in
`client/src/game/night/`: armi (`guns`), cosa si guarda (`aim`), scritte dei tasti (`prompts`), orologio e ponte (`clock`),
mappa di carta (`paperMap`), autoradio (`tapeAsk`), sigarette (`smoking`), fari sulle finestre (`headlights`), frasi (`lines`).

## File toccati

- `client/src/game/night.ts`, `client/src/game/night/` (nuovo), `client/src/characters/player.ts` (solo un tipo)
- `docs/ARCHITETTURA.md`, `docs/tabella-di-marcia.md`, `docs/design.md`

## Scelte da confermare [proposta]

- Restano in `night.ts` i messaggi del server, il tasto E coi lavori a tempo, moto e motorino: sono i pezzi più intrecciati.

## Provato

- Di giorno: scritte dei posti del garage e dei negozi, mappa con le soffiate, sigaretta.
- Di notte: scritte delle porte, doppietta (spari, ricarica, munizioni a schermo), macchina, foglietto della canzone, arresto.
- Un colpo in banca intero, da soli, fino ai soldi in cassa. Nessun errore in console. Le prove automatiche passano.

## Non provato

- Con due giocatori veri. A mano: fari sulle finestre e sirena di Navi (codice solo spostato).
