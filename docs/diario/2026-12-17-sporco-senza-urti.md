# 2026-12-17 · sporco-senza-urti

**Chi:** Phil con Claude

## Cosa ho fatto

Phil: nel garage, correndo sulle macchie per terra, si cade con la scritta, anche se sono piatte.

- Lo sporco del garage non ha corpi solidi (controllati tutti i collisori del garage) e il pavimento è piatto
  ovunque, tranne il ponte. La caduta veniva dagli inciampi «di corsa contro un mobile» (`game/night.ts`,
  `checkTrips`): `characters/player.ts` segnava una botta ogni volta che in un fotogramma, correndo, si faceva meno
  di un terzo della strada voluta, senza guardare se si era toccato qualcosa. Un fotogramma lento o un rallentamento
  bastavano a far cadere in mezzo al pavimento, e una delle frasi a caso è «Hai pestato qualcosa.»: sembrava colpa
  delle macchie. Visto una volta in prova («Sei inciampato» in mezzo al pavimento vicino alle macchie).
- `characters/player.ts`: la botta conta solo se il controller ha urtato qualcosa di verticale (una collisione con la
  normale quasi orizzontale: muro, mobile, macchina). Il resto degli inciampi (roba per terra, scale di corsa) è
  com'era.

## Parti di altri che ho toccato

- `characters/player.ts`: solo la riga della botta (mia).

## Prove

- `npm run typecheck`, `npm run build`: a posto.
- Mock: di corsa sopra tutte le macchie del garage da quattro direzioni, nessuna caduta e nessuna botta contata; di
  corsa contro la parete est la botta c'è ancora (4,2–5,6, oltre 3,5 si può cadere), contro la macchina sul ponte
  anche.
- Non provato di notte, carichi, con due schede.
