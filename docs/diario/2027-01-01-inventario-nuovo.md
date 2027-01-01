# Inventario nuovo: borse grandi, un foglio solo

- **Chi:** Phil, con Claude
- **Ramo:** `inventario-nuovo`
- **Cosa cambia per chi gioca:**
  - la roba si incastra ancora con la fisica, ma le borse sono rifatte e stanno su una coperta militare;
  - le borse si dispongono da sole per riempire lo schermo: restano grandi anche con tutto comprato;
  - la cintura sta in alto, in una striscia sua, e non rimpicciolisce con le borse;
  - un foglio solo, a destra: la roba, la spesa coi minuti rimasti, gli attrezzi a casa e, se ci sta, il ruolo;
  - cosa fanno attrezzi e spesa si legge passandoci sopra;
  - la borsa dove cade la roba si illumina;
  - il foglio della cartina non trabocca più con tante soffiate: si allarga e, quando serve, ogni soffiata sta su una riga;
  - lavagna: i nomi lunghi non escono dai cartoncini, i ruoli stanno in colonna, più posto per le soffiate;
  - riepilogo dell'alba: arresti, funerali, traino e quota stanno sopra alla roba (in fondo a un bottino lungo non si vedevano);
  - con un negozio aperto gli avvisi stanno nella metà libera; descrizioni più scure da vestiti e armi; i bottoni per
    versare la quota sono di cartone come gli altri.
- **File toccati:** `blender/borse/borse.py` coi glb in `blender/borsa-*/` e `blender/coperta-borse/`; nel client
  `items/inventory.ts`, `items/bagLayout.ts` (nuovo: dove sta ogni borsa), `assets/catalog/oggetti/borse.ts`, `style.css`,
  `index.html`, `game/night/parts.ts` e `market/perks.ts` (il foglio), `game/night/paperMap.ts` (le soffiate),
  `ui/screens.ts` (il riepilogo).
- **Lavoro di altri:** la spesa dello Sputnik è di Davide (`perks.ts`): effetti e durate restano uguali, cambia solo come si
  leggono nell’inventario
- **Provato:** `server/test/inventario.test.ts` (per ogni livello di borse e ruolo: ogni borsa ha un posto, nessuna ne copre
  un'altra o esce dalla coperta; con tutto comprato non tornano piccole; i modelli ci sono e `borse.py` ha le misure della
  fisica).
  Nel gioco, da soli, con salvataggi finti pieni (borse 0–4, spesa a due cifre, undici soffiate): trascinare dentro, girare,
  passare da una borsa all'altra, lasciar cadere fuori, le spiegazioni sulla cintura e sulla spesa, il controller (prendere e
  spostare col cursore); a 1280×720, 1280×800, 1024×600 e 1920×1080, in italiano, inglese e spagnolo, coi ruoli Forte,
  Armato, Scassinatore e Autista.
  Le altre schermate piene (lavagna, armadio, negozi, Zio Tolea, riepilogo, spie di notte) guardate con dati finti.
- **Non provato:** dentro Discord, su una Steam Deck vera; lo Zio Tolea pieno in inglese e spagnolo; cinque giocatori veri. L'inventario lo vede solo chi lo apre: non è stato riprovato in due.
