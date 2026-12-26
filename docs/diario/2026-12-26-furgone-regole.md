# Il furgone al posto della macchina: regole, posti, carico e officina

- **Chi:** Phil, con Claude
- **Ramo:** `furgone-regole`
- **Cosa cambia per chi gioca:** il furgone aggiustato non sta più fuori dal garage in più della macchina: è il terzo mezzo della
  banda, e in officina (voce MEZZI) si sceglie fra berlina, auto della fuga e furgone. Ha cinque posti, il vano di carico da 12
  cose (20 con gli scaffali) al posto del baule, i pezzi della macchina in tutti i posti e la sua vernice. Chi aveva comprato
  motore e marmitta del furgone tiene tutti i livelli. Quello rimasto a bordo di un mezzo lontano da casa all'alba è perso davvero
  (prima, di giorno, restava nel baule).
- **File toccati:** `shared/src/carParts.ts` (pezzi, numeri, posti e altezza per mezzo), `van.ts`, `garage.ts`, `index.ts`,
  `trophies.ts`; `server/src/garage.ts` (scambio, vernice, scaffali), `room.ts`, `room/van.ts` (relitto, traino e vano; via la
  guida), `room/driving.ts`, `job.ts`, `loot.ts`, `bikes.ts`, `dawn.ts`; `client/src/garage/workshop.ts`, `parked.ts`,
  `game/night/` (scritte e tasto E dietro al furgone), `vehicles/gangVan.ts` (solo il traino), `vehicles/sidecar.ts` (via i
  passeggeri, li aveva solo il furgone della banda).
- **Lavoro di altri:** nessuno. Modello e guida del furgone (`client/src/vehicles/car/`) sono su altri due rami: finché non si
  uniscono, col furgone in uso si vede e si guida la berlina.
- **Provato:** prove automatiche (scambio, posti, carico, salvataggi vecchi, notte che comincia e finisce, colpo in banca),
  typecheck, build.
- **Non provato:** in più giocatori veri; col modello e la guida nuovi.
