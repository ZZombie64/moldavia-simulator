# Palazzi che si possono girare

- **Chi:** Davide, con Claude
- **Ramo:** `palazzi-girati`, partito da `palazzi-nei-dati` (va unito dopo quello)
- **Cosa cambia per chi gioca:** niente, per ora: tutti i palazzi sono ancora dritti. La città è identica.
- **Cosa c'è di nuovo:** `yaw` nei palazzi di `BUILDINGS`, in gradi come in `docs/mappa/pianta.json` (positivo = orario
  visto dall'alto). Solo palazzi chiusi e garage: se lo si mette a un palazzo che si apre o alla base, il gioco si ferma
  all'avvio con un errore. `buildingLocal` e `buildingWorld` in `world/city/plan.ts` portano un punto nel sistema del
  palazzo e indietro: sono le uniche, le usano tutti. `movedContext` in `world/context.ts` (con `MovedBatch` in
  `world/batch.ts`) sposta e gira forme, urti, luci e quote: il palazzo girato si costruisce dritto e centrato in zero.
  Con `yaw` 0 si passa dalla strada di sempre.
- **File toccati:** `world/city/plan.ts`, `city.ts` (costruzione e `inBuilding`), `terrain.ts` (fascia piana e `inside`),
  `world/nav.ts` (`buildGrid`: per un urto girato solo attorno a y e non dritto si bloccano le celle che lo toccano
  davvero, non tutto il rettangolo che lo contiene), `game/mapModel.ts` (i rettangoli dei palazzi si girano),
  `world/context.ts`, `world/batch.ts`.
- **Lavoro di altri:** codice di Phil in `nav.ts`, `terrain.ts`, `city.ts`, `mapModel.ts`, `context.ts`, `batch.ts`:
  solo aggiunte o il passaggio per `buildingLocal`; con palazzi dritti fa gli stessi conti di prima. `mapModel.ts` era
  da avvisare prima: tocca solo i due rettangoli dei palazzi.
- **Provato:** impronta della città prima e dopo identica in tutte le voci; `typecheck`, `build`, `piante`. Con la torre
  3 (`a2`) e i garage `g7` girati per finta di 30°: 72 raggi su 72 tutto attorno si fermano sui muri, gli spigoli vuoti
  del rettangolo non risultano dentro, il percorso a piedi da un lato all'altro gira stretto attorno al palazzo (mai
  più di 5 m dal muro, quanto i punti di partenza) senza attraversarlo, il terreno a 1,5 m dalle quattro facciate è
  piano; a occhio il palazzo è intero e la mappa di carta lo disegna girato in senso orario. Poi rimessi dritti. Due
  schede: stessa notte, stessi palazzi aperti.
- **Non provato:** un milite vero che insegue attorno a un palazzo girato; la milizia in macchina (usa le stesse celle);
  dentro Discord.
