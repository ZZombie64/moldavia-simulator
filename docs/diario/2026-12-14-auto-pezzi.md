# Auto della banda, passi 3–5: berlina in Blender, pezzi, suono e officina

- **Chi:** XVII, con Claude
- **Ramo:** `auto-pezzi` (parte da `auto-scocca`)
- **Cosa cambia per chi gioca:**
  - La berlina della banda e i suoi pezzi ora vengono da Blender (`blender/berlina/` e vicini, con il caricatore di
    Phil): stessa forma di prima, ma da qui si ritoccano lì.
  - In officina la scheda **UPGRADE** non è più vuota: categorie motore, marmitta, ruote, molle e scocca. Cliccando un
    pezzo lo si vede montato (solo chi sta al pannello), con le barre di com'è adesso e come diventa (velocità,
    ripresa, tenuta, freni, rumore: verde quello che si guadagna, rosso quello che si perde). Poi COMPRA (dalla cassa
    della banda) o MONTA (se è già della banda); i pezzi della scocca si SMONTANO. Si monta di giorno con la macchina
    sul ponte.
  - La videocamera va sul pezzo: cofano aperto per il motore, dietro e in basso per la marmitta, di lato per ruote e
    molle, tutta l'auto per la scocca. Provando motore o marmitta si sente una sgasata.
  - I pezzi cambiano la guida per tutti (li calcola chi guida): coppia e giri del motore, tenuta delle ruote, molle
    più dure e auto più bassa (al massimo 3 cm, 1 cm con minigonne o paraurti), lo spoiler spinge giù il dietro ma
    frena un po' in velocità. Peso in più col motore grosso.
  - Suono: ogni marmitta ha la sua voce (bucata ruvida, sportiva acuta, doppia piena); sportiva, doppia e un po' la
    bucata fanno i botti quando si molla il gas su di giri. Di notte le marmitte rifatte fanno più rumore per i vicini.
- **File toccati:**
  - nuovi: `blender/berlina/` (`berlina.blend` con tutti i pezzi, `berlina-banda.glb`, README),
    `blender/berlina-scassata/`, `blender/materasso-tetto/`, `blender/motore/`, `blender/marmitta/`,
    `blender/pezzo-scocca/`; `shared/src/carParts.ts` (pezzi, prezzi, effetti, `carStats`, `carBars`).
  - `vehicles/car.ts`: i pezzi della banda montati e tolti (`setParts`, `preview`, `rev`, `stats`); i numeri dei
    pezzi nella fisica (`setParts` vale subito anche quando cambia chi guida).
  - `garage/workshop.ts`, `garage/garage.ts`, `style.css`: la scheda UPGRADE.
  - `audio/sfx.ts`: `createEngine().voice(marmitta, motore)` e i botti; `game/night.ts`: rumore del motore × pezzi.
  - `shared/src/garage.ts`, `shared/src/index.ts`, `server/src/garage.ts`: azioni `part` e `unpart`,
    `GangState.carParts` (facoltativo: le bande salvate prima vanno tutte di serie).
  - `catalog/veicoli/veicoli.ts`: la variante `banda` della berlina, ruggine, materasso, motore, marmitta e scocca con
    `k.model(…)`; varianti in codice di ruote e molle. Il materasso del tetto si chiama `materasso-tetto` (c'era già
    un `materasso` fra gli esterni). `catalog/veicoli/berlina.ts` torna com'era su main: il codice del passo 2 per la
    banda è finito in Blender.
- **Lavoro di altri:** `car.ts`, officina e `garage.ts` sono di Phil; ramo rifatto sopra main dopo #17 (caricatore di
  Blender di Phil, strade a linee, motorino): `main.ts`, `assets/index.ts` e `berlina.ts` non li tocca più. Le auto del quartiere restano fatte
  dal codice e uguali. Misure della fisica (`SEDAN`, `AXLE`, `WHEEL_R`, `GANG_SEATS`) non toccate. Phil ha dato l'ok
  al modello in Blender (detto da XVII).
- **Provato:** typecheck, build, format, `npm run controllo`; in mock: la scassata e le riverniciate dal file Blender,
  tutti i pezzi montati insieme (fianco, coda, vano), la scheda UPGRADE in ogni categoria con l'anteprima; il server
  da solo (comprare, rimontare gratis, soldi che non bastano, smontare, banda senza `carParts`). Prova di guida con
  tutti i pezzi: 0–50 in 4,35 s (di serie 6,17), frenata da 79 km/h in 36 m (39,9), rollio a 85 km/h 12° senza
  ribaltarsi.
- **Non provato:** due schede insieme (comprare in una e vederlo nell'altra); il suono a orecchio (il browser dei test
  non ha audio); l'inseguimento della milizia con l'auto tutta elaborata.
- **Da decidere con Phil:** prezzi e numeri dei pezzi sono una proposta; `berlina-banda.glb` pesa 2 MB (le facce sono
  separate per lo stile a blocchi).
