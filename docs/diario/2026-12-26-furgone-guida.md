# Il furgone si guida come la macchina

- **Chi:** Phil, con Claude
- **Ramo:** `furgone-guida`
- **Cosa cambia per chi gioca:** il furgone aggiustato è un mezzo della banda come gli altri due: cambio a mano, cinque posti,
  finestrini, radio, mani su volante e leva. Pesa, gira piano, si sente quando è carico
- **File toccati:** `client/src/vehicles/car/kinds.ts` (nuovo: una tabella con tutto quello che distingue i tre mezzi),
  `car/panels.ts` (nuovo: i pezzi solidi), il resto di `client/src/vehicles/car/` e `car.ts`, che ora leggono la tabella;
  `server/test/auto.test.ts` e `auto-banco.ts` (nuovi: la macchina vera al banco, coi modelli e i tasti)
- **Lavoro di altri:** berlina e auto della fuga vanno e si vedono come prima (confrontate prima e dopo, numeri e forme)
- **Unendo i tre rami** (`furgone-banda`): la roba caricata si vede nel vano, e con gli scaffali quella piccola sta sui ripiani
  (`client/src/items/hold.ts`, nuovo); il riepilogo dell'alba elenca anche quella persa a bordo (`server/src/room/dawn.ts`);
  i portelloni si prendono di mira anche guardando dritto (`aim.ts`)
- **Provato:** prove automatiche, e in partita: scambio dei mezzi avanti e indietro, uscita dal portone, prima e seconda, mani su
  volante e leva, portelloni, carico, alba, ponte su, vernice, tutti i pezzi montati da Ponchutov, scaffali, un secondo giocatore
  su un posto dietro
- **Non provato:** in cinque su computer diversi; il traino da Navi e il colpo in banca col furgone in rimessa (solo prove
  automatiche)
