# Le villette: il colpo dalla cantina

- **Chi:** Davide, con Claude
- **Ramo:** `villette-cantina`
- **Cosa cambia per chi gioca:** le sei casette a est del quartiere ora si aprono. Dentro c'è sempre una famiglia:
  padre e madre in camera, il nonno sul divano davanti al televisore, la nonna nella stanza della stufa (nonno e nonna
  non sempre). Se uno si sveglia, dopo pochi secondi si svegliano anche gli altri, uno alla volta. Il padre insegue e
  può essere armato, la madre corre al telefono. Si entra dalla finestrella della cantina sul retro (accucciati, a
  mani vuote) senza far rumore: la casa si apre per tutti ma la porta resta chiusa. Dalla cantina la botola porta in
  cucina. La porta di casa si apre da dentro col chiavistello, che stride. La stufa di mattoni nasconde i soldi sotto
  la cenere (come un cassetto). Il televisore acceso dimezza il rumore lì vicino, in cantina si sente poco. Il cane
  alla catena abbaia a chi entra nel cerchio della catena e sveglia piano la famiglia; con Fred sta zitto.
- **File toccati:**
  - `shared/src/items.ts`: `padre` e `madre`, la famiglia (`rollFamily`), gli id delle villette (`a<n>-0-V`) e le
    chiavi degli abitanti (`apt~1`… per chi non è il primo); la stufa fra i mobili-cassetto.
  - `shared/src/index.ts`: `quiet` su `open` e `door`, `world.shut` (case aperte con la porta ancora chiusa).
  - `server/src/room.ts`, `game.ts`: gli abitanti per chiave invece che per casa, il risveglio a catena, l'entrata
    silenziosa.
  - `client/src/world/apartments/villa.ts` (nuovo): casetta, arredo, cortile, terra battuta intorno, punti per la casa.
  - `client/src/game/villas.ts` (nuovo): finestrella, botola, chiavistello, televisore, cane.
  - `client/src/npc/residents.ts`: più abitanti per casa, coi modelli di fred per padre e madre.
  - `client/src/items/loot.ts`: porte girate (le casette non stanno sugli assi), porta chiusa con la casa aperta.
  - `client/src/game/night.ts`, `blame.ts`, `mapModel.ts`, `items/drawers.ts`, `net/net.ts`, `world/nav.ts`,
    `assets/index.ts` (`skip` per non disegnare un pezzo di un modello).
- **Lavoro di altri:** `world/city/city.ts` e `terrain.ts` (della mappa, di Phil): solo la chiamata a `buildVilla`
  per le casette e la terra abbassata sotto la casa per la cantina; il resto è com'era. I modelli di fred
  (`catalog/casa/villette.ts`, `blender/`) sono usati, non toccati. `residents.ts` e `room.ts`: tenuto tutto quello
  che facevano, cambiato solo da «una persona per casa» a «una per chiave».
- **Provato:** typecheck, build, `npm run piante`. In gioco (una scheda): le sei casette si vedono di giorno, la
  famiglia c'è (3–4 per casa), entrata dalla finestrella in cantina senza «porta forzata», su dalla botola in cucina,
  risveglio a catena (madre, poi gli altri tre in pochi secondi), il padre che vede e insegue, il chiavistello che
  apre la porta da dentro, il cane che abbaia solo per chi non è Fred (provato chiamando la funzione).
- **Non provato:** due schede insieme; la milizia che entra nella villetta (i punti di passaggio ci sono); la stufa
  aperta a mano; il televisore che copre il rumore, a orecchio.
- **Non fatto (resta):** il figlio grande che torna tardi; il fruscio del televisore dopo l'una; il salame per il
  cane; il `lettino` di fred (i piccoli stanno ancora nella culla). Poi la festa (`villette-festa`) e il cortile con
  la macchina (`villette-cortile`).
