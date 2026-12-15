# Il gioco sempre acceso su Fly.io

Il server (che serve anche il client) gira su Fly.io, all'indirizzo fisso `moldavia-simulator.fly.dev`. A ogni merge su
`main` una GitHub Action (`.github/workflows/fly.yml`) lo ricostruisce e lo aggiorna da sola: prima aspetta che non ci
siano stanze aperte (al massimo 2 ore), per non buttare fuori chi sta giocando.

- `Dockerfile`: costruisce client e server, poi tiene solo `server/dist`, `client/dist` ed express/ws.
- `fly.toml`: una macchina piccola (shared-cpu-1x, 512 MB) che non si spegne mai, controllo su `/api/health`, e un disco
  `bande` montato in `/data` dove sta `gangs.json` (i salvataggi sopravvivono agli aggiornamenti).
- Il Client Secret di Discord sta solo nei secret di Fly (`fly secrets set`), mai in `fly.toml` o nel repo. L'ID
  dell'app invece è pubblico ed è scritto in `fly.toml`.
- Costo: pochi euro al mese (macchina + 1 GB di disco).

## Prima volta (Phil, fatto il 2026-12-15)

Si può fare da qualsiasi terminale PowerShell, non serve la cartella del progetto. L'ordine conta: prima questi passi,
poi il merge (finché manca il token l'azione su `main` non pubblica niente).

1. Crea l'account su https://fly.io e aggiungi la carta.
2. Installa flyctl: `iwr https://fly.io/install.ps1 -useb | iex`, poi `fly auth login` (si apre il browser).
3. Crea app, disco e secret:
   - `fly apps create moldavia-simulator` (se il nome è preso, scegline un altro e cambialo in `fly.toml` e in
     `.github/workflows/fly.yml`);
   - `fly volumes create bande --region fra --size 1 -a moldavia-simulator` (rispondi sì all'avviso sulla copia unica);
   - `fly secrets set DISCORD_CLIENT_SECRET=... -a moldavia-simulator`, incollando tu il secret dal Developer Portal (o
     da `.env`) nel tuo terminale.
4. Token per l'aggiornamento automatico: `fly tokens create deploy -a moldavia-simulator`, poi su GitHub → repo →
   Settings → Secrets and variables → Actions → New repository secret, nome `FLY_API_TOKEN`, valore il token.
5. Merge della PR (o GitHub → Actions → «Pubblica su Fly.io» → Run workflow): la prima pubblicazione la fa l'azione.
6. Developer Portal → app → Activities → URL Mappings: `/` → `moldavia-simulator.fly.dev`. Una volta sola.
7. I vecchi salvataggi (`server/data/live/gangs.json`): li carica Claude dalla cartella del progetto, dopo il tuo
   `fly auth login`, con `fly ssh sftp shell` (`put … /data/gangs.json`) e `fly apps restart moldavia-simulator`.

Da lì in poi il tunnel cloudflared e `npm run live` non servono più per Discord (restano utili per provare in locale).

## Comandi utili

| Comando                                                | Cosa fa                                     |
| ------------------------------------------------------ | ------------------------------------------- |
| `fly logs -a moldavia-simulator`                       | il log del server in diretta                |
| `fly status -a moldavia-simulator`                     | se la macchina è accesa e che versione gira |
| `curl https://moldavia-simulator.fly.dev/api/health`   | stanze aperte in questo momento             |
| `fly deploy --ha=false` (dalla cartella)               | pubblica a mano quello che hai in cartella  |
| GitHub → Actions → «Pubblica su Fly.io» → Run workflow | ripubblica `main` a mano                    |
