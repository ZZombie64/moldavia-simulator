# Le due linee che volavano davanti alla macchina

- **Chi:** Phil, con Claude
- **Ramo:** `nervature-cofano`
- **Cosa cambia per chi gioca:** sparite le due linee scure sospese davanti e sopra la berlina (si vedevano da dentro,
  in prima persona e in terza): erano le nervature del cofano, ora stanno sul cofano.
- **File toccati:** `blender/berlina/berlina-banda.glb`: tolta la `translation` (0,84; 0,87; 0) dal nodo
  `colore_carrozzeria.002` (sotto `piatto_cofano` → `pezzo_cofano`), che ripeteva quella del cofano. Nient'altro nel
  file: stessi vertici, nodi e dati binari. Una voce nella lista di XVII (`docs/persone-nuove.md`) per sistemare
  anche il `.blend`.
- **Lavoro di altri:** il modello è di XVII (FredXVII). Il `.blend` non è stato toccato: è salvato con un Blender più
  nuovo del 5.2 installato qui, e risalvarlo avrebbe potuto perdere dati.
- **Provato:** in gioco (dev) le parti del cofano stanno fra 0,82 e 0,89 m d'altezza e dentro il muso (prima un
  pezzo stava a 1,75 m e 65 cm oltre il paraurti); foto della macchina vista da davanti, niente in aria.
- **Non provato:** cofano aperto in officina con le nervature (girano col cofano come prima, stesso gruppo).
