# Progetto: Moldavia Simulator (Discord Activity co-op 3D)

- Monorepo npm workspaces: `client/` (Vite + Three.js + Rapier + Embedded App SDK), `server/` (Express + ws), `shared/` (contratto di rete).
- Client: `render/` (plastilina, luci, VHS, insetti, cielo), `world/` (città da seed, appartamenti, scale, fisica, navigazione, vita del quartiere), `game/` (giocatore, sessione di giorno e di notte, mappa, bottino, inventario, milizia, ragdoll), `ui/` (menu, lobby, impostazioni), `audio/` (suoni sintetizzati).
- La fase `lobby` del server è il giorno, vissuto nel mondo 3D; `night` la notte.
- La macchina della banda (`vehicles/car.ts`): la simula solo il client di chi guida (corpo dinamico ricreato, non cambiato di tipo); il server tiene posti e ultima posizione.
- Corpi (morti, storditi, sollevati, lanciati): stato in `world.bodies` sul server, ragdoll su ogni client; chi spara o lancia manda `landed` e gli altri si allineano (`items/lift.ts`, `npc/streetBodies.ts`).
- Il server decide fasi, ruoli, porte, oggetti, allarme, chiamate e arresti; la milizia la simula il client del capo. Bottino e serrature sono deterministici (`rollApartment` in `shared`).
- Attrezzi, borse, armi, gradi e prezzi: `shared/src/gear.ts`. Il terreno è una formula (`client/src/world/city/terrain.ts`): all'aperto mai dare per scontato y = 0, usare `city.heightAt(x, z)`.
- Prova rapida: `?name=X&auto=<ruolo>` entra, sceglie il ruolo e parte da sola; i dati delle bande in `server/data/` (ignorato da git).
- Ogni messaggio fra client e server passa da `shared/src/index.ts`: modificare lì i tipi, mai duplicarli.
- Il secret Discord resta solo nel server: solo `VITE_DISCORD_CLIENT_ID` ha il prefisso `VITE_`.
- Porta del server: `SERVER_PORT` (non `PORT`, che il preview dell'app imposta a 5173).
- Prima di dire che una modifica è fatta: `npm run typecheck` e `npm run build`; per il gameplay, prova in modalità mock con due schede. Se tocca le piante o l'arredo delle case, anche `npm run piante`.
- Ogni modello visibile (mobili, macchine, oggetti di strada…) sta nella libreria `client/src/assets/` (`catalog/*.ts`) e si piazza con `stampAsset` (statico) o `assetMesh` (mobile): mai modellarlo a mano in `world/` o `game/`. Elenco e stato in `docs/assets.md`; galleria su `/assets.html`. Davanti = +x, origine a terra.
- Stile deciso: plastilina sotto filtro VHS. Tutto ciò che si vede usa `clayMaterial` (`client/src/render/clay.ts`), mai i materiali di default di Three.js; niente bloom.
- `THREE.ColorManagement.enabled = false` e output lineare, come nel test di stile approvato (`client/style-test.html`).
- Il design sta in `docs/design.md`: aggiornarlo quando Phil decide qualcosa ([deciso] / [proposta] / [aperto]).
- Gioco originale: niente nomi, personaggi, asset o look presi da giochi esistenti.
