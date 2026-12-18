# La scala crollata (palazzo 18)

- **Chi:** Davide, con Claude
- **Ramo:** `scala-crollata` (lavoro 18 della lista di Davide, il secondo dei tre tipi di scala)
- **Cosa cambia per chi gioca:** nel palazzo 18, le notti che è aperto, la prima rampa del quinto piano è crollata:
  mucchio di macerie, gradini appesi, cartello, e al piede la barricata di rottami. Il Forte la sfonda tenendo E per
  12 s (molto rumore); poi dal buco si sale sulle macerie a mani vuote. Con roba in mano il buco resta chiuso. Finché
  la barricata è in piedi la milizia non sale; sopra le case sono più ricche.
- **File:** `pianta.json` (`"scala": "crollata"` su c12), `shared/src/items.ts` (`COLLAPSED_STAIRS`, `aboveCollapse`,
  più case ricche sopra), `shared/src/index.ts` (messaggi `barricade`, `world.barricades`, rumore `barricata`),
  `server/src/game.ts` e `room.ts` (`barricade`: solo il Forte, una volta per notte), `client/src/net/net.ts`,
  `world/city/stairwell.ts` (la rampa crollata al posto della prima rampa; lì niente muretto fra le rampe),
  `world/city/building.ts` (dove sta la barricata), `world/nav.ts` (la milizia non passa finché è in piedi),
  `game/barricades.ts` (nuovo), `game/night.ts`, `game/blame.ts`.
- **Lavoro di altri:** `world/city/stairwell.ts`, `building.ts` e `nav.ts` sono della città di Phil: solo il caso
  della rampa crollata, le altre scale restano come sono. Il bottino in `rollApartment`: cambia solo la soglia dei
  ricchi sopra la crollata, gli altri appartamenti tirano gli stessi numeri di prima. I modelli di fred usati come sono.
- **Scelte:** la barricata è al piede del mucchio, spostata 40 cm verso il muro: sul pianerottolo di mezzo non c'era
  modo di attraversarla, e centrata nel vano il buco finiva sotto l'altra rampa, che batte in testa. I 40 cm che
  restano dall'altra parte li chiude un urto. L'urto sopra il buco è a 2,5 (nel modello il buco è alto 2,1).
- **Provato:** typecheck, build, piante. Nel gioco (palazzo 18 aperto con `city.setNight`): a mani vuote salgo le
  macerie fino alla barricata e lei mi ferma; la scritta per il Forte; tenendo E la barra cresce fino in fondo e la
  barricata viene giù (il server la segna); dal buco su per le macerie e i gradini appesi fino al pianerottolo di
  mezzo; con le mani piene l'urto del buco si accende e c'è la scritta. Milizia: col vecchio percorso nessuna strada
  per il sesto piano con la barricata in piedi, sì da sfondata, il terzo piano sempre. Due schede: l'altro la vede
  venire giù e la strada della milizia si apre anche da lui. Bottino: sopra in media 10,3 oggetti, sotto 7,8.
- **Non provato:** salire davvero con un oggetto trascinato (la pagina di prova va a 1 fotogramma al secondo), il
  cartello visto da vicino, la milizia che arriva fisicamente fino alla barricata.
