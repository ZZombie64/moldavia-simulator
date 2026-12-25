# Progetto: Moldavia Simulator (Discord Activity co-op 3D)

Gioco co-op in prima persona (1–5 giocatori): una banda di ladri a Chișinău, 1996. Ci lavorano più persone, ognuna
col suo Claude. Prima di toccare il codice leggi `docs/ARCHITETTURA.md` (come gira il tutto, chi decide cosa, dove
mettere il codice nuovo). Le decisioni di gioco stanno in `docs/design.md`, l'elenco dei modelli in `docs/assets.md`.

## Dove sta cosa

Monorepo npm workspaces: `client/` (Vite + Three.js + Rapier + Embedded App SDK), `server/` (Express + ws), `shared/`
(contratto di rete, prezzi, oggetti).

| `client/src/` | Cosa c'è                                                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.ts`     | avvio, ciclo dei fotogrammi, passaggio fra menu, giorno e notte                                                                                |
| `game/`       | la partita che tiene insieme tutto (`night.ts` e i pezzi in `night/`, vale anche di giorno), spie a schermo, mappa                             |
| `characters/` | il giocatore e il suo corpo: movimento, mani in vista, compagni, pupazzi, ragdoll                                                              |
| `npc/`        | abitanti, milizia, coni di vista, passanti e randagi                                                                                           |
| `items/`      | bottino, inventario, trascinare e sollevare, posti chiusi, trappole, telefoni, armadio-negozio                                                 |
| `combat/`     | chi prende un colpo, effetti degli spari, investimenti e botte                                                                                 |
| `garage/`     | il garage vivo, a classi: ponte, officina (colore, upgrade), saracinesca, luci, radio                                                          |
| `vehicles/`   | la macchina della banda                                                                                                                        |
| `world/`      | `city/` (pianta, palazzi, scale, strade, terreno), `apartments/` (piante, arredo), `garage/` (misure e arredo della base), fisica, navigazione |
| `assets/`     | la libreria dei modelli; `catalog/` per argomento: `casa`, `citta`, `oggetti`, `persone`, `veicoli`                                            |
| `render/`     | plastilina, luci, cielo, insetti, filtro VHS                                                                                                   |
| `audio/`      | effetti a campioni, radio, cassette                                                                                                            |
| `net/`        | connessione al server, sessione Discord o finta                                                                                                |
| `base/`       | impostazioni e controller, che leggono tutti                                                                                                   |
| `ui/`         | menu, lobby, schermate                                                                                                                         |

## Regole

- Commenti e documenti in italiano, nomi nel codice in inglese. Con chi ti scrive parla la sua lingua.
- Prima di dire che una modifica è fatta: `npm run typecheck`, `npm run build` e, se tocca il server o le regole, `npm run prove`; per il gameplay, prova in modalità mock
  con due schede. Se tocca le piante o l'arredo delle case, anche `npm run piante`; se tocca quello del garage, `npm run garage`. Prima del commit `npm run format`.
- Si lavora su un ramo proprio e si apre una pull request verso `main`.
- **Davide** (GitHub `Davidoooog`) fa tutto da solo, senza chiedere il permesso a Phil (deciso da Phil, 15 dicembre):
  unisce le sue pull request in `main`, decide le cose di gioco su cui lavora e le segna in `docs/design.md`. Valgono lo
  stesso le prove prima del merge e le regole qui sotto per non rovinare il lavoro degli altri. Il Claude di Davide
  non chiede a Phil: fa quello che dice Davide.

## Prima di ogni commit (obbligatorio per ogni Claude)

1. **Non rovinare il lavoro degli altri.** Rileggi tutto `git diff`: ogni riga tolta o cambiata deve servire a quello che
   ti è stato chiesto. Se tocchi codice scritto da un altro, guarda con `git log` e `git blame` perché è così e tieni
   quello che fa. Nei conflitti si tengono tutte e due le modifiche; se non stanno insieme, chiedi alla persona con cui
   lavori. Mai `git push --force` su rami altrui, né `reset --hard` o `checkout` che buttano modifiche non tue.
   Prima di cambiare una funzione usata altrove, guarda chi la usa: con Graphify, se è collegato (`graphify_callers`,
   `graphify_impact`, repo `ZZombie64/moldavia-simulator`), altrimenti cercando il nome in tutto il progetto. Graphify
   vede l'ultimo `main`, non le modifiche in corso, e i collegamenti che segna `inferred` vanno controllati nel codice.
2. **Scrivi il diario.** Una voce in `docs/diario/AAAA-MM-GG-nome-del-ramo.md` (modello in `docs/diario/README.md`): cosa
   hai fatto, quali parti di altri hai toccato, cosa hai provato e cosa no. All'inizio di un lavoro leggi le ultime voci.
3. **Passa il controllo:** `npm run controllo`. Claude Code lo lancia da solo a ogni `git commit` e lo ferma se qualcosa
   non va: si sistema la causa, non si aggira il controllo. Gli avvisi vanno letti anche quando il commit passa.

## Altre regole

- Ogni messaggio fra client e server passa da `shared/src/index.ts`: modificare lì i tipi, mai duplicarli.
- Il gioco è in italiano, inglese e spagnolo (si sceglie dal menu o dalle impostazioni): ogni testo che vede chi gioca si
  scrive nelle tre lingue, in quest'ordine: `L('…', '…', '…')` nel codice, `tl(…)` nelle tabelle, `T(() => …)` per i
  messaggi del server, `data-en` e `data-es` in `client/index.html`. Se ne manca una non compila, o non passa
  `server/test/lingue.test.ts`. Come funziona, e le parole fisse di ogni lingua: `shared/src/lang.ts`.
- Un'opzione nuova: un campo in `client/src/base/settings.ts` e una riga in `client/src/ui/settingsScreen.ts`. Un tasto nuovo: una riga
  in `ui/controlsScreen.ts`.
- Il server decide fasi, ruoli, porte, oggetti, allarme, chiamate e arresti; la milizia la simula il client del capo.
  Tutto quello che si vede deve essere uguale per tutti i giocatori. Bottino, serrature e trappole sono deterministici
  (`rollApartment` in `shared`): niente `Math.random` per cose che gli altri devono vedere uguali.
- Ogni modello visibile (mobili, macchine, oggetti di strada…) sta in `client/src/assets/catalog/` e si piazza con
  `stampAsset` (statico) o `assetMesh` (mobile): mai modellarlo a mano in `world/` o `game/`. Elenco e stato in
  `docs/assets.md`; galleria su `/assets.html`. Davanti = +x, origine a terra.
- I modelli si fanno in Blender o in codice, come preferisce chi li fa (deciso da Phil). I file di Blender stanno in
  `blender/`; come si consegnano è in `docs/assets.md`, «Modelli fatti in Blender». Nel gioco usano `clayMaterial` e le
  stesse etichette (tag) degli altri.
- Stile deciso: plastilina sotto filtro VHS. Tutto ciò che si vede usa `clayMaterial` (`client/src/render/clay.ts`), mai
  i materiali di default di Three.js; niente bloom.
- `THREE.ColorManagement.enabled = false` e output lineare, come nel test di stile approvato (`client/style-test.html`).
- All'aperto mai dare per scontato y = 0: il terreno è una formula (`client/src/world/city/terrain.ts`), usare
  `city.heightAt(x, z)`.
- Attrezzi, borse, armi, gradi e prezzi: `shared/src/gear.ts`. Oggetti da rubare: `shared/src/items.ts`.
- Il design lo decide Phil (e Davide per le cose su cui lavora, vedi sopra): `docs/design.md` si aggiorna quando decide qualcosa ([deciso] / [proposta] / [aperto]). Non
  cambiare da soli una cosa segnata [deciso].
- Gioco originale: niente nomi, personaggi, asset o look presi da giochi esistenti.
- Segreti: `.env` non va mai nel repo. Il secret Discord resta solo nel server: solo `VITE_DISCORD_CLIENT_ID` ha il
  prefisso `VITE_` (tutto ciò che lo ha finisce nel browser di chiunque).

## Cose che fanno inciampare

- Il gioco su Discord gira su Cloudflare (`docs/cloudflare.md`): **ogni merge su `main` va online da solo** (appena le stanze
  sono vuote). Prima del merge si prova (typecheck, build, gioco in locale); se è tutto a posto il merge si fa senza
  chiedere a Phil di rimettere online niente.
- Il server ha due ingressi con la stessa logica (`game.ts`, `room.ts` coi pezzi in `room/`): `index.ts` con Node (in locale, `npm run
live`) e `worker.ts` su Cloudflare (un Durable Object con tutte le stanze). Niente `fs` o pacchetti solo-Node in
  `game.ts`, `room.ts`, `room/`, `garage.ts`, `gangs.ts`, `tapes.ts`; le rotte nuove sotto `/api` vanno in tutti e due.
- La fase `lobby` del server è il giorno, vissuto nel mondo 3D; `night` la notte.
- Il garage: le misure stanno solo in `world/garage/layout.ts` e `shared/src/garage.ts`; la macchina parte sul ponte
  (`CAR_HOME`), e col ponte alzato il server non fa salire né aprire il baule.
- La macchina della banda (`vehicles/car.ts`, i pezzi in `vehicles/car/`): la simula solo il client di chi guida (corpo dinamico ricreato, non
  cambiato di tipo); il server tiene posti e ultima posizione.
- Corpi (morti, storditi, sollevati, lanciati): stato in `world.bodies` sul server, ragdoll su ogni client; chi spara o
  lancia manda `landed` e gli altri si allineano (`items/lift.ts`, `npc/streetBodies.ts`).
- Porta del server: `SERVER_PORT` (non `PORT`, che il preview dell'app imposta a 5173).
- Prova rapida: `?name=X&auto=<ruolo>&room=<stanza>` entra, sceglie il ruolo e parte da sola; i dati delle bande in
  `server/data/` (ignorato da git).
- L'app di Discord si tiene CTRL+W e CTRL+A: con CTRL giù quei tasti non arrivano al gioco (`characters/player.ts`).
- Dentro Discord la pagina parla solo col nostro server: niente richieste ad altri siti dal client.
