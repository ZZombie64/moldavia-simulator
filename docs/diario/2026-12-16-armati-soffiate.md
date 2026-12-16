# Armati dopo i morti, niente resa, soffiate con armi e cani, achievement spiegati

- **Chi:** Phil, con Claude
- **Ramo:** `armati-soffiate`
- **Cosa cambia per chi gioca:**
  - **Più armati dopo i morti:** ogni casa coi sigilli della milizia (ci è morto qualcuno nelle ultime notti) rende
    più probabile trovare abitanti armati in tutta la città: +60% a casa, fino a 7 case. In media si passa da 1 casa
    abitata su 53 a 1 su 19 con 3 morti, a 1 su 11 con 7.
  - **Chi è armato non si arrende:** se gli punti la pistola non alza le mani, ti punta anche lui. Se l'arma gli è
    già caduta si arrende come prima.
  - **Soffiate:** dicono sempre se chi è in casa è armato (o disarmato) e se c'è il cane.
  - **Achievement:** il cartellino che arriva a tutti mostra, sotto il nome, cosa si è fatto per prenderlo. Resta a
    schermo 7 s invece di 5,2.
- **Come:**
  - la paura (quante case coi sigilli, al massimo 7) viaggia nel seme della notte come il grado, così tutti i
    `rollApartment` di client e server restano d'accordo senza passarsi altro;
  - `gangSeed` in `shared/src/gear.ts` è l'unico posto che fa il seme per server, mappa e soffiate.
- **File toccati:** `shared/src/items.ts` (`nightSeed`, probabilità dell'arma), `shared/src/gear.ts` (`gangSeed`),
  `server/src/room.ts` (seme della notte, `aim`), `client/src/main.ts` e `client/src/game/night.ts` (seme delle
  soffiate), `client/src/game/mapModel.ts` (soffiate), `client/src/ui/trophies.ts` e `client/src/style.css`
  (cartellino), `docs/design.md`.
- **Lavoro di altri:**
  - gli abitanti armati (`ARMED_*`, `aimAt`, mira e sparo) e gli achievement li ha fatti Davide: ho aggiunto un
    moltiplicatore e la descrizione nel cartellino, il resto è suo;
  - `aim` e le soffiate erano di Phil.
- **Garage:** Phil chiedeva di poterlo chiudere di notte. Si chiude già, da dentro e da fuori: l'aveva fatto Davide il
  15 dicembre. L'ho provato in mock, senza cambiare niente.
- **Provato:**
  - typecheck e build;
  - con uno script su 40 notti, le case armate crescono coi morti come previsto;
  - in mock, di notte, ho puntato la pistola a un armato sveglio: prende la mira (`mira`). Un disarmato sveglio alza
    le mani;
  - l'elenco delle soffiate scrive ARMATO, disarmato e c'è il cane;
  - il cartellino di un achievement mostra la descrizione.
- **Non provato:** una notte vera con dei morti e la notte dopo (il seme cambia solo all'alba). Il calcolo l'ho
  verificato a parte, con lo script.
