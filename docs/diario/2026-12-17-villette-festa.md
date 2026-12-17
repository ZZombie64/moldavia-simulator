# Le villette: la festa di nozze

- **Chi:** Davide, con Claude
- **Ramo:** `villette-festa`
- **Cosa cambia per chi gioca:**
  - **Quando:** una notte su quattro c'è una festa di nozze in una delle quattro villette sulla strada sterrata.
    Il tendone con le lampadine sta sul prato davanti al cancello, perché il cortile davanti è largo due metri.
  - **Chi c'è:** due tavolate, la banda che suona una hora, gli sposi, i padrini, la famiglia e gli invitati. Tutti
    sono fuori e svegli: in casa non dorme nessuno e la porta è aperta. La nonna fa avanti e indietro dalla cucina
    coi piatti.
  - **I vestiti:** si entra vestiti bene, con giacca di pelle, cappotto, giacca della NAVI, nera o bianca, e scarpe
    non da ginnastica. Vestiti male, la prima volta ti squadrano. La seconda chiamano il padre della sposa, ed è
    rissa.
  - **Cosa fa scoppiare la rissa:** chi ti vede con della roba in mano, con l'arma fuori, in casa, o mentre prendi
    qualcosa. Le buste del regalo (450 lei) stanno sul cuscino dei padrini, che lo guardano a turno.
  - **La musica:** finché suona, il rumore non arriva ai vicini.
  - **La hora:** ogni due minuti, per mezzo minuto, chi è sotto il tendone viene preso per mano e balla. In quel
    tempo non può fare altro, e chi balla non guarda niente.
  - **La rissa:** la musica tace, le donne strillano, gli uomini inseguono e menano (un pugno ogni 6 secondi al
    massimo). Dopo 45 secondi il miliziano invitato chiama i colleghi.
- **File toccati:**
  - `client/src/game/party.ts` (nuovo): la festa.
  - `shared/src/items.ts`: `partyVilla`, `VILLA_BUILDINGS`, l'oggetto `regalo`.
  - `shared/src/index.ts`: il messaggio `partyCaos`, `world.partyCaos`, la colpa `festa`.
  - `server/src/room.ts`, `game.ts`: porta aperta alla festa, la rissa, la chiamata in ritardo. Gli abitanti della
    casa della festa vengono ignorati.
  - `client/src/world/apartments/villa.ts`: dove sta ogni cosa della festa (`PARTY`) e il posto delle buste.
  - `client/src/audio/sfx.ts`: la banda (`sfx.band`).
  - `client/src/game/night.ts`, `blame.ts`, `net/net.ts`, `items/loot.ts`, `npc/residents.ts`,
    `world/city/plan.ts` (controlla all'avvio che le casette siano quelle di `VILLA_BUILDINGS`).
  - `assets/catalog/oggetti/bottino.ts`: `bottino-regalo` usa il cuscino di fred.
- **Lavoro di altri:**
  - `world/city/plan.ts` (della mappa): solo un controllo in più, come quelli dello Sputnik e del negozio di vestiti.
  - `bottino.ts`: aggiunto il modello del regalo, il resto è com'era.
  - I modelli di fred sono usati, non toccati.
- **Provato:** typecheck, build e `npm run piante`. Nel gioco, con una sola scheda e con bande di prova alla notte 6
  (solo in `server/data/`):
  - la festa si vede (tendone, tavolate, banda, nonna sul portichetto);
  - la hora mi prende e mi fa girare, e gli invitati ballano in cerchio;
  - prendere le buste davanti alla madrina fa scoppiare la rissa: mi stendono e la colpa esce scritta a tutti;
  - da vestito male prima l'occhiata e poi la rissa;
  - la milizia chiamata dopo la rissa.
- **Non provato:**
  - due schede insieme;
  - la nonna che ti vede in casa;
  - la musica che copre il rumore (la regola è una riga, non l'ho misurata);
  - la pausa fra i pugni dopo la modifica.
- **Non fatto (resta):**
  - le casse di vino e il maiale da rubare;
  - gli strumenti della banda (`strumenti-banda`) a parte: i musicisti di fred li hanno già addosso.
  - Poi il cortile con la macchina (`villette-cortile`).
