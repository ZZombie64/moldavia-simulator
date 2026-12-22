# La città principale rifatta, e il motorino che porta la roba

- **Chi:** Phil, con Claude (sette agenti in parallelo per la città, il motorino a parte)
- **Ramo:** `citta-arredo`
- **Cosa cambia per chi gioca, in città:** cortili, prati e davanti dei palazzi non sono più vuoti: tettoie con le nonne,
  voliera, ping-pong, cinema all'aperto, orso di cemento con la fisarmonica, piazzetta col busto davanti alla casa della
  cultura, gru e baracca al cantiere, autobus diventato casa, campo di girasoli. Negozi, scuola, casa della cultura,
  magazzino, centrale e asilo hanno finestre, porte, tende e insegne vere. Strade con rattoppi, buche, tombini e
  pozzanghere; vialetti di lastre, terra battuta dove si cammina, pioppi e noci, siepi lungo la strada.
- **Modelli:** una trentina rifatti in Blender con lo stesso id (giochi dei cortili, banchi del mercato, box, pergola,
  bicicletta, fuoristrada della milizia, siepi…) e una cinquantina nuovi. Elenco in `docs/assets.md`
- **Il motorino:** modello nuovo in Blender. Dietro ci si lega un oggetto pesante (televisore, termosifone, tappeto,
  damigiana, samovar, server) con E; pesa, si parte più piano e si impenna prima; se Fred cade la roba resta per terra;
  riportato al garage, all'alba si vende
- **Sistemato strada facendo:** l'altalena ora dondola col bambino sopra; la scuola e il campanile di Navi avevano appeso
  il gioco della campana, ora hanno una campana di bronzo; due saracinesche del magazzino uscivano dal muro
- **File toccati:** `blender/citta/*.py`, `client/src/assets/catalog/citta/` e `veicoli/`, `client/src/world/city/`
  (`quartiere-ovest.ts`, `quartiere-est.ts`, `suolo.ts` nuovi; `small.ts`, `pavement.ts`, `streets.ts`, `terrain.ts`,
  `courtyards.ts`), `npc/life.ts`, `vehicles/moped.ts`, `items/loot.ts`, `game/night.ts`, `server/src/room.ts`,
  `shared/src/index.ts`
- **Decisioni prese da Claude, da confermare:** il motocoltivatore sul motorino non ci sta; un oggetto alla volta; se il
  motorino resta lontano dal garage all'alba il carico non si vende
- **Peso:** triangoli della città +4%; nella vista del mercato da 2,4 a 3,3 milioni, nelle altre circa come prima
- **Provato:** legare, riprendere, guidare carichi, cadere, rilegare e vendere all'alba; foto di giorno e di notte dei
  posti nuovi; niente davanti a porte, strade, sentieri e giri dei cani (controllo sui numeri)
- **Non provato:** in più giocatori (il carico visto dagli altri), dentro Discord, su un computer lento, un inseguimento
  della milizia fra le cose nuove, un giro con la berlina (le strade sono provate col motorino)
