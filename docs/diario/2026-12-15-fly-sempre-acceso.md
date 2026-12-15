# Il gioco sempre acceso su Fly.io

- **Chi:** Phil, con Claude
- **Ramo:** `fly-sempre-acceso`
- **Cosa cambia per chi gioca:** niente dentro il gioco; quando Phil avrà fatto i passi di `docs/fly.md` il gioco su
  Discord resta acceso anche col PC spento, a un indirizzo fisso, e si aggiorna da solo a ogni merge su `main`.
- **File toccati:** `Dockerfile`, `.dockerignore`, `fly.toml`, `.github/workflows/fly.yml` (nuovi), `docs/fly.md`
  (guida), una riga in `README.md` e una in `CLAUDE.md` (ogni merge su `main` va online).
- **Lavoro di altri:** nessuno. Il codice del server non cambia: usa già `SERVER_PORT`, `DATA_DIR` e serve
  `client/dist`.
- **Provato:** senza Docker (non installato) ho rifatto a mano i passi dell'immagine in una cartella a parte: `npm ci`,
  build con l'ID dell'app (che finisce nel bundle), installazione solo di produzione del server, avvio con
  `DATA_DIR` finto: `/api/health` risponde, la pagina e il bundle compresso arrivano (200).
- **In CI:** sulle pull request l'azione costruisce l'immagine Docker su Linux (i binari per Linux sono nel lockfile);
  su `main` pubblica solo se c'è il secret `FLY_API_TOKEN`, e sempre con una macchina sola (`--ha=false`).
- **Non provato:** la build vera su Fly, il disco, l'azione di GitHub e il login dentro Discord: servono l'account di
  Phil e il token.
