# La stash nei garage

- **Chi:** Phil, con Claude
- **Ramo:** `garage-stash`
- **Perché:** Phil: una «stash» in tutti i garage per gli oggetti pesanti, da vendere di giorno allo Sputnik a prezzo maggiorato.
- **Cosa cambia per chi gioca:** all'alba la roba pesante in garage o nel baule va da sola sullo scaffale (3 posti nel box, 6
  nell'officina, 9 nel capannone); se è pieno si vende come prima. Di giorno la si porta a Filipp, che paga il 90% del valore
  invece del 60% dello Zio Tolea. Il resoconto dell'alba dice cosa è finito nella stash.
- **Scelte da confermare:** 6 e 9 posti, il 90%, entra prima la roba che vale di più, e la stash che copre cauzione e quota.
- **Spostato:** dal box via scatoloni, rottami e taniche; da officina e capannone via la vecchia `scaffalatura`, per fare posto.
- **File:** `shared/src/depot.ts`, `server/src/room/depot.ts`, `client/src/world/garage/depot.ts` (nuovi), `server/src/room/dawn.ts`,
  `loot.ts`, `trunk.ts`, `bikes.ts`, `quota.ts`, `client/src/items/loot.ts`, `blender/garage/garage.py`,
  `server/test/stash.test.ts` (nuovo).
- **Provato nel gioco** in due: i tre scaffali, prendere, rimettere a posto, caricare nel baule di giorno, vendere allo Sputnik, la
  notte che la blocca, un furto e l'alba con la stash che si riempie.
- **Non provato nel gioco:** motorino e sidecar di giorno, la stash che copre cauzione e quota (solo nelle prove
  automatiche), inglese e spagnolo a schermo, Discord.
