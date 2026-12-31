# Si ospita o si entra, da presi si vede la partita, dal menu si rientra, e «The shoes»

- **Chi:** Phil, con Claude
- **Ramo:** `scritta-arrestato`
- **Cosa cambia per chi gioca:**
  - arrestati o morti, la scritta grande resta quattro secondi, poi si fa piccola in basso e i compagni si vedono; se c'è un muro la
    telecamera guarda il proprio pupazzo da un altro lato;
  - «Esci dalla partita» torna al menu senza ricaricare la pagina, e la musica del titolo riparte;
  - GIOCA apre «La banda»: si entra in una partita aperta nella stessa chiamata o se ne ospita una, scegliendo il salvataggio. Se chi
    ospita esce comanda un altro, la notte si salva da lui e per la prossima lo si aspetta («si aspetta Phil», in alto a destra e
    sulla lavagna);
  - da Franciscu ci sono «The shoes», 200 lei, dopo aver comprato un primo paio di scarpe.
- **File toccati:** `client/src/game/night/spectator.ts`, `style.css`; `main.ts`, `net/net.ts` (`leave`), `ui/screens.ts`,
  `audio/music.ts`; `blender/pupazzo/vestiti/premi.py` (`Scarpe_Theshoes`), `pupazzo-base.glb`, `shared/src/gear.ts`,
  `server/test/sblocchi.test.ts`. La porta: `client/src/ui/doorScreen.ts` (nuovo), `savesScreen.ts`, `crewReady.ts`, `menuNav.ts`,
  `index.html`, `shared/src/index.ts` (messaggio `games`), `server/src/game.ts`, `gangs.ts`, `room.ts`, `room/job.ts`,
  `server/test/porta.test.ts` (nuovo) e `banco.ts`.
- **Lavoro di altri:** nessuno. Modelli nuovi: un pezzo del pupazzo, fatto con lo script.
- **Provato:** in due nel gioco, un arresto e una mina: scritta grande e poi piccola, telecamera sul compagno. Uscita e rientro tre
  volte di fila nella stessa pagina, di giorno e di notte. Scarpe: bloccate, sbloccate dopo le rosse, comprate, viste dall'altro
  giocatore; sui cinque ruoli, coi pantaloni a righe, gessati e tattici.
  Porta: in tre nel gioco, Phil ospita, Ana e Igor entrano, Phil esce di notte, comanda Ana, la notte finisce e si salva da Phil, si
  vede «si aspetta Phil», Phil rientra e comanda di nuovo. Le regole anche nelle prove automatiche. Scritta da arrestati anche nel
  colpo in banca.
- **Non provato:** la porta dentro Discord e col controller, inglese e spagnolo sullo schermo; il caricamento infinito dentro Discord, che nel browser non succede: la causa è letta nel codice (dopo la ricarica
  si aspettava per sempre il saluto di Discord), non vista.
