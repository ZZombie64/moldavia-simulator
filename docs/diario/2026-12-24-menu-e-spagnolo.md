# Menu nuovo, più impostazioni e lo spagnolo

**Chi:** Phil (con Claude) · **Ramo:** `menu-e-spagnolo`

## Cosa cambia per chi gioca

- **Menu e pausa nuovi:** voci a sinistra, il quartiere si vede. Il bottone per entrare si accende quando il gioco è
  pronto (prima il clic non faceva niente). Si usano anche con tastiera e controller.
- **Impostazioni in quattro schede**, con la spiegazione di ogni voce. Nuove: grandezza delle scritte, mirino e suo colore,
  scritte della videocamera, contatore FPS, sensibilità in mira e del controller, zona morta, assi invertiti, CTRL solo
  tenuto, corsa a colpetto, righe dell'immagine (240–720), distanza visiva, limite di FPS, luminosità, forza dell'effetto
  VHS, disturbo e scosse, volumi separati (effetti, ambiente, musica, radio), silenzio in secondo piano, ripristino.
- **Comandi in quattro schede**, con il tasto del controller accanto.
- **Spagnolo** ovunque. **Inglese ripassato:** virgolette giuste, le stesse parole per le stesse cose (police, Lockpicker,
  Gunman, Muscle, scooter), frasi corrette.
- Cambiando lingua in pausa cambia anche il testo della pausa.

## Come è fatto

- `L(it, en, es)`: la terza lingua è obbligatoria, senza non compila. Per la pagina c'è `server/test/lingue.test.ts`.
- `client/src/ui/settingsScreen.ts` e `controlsScreen.ts` sono elenchi: una riga, una voce.
- I suoni passano da quattro gruppi (`mixer` in `audio/sfx.ts`) prima del volume generale.

## File toccati

Quasi tutti quelli con un testo (solo i testi). Il resto: `client/src/ui/`, `client/index.html`, `client/src/style.css`,
`main.ts`, `audio/sfx.ts`, `render/vhs.ts`, `characters/player.ts`, `heist/feel.ts`, `heist/hud.ts`, `game/night/guns.ts`.

## Provato e no

Provato nel browser: le tre lingue in menu, pausa, impostazioni, comandi, lavagna, ricettatore, trofei e lavagna del colpo;
finestre da 800×500; tastiera e controller simulato; FPS, righe, VHS, corsa e CTRL. Non provato: un controller vero, i
volumi a orecchio, una partita intera in spagnolo, la lettura di qualcuno di madrelingua.
