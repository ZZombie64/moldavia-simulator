# Il gioco su Cloudflare (gratis) al posto di Fly

- **Chi:** Phil, con Claude
- **Ramo:** `cloudflare`
- **Cosa cambia per chi gioca:** niente nel gioco; online gira su Cloudflare, piano gratuito, sempre acceso (Fly in
  prova spegneva la macchina ogni 5 minuti e la serata si perdeva).
- **File toccati:**
  - `server/src/index.ts` diviso: il cuore (stanze, ingresso, messaggi, token) va in `game.ts` senza cambiare la
    logica; `index.ts` resta l'ingresso Node (Express, ws, file statici) e carica lui il `.env`.
  - `worker.ts` (nuovo): ingresso Cloudflare, un Durable Object con tutte le stanze; `cloudflare.d.ts` i tipi che usa.
  - `socket.ts` (nuovo): la connessione vista dalla stanza; `room.ts` cambia solo l'import del tipo.
  - `gangs.ts`: il salvataggio passa da un «magazzino» (`setGangStore`): file con Node (`gangsFile.ts`, stessa
    scrittura sicura di prima), spazio del Durable Object su Cloudflare. Letto al primo uso invece che all'avvio.
  - `tapes.ts`: solo la logica (chi può caricare, controllo audio, nome); le rotte Express in `tapesExpress.ts`, quelle
    Cloudflare in `worker.ts`. Stessi messaggi e codici di prima.
  - `env.ts`: legge `process.env` al momento (su Cloudflare ci finiscono variabili e secret).
  - `wrangler.toml`, `.github/workflows/cloudflare.yml`, `docs/cloudflare.md` nuovi; tolti Dockerfile, `fly.toml`,
    l'azione e la guida di Fly. README e CLAUDE.md aggiornati.
- **Lavoro di altri:** `index.ts`, `tapes.ts`, `gangs.ts` sono di Phil e FredXVII (slider e lingua: i testi `L(…)`
  delle cassette restano identici); logica spostata, non cambiata.
- **Provato:** typecheck; con `wrangler dev` (Cloudflare in locale) due schede nella stessa stanza, notte partita,
  posizioni dell'altro che arrivano (~16 al secondo), fine notte salvata e ritrovata dopo aver spento e riacceso;
  cassetta caricata e riscaricata (4096 byte, audio/mpeg), rifiuto senza chiave, 404. Con Node (`npm run dev`): notte
  e salvataggio in `gangs.json` come prima. Limite gratuito: 350.000 messaggi a un Worker di prova senza errori.
- **Pubblicato:** prima pubblicazione a mano con i salvataggi di Fly come seme (`GANGS_SEED`, scritto nello spazio
  del Durable Object al primo avvio; provato in locale che resta dopo un riavvio senza seme). Online: `/api/health`
  risponde, il client arriva, il WebSocket risponde e rifiuta gli utenti finti.
- **Dopo la prima pubblicazione:** ripubblicato senza seme, come farà l'azione: le 2 bande restano (`/api/health` ora
  dice anche quante bande ci sono). Le cassette si scaricano senza copiare il file (un solo oggetto tiene tutte le
  stanze in 128 MB). Il Worker di prova del limite è stato cancellato.
- **Per Davide:** la PR 21 aggiunge `case 'grocery'` allo switch dei messaggi, che ora sta in `server/src/game.ts`.
- **Non provato:** dentro Discord su Cloudflare (dopo la prima pubblicazione); una serata lunga vera.
