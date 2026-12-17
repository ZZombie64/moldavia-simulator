# Si aprono quasi tutti i palazzi

- **Chi:** XVII (fred), con Claude
- **Ramo:** `palazzi-aperti`
- **Cosa cambia per chi gioca:** l'1, il 2, il 6, l'8, il 9, il 14, il 15, il 17 e il 18 non sono più blocchi chiusi:
  certe notti si aprono, con la scala, le case arredate e il bottino, come il 7 e il 19 (il 3 e il 4 erano già fra
  quelli che si aprono). Restano chiusi solo la base, il 12 e il 13. Le case in tutto sono 214 (prima 94). Ogni notte
  se ne aprono sempre tre, ora pescati fra sedici palazzi invece che fra sette.
- **Come:** come il palazzo 7: in `pianta.json` i palazzi diventano `apribile`, dritti, profondi 12 m, col portone a
  sud (lo vogliono le piante delle case e la scala). Le torri 8, 9 e 18 diventano 17×12 a una scala (il 9 resta di
  dodici piani); l'1 e il 6 non sono più girati e si spostano di qualche metro dalle stradine; il 2, il 14 e il 17
  girano il portone a sud (il 2 e il 17 hanno due ingressi: la scala vera è in quello più vicino alla strada); il 15 da
  12×40 diventa 17×12; c'è una stradina nuova al portone del 18 (`s19`). I numeri interni (`bi` 20–31) non cambiano:
  gli id delle case nuove sono `a20-…` … `a31-…`. Il resto (scala, case, portone chiuso, mappa arancione, soffiate) va
  da solo, perché è tutto tirato fuori da `pianta.json`.
- **Mobili che chiudevano un angolo:** con le case nuove `npm run piante` trovava tre case con la roba irraggiungibile.
  Una (sartoria) perché i mobili a caso non stavano lontani dai termosifoni: il posto dei termosifoni ora conta fra
  quelli da lasciare liberi (`apartment.ts`, `loc` calcolato dopo i termosifoni). Le altre due perché un mobile a caso
  stringeva il passaggio: un punto `keep` nella pianta `corridoio` (fra cassettiera e muro, verso il baule) e in
  `ripostiglio` (fra tavolo della cucina e muro, verso i tubi). Delle 76 case che c'erano già (senza il 7) ne cambiano
  tre nei mobili a caso: `a8-4-L`, `a9-2-R`, `a13-6-R` (per i termosifoni; i due `keep` non ne cambiano nessuna).
- **File toccati:** `client/src/world/city/pianta.json`, `docs/mappa/pianta-nuova.svg` (ridisegnata dallo script),
  commenti in `client/src/world/city/plan.ts`, `client/src/world/apartments/apartment.ts`,
  `apartmentPlans.ts` (`keep` di `corridoio`), `apartmentPlans3.ts` (`keep` di `ripostiglio`), `docs/design.md`.
- **Lavoro di altri:** la pianta della città (Phil, poi Filippo e Davide): cambiano solo le voci dei nove palazzi, c'è
  una stradina in più. La pianta `corridoio` è di Filippo: solo un punto `keep`, i mobili fissi restano. I commenti di
  `plan.ts` (Filippo) dicono quali palazzi si aprono. Il numero di palazzi aperti per notte (tre, deciso da Phil) non
  l'ho toccato.
- **Provato:** `node scripts/pianta-citta.mjs` «nessun problema»; `npm run piante` 214 case, «tutto a posto»;
  typecheck, build. In gioco, mock con due schede (forte e scassinatore) sulla porta 5182: di notte erano aperti 19, 9
  e 7; il bottino del 9 è uguale nelle due schede (stessi 144 oggetti nello stesso posto); scassinata la porta 6 del
  9 da una scheda, l'altra la vede aperta; dentro la cucina arredata con la roba. Aprendo a mano altre notti in una
  scheda (`city.setNight`): visti da fuori l'1, il 14, il 15 e il 17 col portone aperto e la scala accesa, entrato a
  piedi nel 14; la mappa di carta coi palazzi nuovi dritti.
- **Non provato:** dentro le case del 2, del 6, dell'8 e del 18 (solo il controllo delle piante); la milizia nei
  palazzi nuovi; quanto pesa in memoria e nel caricamento costruire 214 case invece di 94 su un computer lento.
