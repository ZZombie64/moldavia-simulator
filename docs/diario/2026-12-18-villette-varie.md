# Villette diverse dentro, e la damigiana che esce dalla cantina

- **Chi:** Davide, con Claude
- **Ramo:** `villette-varie` (lavoro 23 della lista di Davide, chiesto da Phil)
- **Cosa cambia per chi gioca:**
  - con la roba pesante in mano (la damigiana) si sale e si scende dalla botola, portandola dietro, e si tira il
    chiavistello della porta di casa senza mollarla. Prima E la faceva cadere;
  - quattro piante delle villette (solita, ricca, povera, rovesciata), una per casa dal numero del palazzo: le stanze
    davanti e/o dietro scambiate, la casa ricca con tappeto appeso, orologio a pendolo e più roba, la povera con meno
    mobili e meno roba. Nella povera e nella rovesciata la botola è in camera, ai piedi del letto.
- **File:** `shared/src/items.ts` (`VILLA_PLANS`, `villaPlan`, la roba di `villaLoot` secondo la ricchezza),
  `client/src/world/apartments/villa.ts` (l'arredo di ogni metà specchiato secondo la pianta: mobili, punti della
  roba, cassetti, nascondigli, giro degli abitanti, letti, armadio, televisore, stanze; botola, cantina, cortile no),
  `client/src/items/grab.ts` (`carryTo`), `client/src/game/night.ts` (E con la roba in mano sulla botola e sul
  chiavistello), `client/src/game/villas.ts` (la scritta «sali in casa»).
- **Lavoro di altri:** `grab.ts` (aggiunta una funzione, niente cambiato), `night.ts` (un ramo in più prima di «E
  molla la roba»). Non ho toccato la casetta di fred: per questo la soffitta abitata, la cucina più grande e la
  cantina altrove non ci sono (servono muri nuovi).
- **Provato:** typecheck, build, piante. Nel gioco: le sei villette hanno 13 (povera), 18, 24 e 27–29 (ricche) cose,
  nessuna fuori dai muri; guardate la camera sopra la cantina della rovesciata (botola ai piedi del letto) e il
  soggiorno spostato della ricca (orologio a pendolo); presa una damigiana in cantina e salita dalla botola con la
  damigiana ancora in mano.
- **Non provato:** il giro completo fino al baule. La pagina di prova andava a 1 fotogramma al secondo (finestra non
  in vista): la molla che tira la damigiana non stava dietro ai miei spostamenti a salti e la damigiana scivolava di
  mano sulle porte delle stanze. Nessun gradino o stipite in mezzo alla porta (controllato coi raggi). Da provare a
  mano: dalla cantina su per la botola, fuori dalla porta, fino al baule.
