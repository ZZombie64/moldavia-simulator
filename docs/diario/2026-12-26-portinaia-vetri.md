# La portinaia dietro i vetri

- **Chi:** Phil, con Claude
- **Ramo:** `portinaia-vetri`
- **Cosa cambia per chi gioca:** la guardiola della portinaia è rifatta: vetri grandi e davvero trasparenti, banco basso,
  una lampada sopra di lei, il telefono sugli elenchi, la radiolina, il tè, il calendario, la coperta sulla sedia. Dal
  portone e dall'androne si vede lei che dorme: testa ciondoloni, petto e spalle che salgono con la russata, un braccio che
  penzola, ogni tanto un sobbalzo. Negli ultimi 6 secondi di sonno si capisce che sta per svegliarsi: il russare si
  strozza, si agita, un grugnito, due colpi di tosse, un occhio aperto, si stiracchia; finché non ha finito non vede
  nessuno. Prima di riaddormentarsi sbadiglia e la testa cala, ma lì ci vede ancora. Lo stesso fanno i custodi di
  municipio, chiesa e mercato di Navi e il vignaiolo. I tempi non cambiano: 25 secondi sveglia, 50 che dorme.
- **File toccati:** `blender/scale/guardiola.py` e i suoi `.glb`; `game/doze.ts` (nuovo: pose, preavviso e versi, dall'ora
  della notte), `game/porters.ts`, `game/booths.ts` (nuovo: i vetri, un oggetto a parte perché cotti nella città diventano
  scuri; ci sono solo coi palazzi aperti), `game/night.ts` e `night/homes.ts`, `audio/sfx.ts` (cinque versi sintetizzati),
  `assets/gente.ts` (la palpebra sinistra ha un osso suo, per aprire un occhio solo: vale per tutta la gente e da ferma
  non cambia niente), `catalog/citta/scalaPortinaia.ts`, `world/city/building.ts` (solo le righe della guardiola)
- **Lavoro di altri:** la guardiola di fred e i turni di Davide: ingombro, urti, porta, punti `sedia` e `telefono`, da dove
  guarda, quanto vede e per quanto sono quelli di prima. Il vetro resta un muro per i colpi
- **Provato nel gioco:** al palazzo 10, di notte: dal portone si vede attraverso i vetri, il sonno, il risveglio e la
  stiracchiata; da sveglia vede chi entra e chiama la milizia
- **Provato:** foto in Blender del palazzo 10 e dei tre custodi di Navi, con le pose e la geometria vere del gioco, in vari
  momenti del giro, dal portone e da davanti. Un giro intero senza schermo a 60 fotogrammi al secondo: ogni verso parte una
  volta al suo secondo, e chi sta nell'androne è visto solo nei 25 secondi da sveglia. Gli urti e i percorsi della città
  sono identici a prima.
- **Non provato:** nel gioco vero (luci e filtro del gioco, vetri di notte e di giorno, due giocatori insieme). I versi non
  li ha ascoltati nessuno: ne è stato solo confrontato il volume con quello della russata. Il vignaiolo in cantina non è
  stato fotografato: usa lo stesso modello e le stesse pose del guardiano del mercato
