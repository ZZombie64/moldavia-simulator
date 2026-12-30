# Il disegno sul fianco del furgone

- **Chi:** Phil, con Claude
- **Ramo:** `navi-turni`
- **Cosa cambia per chi gioca:** in officina, col furgone sul ponte, c'è la scheda DISEGNO: un foglio a quadretti (64 × 64)
  con quindici colori, pennello di tre misure, gomma (anche col tasto destro), secchio, scritte, annulla e pulisci. Mentre
  si disegna lo si vede già sul furgone lì accanto; quando si preme DIPINGI lo vedono tutti, su tutti e due i fianchi. I
  colori costano 200 lei la prima volta, poi si ridisegna gratis [proposta]. Se si chiude il foglio a metà il disegno
  resta lì. Il disegno si salva con la banda, e si vede anche sul furgone fermo in rimessa
- **File toccati:** `shared/src/vanArt.ts` (com'è fatto e i controlli), `server/src/garage.ts` (azione `art`),
  `client/src/garage/vanArt.ts` (il foglio), `client/src/vehicles/car/vanArt.ts` (sul furgone),
  `client/src/garage/workshop.ts`, `client/src/render/clay.ts` (disegni illuminati come il resto)
- **Lavoro di altri:** nessuno toccato
- **Provato:** nel gioco in due, disegnando col mouse: secchio, pennello, scritta, gomma; pagamento; l'altro lo vede; i due
  fianchi; il furgone in rimessa; il disegno ritrovato dopo aver riavviato il server. Prova automatica in
  `server/test/furgone.test.ts` (prezzo, da lontano, senza soldi, disegni finti rifiutati)
- **Non provato:** su computer diversi; due che disegnano insieme (vince l'ultimo che preme DIPINGI)
