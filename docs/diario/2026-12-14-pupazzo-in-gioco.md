# Il pupazzo di Blender nel gioco

- **Chi:** Phil, con Claude
- **Ramo:** `pupazzo-in-gioco`
- **Cosa cambia per chi gioca:** i giocatori hanno il modello nuovo fatto da XVII in Blender: in piedi, accovacciati, con le
  armi, in macchina, a terra, all'armadio. Anche le mani in prima persona e nell'inventario sono le sue. I gomiti si
  piegano. Vestiti, cappelli e accessori dell'armadio restano tutti.
- **File toccati:**
  - `assets/pupazzo.ts` (nuovo): carica il `.glb` e raccoglie le sue ossa nei pezzi che il gioco muove già (`tags`).
  - `render/clay.ts`: lo shader sa seguire le ossa, solo per le mesh che le hanno.
  - `catalog/persone/persone.ts`: tolti `pupazzo` e `braccio` fatti in codice; restano cappelli e accessori
    (`pupazzo-accessori`), con catena, coppola e colbacco spostati per calzare sulla testa nuova.
  - `characters/` (puppet, viewmodel, remotePlayers, ragdoll, wobble), `items/inventory.ts`, `vehicles/car.ts`,
    `main.ts`, `assets/gallery.ts`: usano il modello nuovo.
- **Lavoro di altri:** il modello è di XVII: `.blend` e `.glb` non sono stati toccati, solo due righe del README che dicevano
  «non ancora usato». Le spalle nude sotto la giacca spuntavano dalle maniche: il gioco le tinge di stoffa al
  caricamento. Zio Tolea, abitanti e militi in piedi sono come prima; il milite a terra usava già il pupazzo della
  banda, quindi cambia anche lui.
- **Provato:** galleria (tutte le pose, i cappelli e gli accessori) e due giocatori in partita: giorno, notte, pistola,
  sigaretta, caduta, guida, armadio aperto, proprio corpo guardando in basso, chiusura della notte. Nessun errore in
  console. Riprovato dopo aver preso l'orizzonte nuovo da `main`.
- **Non provato:** dentro Discord; più di due giocatori; un PC lento; in partita la doppietta (posa vista in galleria), il
  Forte mentre solleva qualcuno, il milite a terra.
- **Da sapere:** le animazioni sono ancora quelle calcolate da `characters/wobble.ts`. Per usare animazioni fatte in Blender
  servono le ossa vere a una a una: oggi dentro un pezzo si muovono insieme (dita, schiena).
