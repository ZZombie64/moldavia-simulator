# Il gioco sempre acceso su Cloudflare

Il gioco gira su Cloudflare, piano gratuito, all'indirizzo `moldavia.moldavia-sim.workers.dev` (su Discord: URL
Mappings, `/` → quell'host). A ogni merge su `main` l'azione `.github/workflows/cloudflare.yml` costruisce il client e lo
pubblica; prima aspetta che non ci siano stanze aperte (al massimo 2 ore). Sulle pull request controlla solo che tutto
si costruisca.

## Come è fatto

- `wrangler.toml`: il Worker `moldavia`. I file di `client/dist` li serve Cloudflare da solo (non contano nel limite
  gratuito); tutto quello che sta sotto `/api` va al Worker.
- `client/public/_headers`: i file in `/assets/` hanno nel nome un codice che cambia col contenuto, quindi il browser li tiene
  un anno senza richiederli. La pagina invece si chiede ogni volta, così un aggiornamento arriva subito.
- `server/src/worker.ts`: il Worker manda `/api` a **un solo Durable Object** («main»), che fa quello che faceva il
  processo Node: tiene in memoria tutte le stanze (`game.ts`, `room.ts`) e i salvataggi delle bande nel suo spazio
  (chiave `gangs`, lo stesso JSON di `gangs.json`: un salvataggio per «idUtente/posto»; le chiavi senza «/» sono le bande
  di prima, una per server Discord, tenute come copia).
- Lo stesso codice gira in locale con Node (`server/src/index.ts`, `npm run dev`, `npm run live`): cambia solo il
  trasporto (socket, file dei salvataggi, rotte HTTP). Chi tocca il server non deve usare `fs` o pacchetti solo-Node
  nella logica, e una rotta nuova sotto `/api` va messa sia in `index.ts` sia in `worker.ts`.
- Il Client Secret di Discord è un secret del Worker (`wrangler secret put`), mai nel repo; l'ID dell'app è pubblico ed
  è in `wrangler.toml`.

- L'antenna (`server/src/antenna.ts`, `/api/antenna`) ha WebSocket suoi: chi trasmette manda circa 10 messaggi al secondo
  (1 Mbit/s), e solo se qualcuno guarda. A chi ha la linea lenta si salta avanti, così niente si accumula in memoria.

## Limiti del piano gratuito

- 100.000 richieste al giorno per i Durable Objects. Secondo Cloudflare i messaggi in arrivo dai giocatori contano 20 a
  1 e quelli verso i giocatori non contano. Provato il 2026-12-15: 350.000 messaggi a un Worker di prova, nessun
  errore, e la dashboard ha contato 6 richieste (le connessioni): in pratica il limite non si sente.
- 13.000 GB-s al giorno di tempo acceso: un oggetto acceso 24 ore ne usa circa 11.000, quindi non si esaurisce.
- Se si sfora, il server risponde con errori fino all'01:00 (mezzanotte UTC). Consumi: dashboard Cloudflare → Durable
  Objects.
- Un aggiornamento (merge su `main`) riavvia il Durable Object: le stanze aperte si perdono, i salvataggi no. Per
  questo l'azione aspetta che le stanze siano vuote. Subito dopo una pubblicazione, per qualche secondo, Cloudflare
  può rispondere con un errore (1101 o 1042): passa da solo.
- `/api/health` dice quante stanze sono aperte e quante bande ci sono nel salvataggio.

## Prima volta (Phil)

1. Account Cloudflare (gratis) e `npx wrangler@4 login` (fatto il 2026-12-15, sottodominio `moldavia-sim`).
2. Prima pubblicazione (fatta da Claude il 2026-12-15) con i salvataggi di Fly passati come `GANGS_SEED`: il Durable
   Object li scrive nel suo spazio al primo avvio.
3. Il secret, da qualsiasi cartella: `npx wrangler@4 secret put DISCORD_CLIENT_SECRET --name moldavia` (lo chiede
   senza mostrarlo). Allo stesso modo `DISCORD_BOT_TOKEN` (Developer Portal → Bot → Reset Token): serve al server per
   chiedere a Discord da quale server arriva una partita. Finché manca, vale la banda che dice il client, e chi conosce
   l'id di un altro server può entrare nella sua cassa.
4. Token per l'azione: dashboard → My Profile → API Tokens → Create Token → modello «Edit Cloudflare Workers»; poi
   `gh secret set CLOUDFLARE_API_TOKEN --repo ZZombie64/moldavia-simulator`.
5. Developer Portal → Activities → URL Mappings: `/` → `moldavia.moldavia-sim.workers.dev`.

## Comandi utili

| Comando                                                     | Cosa fa                                                             |
| ----------------------------------------------------------- | ------------------------------------------------------------------- |
| `curl https://moldavia.moldavia-sim.workers.dev/api/health` | stanze aperte in questo momento                                     |
| `npx wrangler@4 tail moldavia`                              | il log del server in diretta                                        |
| `npx wrangler@4 dev --var ALLOW_MOCK_AUTH:true`             | prova in locale come su Cloudflare (dopo `npm run build -w client`) |
| GitHub → Actions → «Pubblica su Cloudflare» → Run workflow  | ripubblica `main` a mano                                            |
