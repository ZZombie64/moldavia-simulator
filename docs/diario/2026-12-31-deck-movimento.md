# Da Steam Deck non ci si muoveva

- **Chi:** Phil, con Claude
- **Ramo:** `deck-movimento`
- **Il sintomo:** dallo Steam Deck i menu andavano, camminare no.
- **Cause possibili, trovate leggendo il codice** (non viste su un Deck): Steam col layout da tastiera manda le frecce, che nei
  menu valgono e a piedi no; oppure il browser perde la cattura del mouse appena entrati e il gioco torna in pausa.
- **L'indizio:** Phil non vede nemmeno i pulsanti nelle scritte: al browser non arriva nessun controller, quindi è la prima.
  Questo si risolve sul Deck, non nel gioco: layout «Gamepad» in Steam e, per Chrome installato da Discover, il permesso di
  leggere i controller (`flatpak --user override --filesystem=/run/udev:ro com.google.Chrome`, da guide della comunità).
- **Cosa cambia per chi gioca:** a piedi si cammina anche con le frecce; col controller perdere il mouse non mette più in
  pausa; su Linux, con le frecce e senza controller, un avviso dice di scegliere il layout «Gamepad» in Steam.
- **File:** `client/src/characters/player.ts`, `client/src/main.ts`.
- **Provato nel gioco:** frecce e INVIO come li manda Steam (menu, cammino, avviso); con un controller finto, mouse perso
  (simulato) senza pausa e levetta che cammina; con la tastiera la pausa c'è ancora.
- **Non provato:** uno Steam Deck vero, Discord.
