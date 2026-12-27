# Gli oggetti dello Sputnik rifatti in 3D, e animati

- **Chi:** Phil, con Claude
- **Ramo:** `sputnik-oggetti`
- **Cosa cambia per chi gioca:** quello che vende Filipp ha un modello vero. Col foglio aperto la videocamera guarda il
  bancone e la cosa indicata sta lì e gira; comprandola Filipp la porge (lo vedono anche i compagni). Coi tasti 1–5 la si vede
  in mano e la si mangia a morsi o la si stappa e si beve, con i suoi rumori; si vede anche sui compagni e su chi è seduto su
  un mezzo. Il salame si tiene davanti al cane. Scaffali e banchi frigo hanno barattoli, pacchi, bottiglie, formaggi, polli e
  pesci al posto di scatole e cilindri. Prezzi ed effetti uguali.
- **File toccati:** `blender/spesa/spesa.py` (tutti i modelli: `blender/spesa/` e `blender/scorta/`),
  `assets/catalog/negozi/spesa.ts` (nuovo) e `negozi.ts` (merce), `characters/snack.ts` (nuovo: tempi, pose, morsi),
  `characters/viewmodel.ts`, `remotePlayers.ts`, `driverHands.ts`, `sit.ts`, `gestures.ts`, `market/counter.ts` (nuovo) e
  `market.ts`, `npc/clerks.ts` e `rounds.ts` (Filipp porge), `audio/sfx.ts` (morso, sorso, tappo, sughero), i mezzi (`toMouth`
  sa cosa si mangia), `shared/src/index.ts` (lavoro `feed`).
- **Lavoro di altri:** negozio, merce, prezzi, effetti e suono dei biscotti sono di Davide e Phil: tenuti uguali. Il guscio in
  Blender (`blender/sputnik/`) non è toccato.
- **Provato:** nel gioco vero con due giocatori: foglio e acquisto (chi compra e chi guarda), le cinque cose mangiate e bevute
  da tutti e due i punti di vista, il vino al volante. Fuori dal gioco, in una scena di prova: il salame in mano, la spesa con la
  pistola in mano. Tipi, test, build e controlli.
- **Non provato:** il salame col cane in una notte vera; motorino, moto e furgone; computer diversi in rete.
- **Da sapere:** la spesa consumata non manda più il gesto `eat` (resta per la sigaretta): i compagni la vedono dal messaggio
  `ate`. Gli acquisti degli altri si capiscono dal confronto fra la spesa di prima e quella nuova, senza messaggi in più.
