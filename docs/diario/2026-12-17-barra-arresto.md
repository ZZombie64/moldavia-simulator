# 2026-12-17 · barra-arresto

**Chi:** Phil con Claude

## Cosa ho fatto

Phil: la barra dell'arresto (inseguimento in macchina, lavoro 15 di Davide) in basso al centro, fra la data e le
marce, ben visibile, con lo stile VHS, e che lampeggi.

- Prima stava in alto a destra, in fila con «LA MILIZIA VI INSEGUE». Ora è un riquadro suo (`#arrest-bar` in
  `client/index.html`) con le lettere dello schermo come REC e SP: «ARRESTO», dieci blocchi ▮▯, «ACCELERA!» in giallo.
  Lampeggia sempre; sopra il 70% i blocchi diventano rossi e lampeggia più in fretta.
- Mentre c'è la barra, i comandi della macchina in basso al centro salgono sopra di lei.
- `game/night.ts`: `arrestHud` riempie il riquadro; la nasconde di giorno e quando si esce dalla partita.
- Il nome `#arrest` era già preso (la scritta dell'arresto a metà schermo): il mio si chiama `#arrest-bar`.

## Parti di altri che ho toccato

- `game/night.ts`, `chaseHud` (la barra l'aveva messa Davide): stessa barra della milizia, cambiato solo dove e come si
  vede. «LA MILIZIA VI INSEGUE» resta in alto a destra.

## Prove

- `npm run typecheck`, `npm run build`: a posto.
- Mock, alla guida, barra forzata a mano (di giorno non c'è inseguimento): vista in basso al centro. La versione finale
  (compatta, su tre righe, che lampeggia sempre) non l'ho rivista a schermo: Phil ha fermato le prove nel browser.
- Non provato con un inseguimento vero di notte.
