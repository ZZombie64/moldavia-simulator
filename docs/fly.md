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

## Prima volta (Phil)

1. Crea l'account su https://fly.io e aggiungi la carta.
2. Installa flyctl in PowerShell: `iwr https://fly.io/install.ps1 -useb | iex`, poi `fly auth login` (si apre il
   browser).
3. Dalla cartella del progetto:
   - `fly apps create moldavia-simulator` (se il nome è preso, scegline un altro e cambialo in `fly.toml` e in
     `.github/workflows/fly.yml`);
   - `fly volumes create bande --region fra --size 1 -a moldavia-simulator` (rispondi sì all'avviso sulla copia unica);
   - `fly secrets set DISCORD_CLIENT_SECRET=... -a moldavia-simulator`, incollando il secret dal Developer Portal (o da
     `.env`) direttamente nel tuo terminale;
   - `fly deploy`.
4. Token per l'aggiornamento automatico: `fly tokens create deploy -a moldavia-simulator`, poi su GitHub → repo →
   Settings → Secrets and variables → Actions → New secret `FLY_API_TOKEN` col token.
5. Developer Portal → app → Activities → URL Mappings: `/` → `moldavia-simulator.fly.dev`. Una volta sola.
6. I vecchi salvataggi: `fly ssh sftp shell -a moldavia-simulator`, poi `put server/data/live/gangs.json /data/gangs.json`
   e `fly apps restart moldavia-simulator`.

Da lì in poi il tunnel cloudflared e `npm run live` non servono più per Discord (restano utili per provare in locale).

## Comandi utili

| Comando                                                | Cosa fa                                     |
| ------------------------------------------------------ | ------------------------------------------- |
| `fly logs -a moldavia-simulator`                       | il log del server in diretta                |
| `fly status -a moldavia-simulator`                     | se la macchina è accesa e che versione gira |
| `curl https://moldavia-simulator.fly.dev/api/health`   | stanze aperte in questo momento             |
| `fly deploy`                                           | pubblica a mano quello che hai in cartella  |
| GitHub → Actions → «Pubblica su Fly.io» → Run workflow | ripubblica `main` a mano                    |
