# Moldavia Simulator

Gioco co-op 3D in prima persona, ambientato a Chișinău negli anni '90, che gira come **Discord Activity** (app web dentro un iframe di Discord).
Genere: furti in banda co-op, caotico e comico. Progetto originale: nomi, mondo e asset sono nostri.

## Struttura

| Cartella  | Cosa contiene                                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| `client/` | Vite + TypeScript + Three.js + `@discord/embedded-app-sdk`. Login Discord, scena, input, rete.             |
| `server/` | Node + Express + `ws`. Scambio del codice OAuth (il secret sta solo qui) e stanze di gioco in tempo reale. |
| `shared/` | Contratto di rete (tipi dei messaggi, costanti) usato da client e server.                                  |

**Ti sei appena aggiunto?** Leggi [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md): avvio, struttura del codice, dove mettere
le cose nuove. Se usi Claude Code, le regole le prende da solo da `CLAUDE.md`.

Una stanza corrisponde a un'istanza dell'Activity (`discordSdk.instanceId`): chi è nella stessa chiamata gioca insieme.

## Sviluppo locale (senza Discord)

```powershell
npm install
copy .env.example .env
npm run dev
```

Apri http://localhost:5173. Fuori da Discord il client va in **modalità mock** (utente finto, stanza `local-dev`).
Apri più schede per simulare più giocatori; `?name=Pippo&room=test` per scegliere nome e stanza.
La modalità mock è accettata dal server solo con `ALLOW_MOCK_AUTH=true`.

## Metterlo su Discord

1. [Developer Portal](https://discord.com/developers/applications) → New Application, nome «Moldavia Simulator».
2. **OAuth2**: copia Client ID e Client Secret in `.env` (`VITE_DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`) e
   aggiungi un redirect qualsiasi (es. `https://127.0.0.1`): serve solo perché l'OAuth sia valido.
3. **Activities → Settings**: abilita le Activities.
4. `npm run live`: build e server di produzione sulla porta 8787, senza utenti finti, con un salvataggio suo in
   `server/data/live`. Può girare insieme a `npm run dev`.
5. Un tunnel HTTPS: `cloudflared tunnel --url http://localhost:8787`.
6. **Activities → URL Mappings**: `/` → l'host del tunnel (senza `https://`).
7. In Discord entra in un canale vocale → Activities → Moldavia Simulator.

Il tunnel di prova cambia indirizzo a ogni avvio: va riaggiornato negli URL Mappings. Si gioca finché PC, server e
tunnel restano accesi.

### Indirizzo fisso e avvio da solo

Si fa una volta, sul PC che ospita il gioco, con [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel)
(gratis per uso personale, serve un account). L'indirizzo resta quello finché non si cambia nome al PC o alla rete.

1. Una copia del progetto in una cartella che non si tocca, diversa da quella dove si sviluppa (il server serve
   `client/dist` dal disco): `git clone`, `npm ci`, poi dentro il `.env` e, se ci sono già salvataggi, la cartella
   `server/data/live`.
2. `npm run live` una volta, per vedere che parta. Poi si chiude.
3. `npm run live:avvio`: da lì in poi il server parte quando si accede a Windows, in una finestra ridotta a icona, e
   riparte se cade. Per toglierlo: `npm run live:avvio -- -Togli`.
4. Installa [Tailscale](https://tailscale.com/download), accedi, poi `tailscale funnel --bg 8787`. Se lo chiede, si
   abilita Funnel dalla pagina che apre. Stampa l'indirizzo, tipo `https://nome-pc.nome-rete.ts.net`, e torna attivo da
   solo dopo un riavvio.
5. **Activities → URL Mappings**: `/` → quell'indirizzo, senza `https://`. È l'ultima volta.

Per aggiornare il gioco: chiudi la finestra del server, `git pull`, `npm ci`, `npm run live` (o riavvia il PC). I
salvataggi restano. Il PC deve essere acceso e non in sospensione.

YouTube dentro Discord è bloccato: U apre la canzone nel browser; nel gioco suonano le stazioni e
i file audio caricati con Y.

## Comandi

| Comando              | Cosa fa                                                  |
| -------------------- | -------------------------------------------------------- |
| `npm run dev`        | client (5173) + server (3001) con hot reload             |
| `npm run typecheck`  | controllo tipi di tutti i pacchetti                      |
| `npm run build`      | build del client e bundle del server                     |
| `npm run live`       | versione per Discord: build e server sulla porta 8787    |
| `npm run live:avvio` | la fa partire da sola quando si accede a Windows         |
| `npm start`          | server di produzione, che serve anche il client buildato |
| `npm run piante`     | controlla le piante e i mobili degli appartamenti        |
| `npm run format`     | Prettier                                                 |

## Stato

Design: `docs/design.md`. Stile: plastilina sotto filtro VHS (`docs/stile/`, pagina `/style-test.html`).

**M1 – Mondo (fatto):** blocco di Ciocana generato da seed con palazzi chiusi, lampioni al sodio, cortili;
camminata con collisioni (Rapier); un palazzo con la scala percorribile su 5 piani; compagni come pupazzi
di plastilina; torcia (F) e sovrimpressione della videocamera.

**M2–M4 (prima versione):** menu, lobby con ruoli unici, pronto e avvio del capo; si nasce nella base.
40 appartamenti con arredamento e bottino da seed, porte da scassinare, inventario a forme (TAB), roba in
braccio, deposito al banco e chiusura della notte alla lavagna; resoconto all'alba, cassa della banda
e negozio, salvati in `server/data/gangs.json`. Rumore e allarme dei vicini, milizia che arriva in
macchina, perlustra, insegue e arresta; ragdoll e visuale da spettatore; cauzioni e reset della banda.
Suoni sintetizzati, falene e lucciole, disturbi VHS. Screenshot in `docs/m2/`.

**Giorno e notte (prima versione):** si nasce nel garage della banda, di giorno, e si gira il quartiere
senza rischi. Nel garage la lavagna con la mappa (ruoli, soffiate, «usciamo stanotte») e il bancone dello
Zio Tolea, il ricettatore, con gli upgrade a 3 livelli. M tira fuori la mappa di carta: palazzi
numerati come quelli veri, arancioni quelli aperti stanotte (3 su 6, a caso), soffiate con lettera e indirizzo. All'alba si torna
al garage e riparte il giorno. Il quartiere è vivo (`client/src/npc/life.ts`): passanti, nonne, domino,
bambini, mercatini, macchine e filobus, cani, gatti e piccioni.

**Macchina (prima versione):** la berlina della banda davanti al garage, con fisica a raggi di Rapier
(`client/src/vehicles/car.ts`): E per salire (il primo guida), W/S, A/D, spazio freno a mano, H clacson, V visuale.

**Asset:** tutti i modelli stanno in `client/src/assets/` (lista in `docs/assets.md`); per vederli
`http://localhost:5173/assets.html`.

Prova veloce in locale: `http://localhost:5173/?name=Vasile&auto=scassinatore` in una scheda e
`?name=Ion&auto=forte` in un'altra (entrano, scelgono il ruolo e partono da sole).

Il movimento è ancora deciso dal client (vedi TODO in `server/src/index.ts`).
