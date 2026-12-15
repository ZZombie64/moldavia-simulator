# Il gioco sempre acceso su Cloudflare

Il gioco gira su Cloudflare, piano gratuito, all'indirizzo `moldavia.moldavia-sim.workers.dev` (su Discord: URL
Mappings, `/` → quell'host). A ogni merge su `main` l'azione `.github/workflows/cloudflare.yml` costruisce il client e lo
pubblica; prima aspetta che non ci siano stanze aperte (al massimo 2 ore). Sulle pull request controlla solo che tutto
si costruisca.

## Come è fatto

- `wrangler.toml`: il Worker `moldavia`. I file di `client/dist` li serve Cloudflare da solo (non contano nel limite
  gratuito); tutto quello che sta sotto `/api` va al Worker.
- `server/src/worker.ts`: il Worker manda `/api` a **un solo Durable Object** («main»), che fa quello che faceva il
  processo Node: tiene in memoria tutte le stanze (`game.ts`, `room.ts`) e i salvataggi delle bande nel suo spazio
  (chiave `gangs`, lo stesso JSON di `gangs.json`).
- Lo stesso codice gira in locale con Node (`server/src/index.ts`, `npm run dev`, `npm run live`): cambia solo il
  trasporto (socket, file dei salvataggi, rotte HTTP). Chi tocca il server non deve usare `fs` o pacchetti solo-Node
  nella logica, e una rotta nuova sotto `/api` va messa sia in `index.ts` sia in `worker.ts`.
- Il Client Secret di Discord è un secret del Worker (`wrangler secret put`), mai nel repo; l'ID dell'app è pubblico ed
  è in `wrangler.toml`.

## Limiti del piano gratuito

- 100.000 richieste al giorno per i Durable Objects. I messaggi in arrivo dai giocatori contano 20 a 1 (provato: 350.000
  messaggi di fila senza errori), quelli verso i giocatori non contano: in 4 si gioca diverse ore al giorno.
- 13.000 GB-s al giorno di tempo acceso: circa 28 ore di una stanza aperta.
- Se si sfora, il server risponde con errori fino all'01:00 (mezzanotte UTC). Consumi: dashboard Cloudflare → Durable
  Objects.
- Un aggiornamento (merge su `main`) riavvia il Durable Object: le stanze aperte si perdono, i salvataggi no. Per
  questo l'azione aspetta che le stanze siano vuote.

## Prima volta (Phil)

1. Account Cloudflare (gratis) e `npx wrangler@4 login` (fatto il 2026-12-15, sottodominio `moldavia-sim`).
2. Prima pubblicazione (fatta da Claude il 2026-12-15) con i salvataggi di Fly passati come `GANGS_SEED`: il Durable
   Object li scrive nel suo spazio al primo avvio.
3. Il secret, da qualsiasi cartella: `npx wrangler@4 secret put DISCORD_CLIENT_SECRET --name moldavia` (lo chiede
   senza mostrarlo).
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
