# Come è fatto il progetto

Per chi si aggiunge, persone e Claude. Le regole brevi stanno in `CLAUDE.md`, il gioco in `docs/design.md`.

## Cominciare

Serve Node 22 o più recente. Non servono né Discord né password:

```powershell
npm install
copy .env.example .env
npm run dev
```

Apri in due schede, per giocare in due:

- `http://localhost:5173/?name=Ana&auto=armato&room=prova`
- `http://localhost:5173/?name=Bo&auto=forte&room=prova`

`auto` sceglie il ruolo (`autista`, `scassinatore`, `armato`, `forte`, `fred`) e fa partire la notte da sola. Senza `auto`
si resta nel menu. Una stanza nuova è una banda nuova. Pagine di servizio: `/assets.html` (tutti i modelli) e
`/style-test.html` (lo stile approvato).

La versione su Discord (`npm run live`, tunnel, Developer Portal, `.env` con le chiavi vere) la gestisce solo Phil: per
sviluppare non serve, e le chiavi non vanno chieste né passate in chat.

## Come si collabora

1. `git switch main`, `git pull`, poi un ramo per ogni cosa: `git switch -c trappole-nuove`.
2. Modifica, poi `npm run format`, `npm run typecheck`, `npm run build` e prova con due schede (`npm run piante` se hai
   toccato le case).
3. Scrivi cosa hai fatto in una voce del [diario](diario/README.md) e lancia `npm run controllo`: dice se stai pestando
   il lavoro di altri. Con Claude Code parte da solo a ogni commit e lo ferma se serve (la prima volta Claude Code chiede
   di fidarsi della cartella); chi fa commit a mano lo lancia da sé.
4. Commit, push e pull request verso `main`, con scritto cosa cambia per chi gioca e cosa hai provato.

Due persone sullo stesso file grosso si pestano i piedi: prima di mettere le mani in quelli della tabella in fondo,
ditevelo. Le scelte di gioco le fa Phil: quelle nuove entrano in `docs/design.md` come [proposta].

## I tre pezzi

```text
client/  browser: disegna, simula la fisica, legge i tasti
   │  WebSocket /api/ws: ClientMessage → · ← ServerMessage (20 fotografie al secondo)
server/  una Room per chiamata Discord: le regole, chi può fare cosa, i salvataggi
shared/  i tipi dei messaggi e tutto ciò che deve valere uguale dai due lati
```

| `shared/src/` | Cosa c'è                                                             |
| ------------- | -------------------------------------------------------------------- |
| `index.ts`    | messaggi di rete, stato del mondo, ruoli, tempi, cauzioni            |
| `gear.ts`     | attrezzi, borse, armi, vestiti, gradi, prezzi, chi può aprire cosa   |
| `items.ts`    | oggetti da rubare, trappole, `rollApartment` (cosa c'è in ogni casa) |
| `rng.ts`      | numeri a caso ripetibili                                             |

| `server/src/` | Cosa c'è                                                                  |
| ------------- | ------------------------------------------------------------------------- |
| `index.ts`    | HTTP e WebSocket: riceve i messaggi, ne controlla la forma, chiama `Room` |
| `room.ts`     | la partita: giorno, notte, porte, roba, allarme, abitanti, corpi, arresti |
| `gangs.ts`    | i salvataggi delle bande (`server/data/gangs.json`)                       |
| `tapes.ts`    | le cassette caricate per l'autoradio                                      |
| `discord.ts`  | accesso con Discord                                                       |

## Chi decide cosa

| Cosa                                                 | Chi la decide o la simula                                         |
| ---------------------------------------------------- | ----------------------------------------------------------------- |
| fasi, ruoli, soldi, porte, oggetti, allarme, arresti | il server                                                         |
| dove sono io                                         | il mio client (il server per ora si fida)                         |
| la milizia                                           | il client del capo, che manda `npcs`; gli altri la disegnano      |
| la macchina                                          | il client di chi guida, che manda `car`                           |
| chi prende un mio colpo                              | il mio client, che manda `shot`; le conseguenze le dà il server   |
| un corpo lanciato                                    | chi lancia guarda dove finisce (`landed`), gli altri si allineano |
| giro degli abitanti, vita del quartiere              | funzioni dell'orologio del server: ogni client calcola lo stesso  |
| città, bottino, serrature, trappole                  | generati da un seme, uguali per tutti                             |

Da qui la regola: se una cosa si deve vedere uguale su tutti gli schermi, o viene dal seme e dall'orologio, o passa dal
server. Mai da `Math.random`.

## Come si incastra il client

`main.ts` crea quello che dura sempre (città, case, cielo, vita del quartiere, macchina) e il ciclo dei fotogrammi. Per
ogni giorno e ogni notte crea una sessione con `createNight` (`game/night.ts`): è il direttore d'orchestra, riceve i
messaggi del server, i tasti e l'interazione con E, e chiama i pezzi.

Quasi ogni file esporta una funzione `createQualcosa(dipendenze)` che restituisce un oggetto con `update(dt)` e qualche
azione. Le dipendenze si passano da fuori; niente stato globale. In testa a quasi ogni file c'è un commento che spiega
cosa fa: leggilo prima del codice.

## Dove metto…

| Voglio aggiungere…              | Dove                                                                                                                         |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| un modello                      | `assets/catalog/<argomento>/`, poi la riga in `docs/assets.md`; si controlla in galleria                                     |
| un oggetto da rubare            | `ITEMS` in `shared/src/items.ts` e il modello `bottino-<tipo>` in `catalog/oggetti/`                                         |
| un attrezzo, una borsa, prezzi  | `shared/src/gear.ts`; il negozio è `items/wardrobe.ts`                                                                       |
| una trappola                    | `TrapKind` e probabilità in `items.ts`, effetto in `items/traps.ts`, regole in `room.ts`                                     |
| una pianta di appartamento      | `world/apartments/apartmentPlans2.ts`, poi `npm run piante`                                                                  |
| un mobile sparso nelle case     | modello in `catalog/casa/arredi.ts`, piazzamento in `world/apartments/furnish.ts`                                            |
| un comportamento degli abitanti | `npc/residents.ts`, stati in `room.ts`                                                                                       |
| un messaggio di rete            | tipo in `shared/src/index.ts`, controllo in `server/src/index.ts`, regola in `room.ts`, poi chi lo riceve in `game/night.ts` |
| un suono                        | `audio/sfx.ts` (sintetizzato, niente file)                                                                                   |
| un tasto                        | `game/night.ts`, sezione «tasti», e la tabella dei comandi in `client/index.html`                                            |
| una spia a schermo              | `game/hud.ts` e `client/index.html`                                                                                          |

## Provare senza guardare

In console, nelle pagine del gioco, c'è `__game`: `__game.net.lobby`, `__game.player.feet`, `__game.night`, `__game.loot`…
`__game.step(60)` fa avanzare di 60 fotogrammi anche con la scheda nascosta. Non ci sono test automatici del gioco:
solo `npm run piante`, i tipi e la prova con due schede.

## Cosa si tira dietro una modifica

Quanti file usano direttamente ogni pezzo (misurato con Graphify e dagli import, 14 dicembre). Più sono, più va provato.

| File                  | Lo usano | Quindi                                                                      |
| --------------------- | -------- | --------------------------------------------------------------------------- |
| `render/clay.ts`      | 47       | tocca tutto ciò che si vede: guardare gioco, galleria e test di stile       |
| `shared/src/index.ts` | circa 40 | cambia client e server insieme: typecheck e due schede                      |
| `assets/index.ts`     | 26       | tutti i modelli: guardare la galleria                                       |
| `world/physics.ts`    | 15       | giocatore, macchina, ragdoll, roba trascinata                               |
| `npc/militia.ts`      | 2        | solo `night.ts` e `lift.ts`: si può spezzare dentro senza toccare gli altri |
| `vehicles/car.ts`     | 2        | solo `main.ts` e `night.ts`: come sopra                                     |
| `game/night.ts`       | 1        | solo `main.ts`, ma lui usa quasi tutto: è qui che si scontrano i lavori     |

Fra i file non ci sono dipendenze in cerchio: teniamola così. Se due file si servono a vicenda, la parte in comune va in
un terzo.

## File grossi e debiti noti

| File                 | Righe | Nota                                                                                                                        |
| -------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------- |
| `game/night.ts`      | ~2400 | una funzione sola divisa in sezioni (`// ----`). Da spezzare una sezione per volta: prima radio e cassette, sigarette, armi |
| `npc/militia.ts`     | ~1350 | intelligenza, macchina e animazioni della milizia insieme                                                                   |
| `server/src/room.ts` | ~1350 | da separare: corpi, abitanti, macchina                                                                                      |
| `vehicles/car.ts`    | ~1070 | fisica, abitacolo e specchietti insieme                                                                                     |

- Il movimento lo decide il client: il server non controlla velocità né muri (TODO in `server/src/index.ts`).
- I salvataggi sono un file JSON solo: va bene finché gira un solo processo del server.
- Spezzando un file: un commit di soli spostamenti, poi le modifiche. Se è solo spostamento, il nome del bundle stampato
  da `npm run build` (`index-XXXX.js`) di solito non cambia: è una buona prova di non aver rotto niente.
