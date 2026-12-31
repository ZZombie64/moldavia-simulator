# Da presi si vede la partita, dal menu si rientra, e «The shoes»

- **Chi:** Phil, con Claude
- **Ramo:** `scritta-arrestato`
- **Cosa cambia per chi gioca:**
  - arrestati o morti, la scritta grande resta quattro secondi, poi si fa piccola in basso e i compagni si vedono; se c'è un muro la
    telecamera guarda il proprio pupazzo da un altro lato;
  - «Esci dalla partita» torna al menu senza ricaricare la pagina, e la musica del titolo riparte;
  - da Franciscu ci sono «The shoes», 200 lei, dopo aver comprato un primo paio di scarpe.
- **File toccati:** `client/src/game/night/spectator.ts`, `style.css`; `main.ts`, `net/net.ts` (`leave`), `ui/screens.ts`,
  `audio/music.ts`; `blender/pupazzo/vestiti/premi.py` (`Scarpe_Theshoes`), `pupazzo-base.glb`, `shared/src/gear.ts`,
  `server/test/sblocchi.test.ts`.
- **Lavoro di altri:** nessuno. Modelli nuovi: un pezzo del pupazzo, fatto con lo script.
- **Provato:** in due nel gioco, un arresto e una mina: scritta grande e poi piccola, telecamera sul compagno. Uscita e rientro tre
  volte di fila nella stessa pagina, di giorno e di notte. Scarpe: bloccate, sbloccate dopo le rosse, comprate, viste dall'altro
  giocatore; sui cinque ruoli, coi pantaloni a righe, gessati e tattici.
- **Non provato:** il caricamento infinito dentro Discord, che nel browser non succede: la causa è letta nel codice (dopo la ricarica
  si aspettava per sempre il saluto di Discord), non vista. La scritta durante il colpo in banca.
