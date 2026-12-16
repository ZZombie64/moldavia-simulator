# L'arredo di strada nuovo in città

- **Chi:** Phil, con Claude
- **Ramo:** `citta-arredo-nuovo`
- **Cosa cambia per chi gioca:** in città ci sono i modelli di fred che stavano solo in galleria. Le quattro file di
  cassonetti hanno la piazzola (col muretto o con la rete). Ci sono cinque mucchi d'immondizia: accanto a due piazzole,
  dietro il grande magazzino, al cantiere fermo e all'asilo abbandonato. Si toccano e ci si nasconde dietro
  accucciati. Due edicole: in piazza del mercato, di fronte al chiosco, e sul viale vicino alla fermata della base.
  Sono aperte di giorno, con la luce, e la notte hanno la serranda giù, come lo Sputnik. Due colonne dei manifesti:
  all'angolo della piazza e sul prato davanti alla casa della cultura. Tre cabine del telefono accanto alle fermate
  del filobus. Tre semafori agli incroci del viale, sul bordo del marciapiede; l'ultimo a est è spento e girato.
- **File toccati:**
  - `client/src/world/city/arredo.ts` (nuovo): dove va ogni pezzo; ha un seme suo, così alberi, siepi e macchine
    restano dove erano.
  - `client/src/world/city/city.ts`: lo chiama; le edicole vanno nelle versioni aperta e chiusa dei negozi.
  - `client/src/assets/catalog/citta/esterni.ts`: il mucchio ha la scatola d'urto.
  - `docs/persone-nuove.md`, `docs/assets.md`, `docs/mappa/modelli.md`: il lavoro è segnato come fatto.
- **Lavoro di altri:** i modelli sono di fred (FredXVII), non toccati. In `esterni.ts` al mucchio di fred ho aggiunto
  solo la scatola d'urto, che la sua lista chiedeva. Dalla sua lista (`docs/persone-nuove.md`) ho tolto il punto
  «Mettere in città i cinque modelli nuovi», ora fatto. Resta il giallo del semaforo che lampeggia di notte.
- **Provato:** typecheck, build, `node scripts/pianta-citta.mjs` («nessun problema»). In gioco (mock) ho guardato
  ogni posto dall'alto. Ho spostato la colonna che copriva la porta della farmacia e quella finita sotto il portico
  della casa della cultura. Ho spostato l'edicola del viale, che stava sull'incrocio. Ho spostato i semafori finiti
  sull'asfalto della strada che incrocia o attaccati a un lampione. L'edicola chiusa di notte l'ho provata con
  `setMarketOpen(false)`.
- **Non provato:** una partita vera con due schede che passa dal giorno alla notte. Non ho provato a nascondermi
  dietro un mucchio con la milizia che guarda.
- **Non fatto:** il giallo dei semafori che lampeggia di notte. Ora è sempre acceso; resta nella lista di fred.
