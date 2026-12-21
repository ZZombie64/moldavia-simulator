# La villetta con la soffitta

- **Chi:** Phil, con Claude
- **Ramo:** `villetta-soffitta`
- **Cosa cambia per chi gioca:** una delle sei villette (palazzo 140) è una casa nuova, celeste col tetto di lamiera.
  Dentro c'è una scala di legno che scricchiola, di sopra dormono i genitori e c'è la camera dei figli. Dall'angolo
  dietro ci si arrampica sulla grondaia e si entra dall'abbaino; dallo stesso posto si torna giù. In cortile c'è una
  serra. È la n. 2 di `docs/mappa/villette/README.md`; le altre cinque restano come prima.
- **File toccati:**
  - `blender/villette/soffitta.py` (nuovo) e `blender/villette/casa.py`: la casa alta e la serra;
  - `client/src/world/apartments/villa.ts` e `apartment.ts`: arredo, giro, scala, `levels` per le case su due piani;
  - `client/src/npc/residents.ts`: gli abitanti salgono e scendono;
  - `client/src/game/villas.ts` e `night.ts`: abbaino, scala che scricchiola, rumore da un piano all'altro;
  - `shared/src/items.ts`: `ATTIC_VILLA`; il catalogo `client/src/assets/catalog/casa/villette.ts`.
- **Lavoro di altri:** `casa.py` è di fred: ora la funzione della casetta sa fare anche la casa alta. La casetta
  riesportata è identica a quella di prima, dato per dato. Le villette nel gioco sono di Davide: per le altre cinque non
  cambia niente. Appartamenti e abitanti senza `levels` fanno la strada di prima.
- **Provato** nel browser, in locale, di notte e da soli: su dalla grondaia e giù; la scala camminando nei due versi; la
  porta resta chiusa entrando dall'alto; padre, nonno e nonna che cambiano piano senza attraversare i muri; la madre
  sveglia che fa il giro; la catena dei risvegli, coi nonni che salgono a prendermi.
- **Provato anche in due:** entrato uno dall'abbaino, l'altro vede la casa aperta e il compagno al piano di sopra.
- **Non provato:** la milizia che sale la scala; portare giù per la scala la roba pesante; se la
  grondaia col cane vicino è troppo difficile (rumori e misure sono [proposta]).
- **Da sapere:** nella camera dei figli i letti sono vuoti: i bambini piccoli piangono solo dalla culla, dai genitori.
