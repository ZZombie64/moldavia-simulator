# La visuale da fuori (V) sul motorino

- **Chi:** Phil, con Claude
- **Ramo:** `motorino-visuale`
- **Cosa cambia per chi gioca:** sul motorino V passava alla visuale da fuori della **macchina** (la videocamera
  andava dietro la berlina, ovunque fosse). Adesso segue il motorino: dietro e un po' sopra, più vicina e più bassa
  che per la macchina (3,2 m invece di 5,2), e Fred si vede seduto in sella. Scendendo o cadendo si torna agli occhi.
  Nei comandi a schermo del motorino c'è «V visuale».
- **File toccati:** `client/src/game/night.ts` (`chaseCamera` segue il mezzo su cui sei, V accende il pupazzo giusto),
  `client/src/vehicles/moped.ts` (`showSelf`: il mio pupazzo seduto con la visuale da fuori).
- **Lavoro di altri:** `chaseCamera` è codice della macchina: per la macchina fa le stesse cose di prima.
- **Provato** (modalità mock): sul motorino V → videocamera a ~4 m dietro, Fred seduto visibile; V di nuovo →
  occhi sul sedile e pupazzo tolto. Typecheck e build.
- **Non provato:** con due schede, la visuale da fuori della macchina dopo questa modifica (codice uguale).
