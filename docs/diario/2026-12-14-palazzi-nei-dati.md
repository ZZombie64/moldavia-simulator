# Palazzi scritti nei dati

- **Chi:** Davide, con Claude
- **Ramo:** `palazzi-nei-dati`
- **Cosa cambia per chi gioca:** niente. La città è identica.
- **Cosa c'è di nuovo:** i 16 palazzi stanno in `BUILDINGS` (`world/city/plan.ts`), con tutte le cifre di prima, e
  ognuno ha `id` (`a0`…, `base`, `g3`… per i garage), `num` (il numero sui muri, 0 per i garage) e `bi` (il numero
  interno, quello degli id degli appartamenti). `layout()` butta i 30 numeri che tirava prima, così strade, palazzi e
  cortili restano uguali, e restituisce copie dei dati. È il lavoro A di `docs/mappa/davide.md`.
- **File toccati:** `world/city/plan.ts` (`BUILDINGS`, `layout`, `openTonight` restituisce `bi`, `buildingNumber`
  legge `num` dai dati); `world/city/city.ts` (palazzi aperti e chiusi, `planBuildings` con `bi`, `isOpen` per `bi`);
  `world/city/building.ts` (solo un commento); `scripts/controlla-piante.ts` (`bi` dai dati).
- **Lavoro di altri:** il codice della città di Phil: cambiato solo dove `bi` era la posizione nell'elenco, il resto è
  com'era. `mapModel.ts` non l'ho toccato: chiama `buildingNumber`, che ora legge i dati.
- **Provato:** impronta della città prima e dopo identica in tutte le voci (forme, urti, percorsi, quote, luci, mappa
  di carta); `npm run typecheck`, `npm run build`, `npm run piante` (tutto a posto); due schede nella stessa stanza:
  stessa notte, stessi numeri dei palazzi, stessi palazzi aperti (1, 4, 11) e stessi appartamenti.
- **Non provato:** una notte giocata fino all'alba; dentro Discord.
- **Da sapere:** la vecchia formula di `buildingNumber` dava un numero anche ai garage (4, 7, 10, 13, uguale a quello
  di altri palazzi), ma per i garage non era mai usata: nei dati hanno 0.
