# Il garage che cresce

**Ramo:** `garage-che-cresce` (parte da `spese-facoltative`) · **Chi:** Phil con Claude

- **Tre garage rifatti da zero** [decisi da Phil; prezzi e gradi: proposta]: il box da cui si parte, basso e stretto;
  l'officina, 4.000 lei, grande come quella di sempre; il capannone, 18.000 lei e grado «Terrore di Chișinău», col muro a est
  buttato giù. Si comprano di giorno dallo Zio Tolea, uno alla volta. L'officina porta una soffiata in più, il capannone tre.
- **Chi giocava già** tiene l'officina (`garageOf`: niente nel salvataggio vuol dire 2); le bande nuove partono dal box.
- **Dove sta la roba:** tutte le misure in `client/src/world/garage/layout.ts` (`GARAGES`), i muri in `shell.ts`, l'arredo in
  `interior.ts`. `SPOT` sono vettori vivi: quando il garage cambia si spostano loro. Portone e ponte stanno fermi, quindi
  la guida non cambia. I tre garage esistono sempre, con urti e luci loro; `city.setGarage` ne accende uno.
- **Nel capannone** si vede l'auto che non si sta usando (`client/src/garage/parked.ts`).
- **La base** (`inBase`) arriva fino in fondo al capannone, ma solo dentro: il cortile resta di tutti.
- **La riserva pagata del colpo** aveva perso le ruote: adesso è l'auto intera (`stillRide`).
- **Prove:** `server/test/garage.test.ts`; guardati in gioco tutti e tre, comprati dal bancone, usciti in macchina.
- **Non provato:** in più persone insieme.
