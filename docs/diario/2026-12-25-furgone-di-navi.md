# Il furgone rotto di Navi

**Ramo:** `furgone-di-navi` (parte da `garage-che-cresce`) · **Chi:** Phil con Claude

- **Rotto a Navi, trascinato con la corda, aggiustato a pagamento** [deciso da Phil; prezzi, grado e posto: proposta].
  Serve il capannone; la riparazione costa 12.000 lei col grado «Padroni della Moldavia», poi tre pezzi per 6.000 in tutto.
- **La corda** (`towStep` in `shared/src/van.ts`) è la stessa sul server e sui client: a corda lenta il furgone sta fermo, a
  corda tesa il muso segue il gancio e il dietro gli va dietro. Non è un corpo fisico: non sbatte contro i muri e passa
  sopra gli ostacoli. Chi guida lo vede liscio perché il passo si fa a ogni fotogramma dalla macchina di casa.
- **Regole** in `server/src/room/van.ts` (`GangState.van`: niente = ancora a Navi, `{}` = rotto in garage, `fixed`); quello
  che si vede in `client/src/vehicles/gangVan.ts`, che usa il furgone dei preparativi del colpo (`sidecar.ts`).
- **Cinque posti:** chi guida, uno accanto, tre dietro. Dietro non ci sono finestre, quindi si parte con la visuale da fuori.
- **La roba** nel furgone è `{ at: 'van' }`: chiusa, non si vede; giù viene l'ultima messa.
- **Prove:** `server/test/furgone.test.ts`. In gioco: agganciato a Navi, portato fino al garage per il ponte e il viale (la
  macchina, guidata da uno script, è stata rimessa in strada a mano tre volte), comprato, guidato e caricato di notte.
- **Non provato:** in più persone insieme, la milizia che lo insegue, il traino di notte.
