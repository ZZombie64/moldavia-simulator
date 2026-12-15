# Musica della schermata iniziale

- **Chi:** XVII, con Claude
- **Ramo:** `musica-titolo`
- **Cosa cambia per chi gioca:** appena si apre il gioco suona «Chișinău, 1996» (strumentale, fatta da XVII con
  Suno), in loop. Cliccando «Entra nella banda» sfuma in 2,5 secondi e si ferma. Il browser (e Discord) non lascia
  suonare niente prima che si tocchi la pagina: in quel caso parte al primo clic o tasto. Segue il cursore del
  volume nelle impostazioni (a metà del volume generale).
- **File toccati:** `client/src/audio/musica/chisinau-1996.mp3` (nuovo: ricodificato a 128 kbps senza la copertina,
  3,3 MB), `client/src/audio/music.ts` (nuovo), `client/src/main.ts` (due righe: parte all'avvio, sfuma al clic).
- **Lavoro di altri:** `main.ts` è di Phil: solo le due chiamate.
- **Provato:** typecheck, build; nel browser: ferma prima del primo clic, suona dopo, sfuma e si ferma entrando.
- **Non provato:** dentro Discord (il file passa dal tunnel come le immagini dell'orizzonte).
