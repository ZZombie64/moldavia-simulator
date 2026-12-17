# Le villette: i modelli per i tre colpi

- **Chi:** XVII (fred), con Claude
- **Ramo:** `villette-modelli`
- **Cosa cambia per chi gioca:** ancora niente: ci sono i modelli, le villette nel gioco le monta Davide
  (`docs/design.md`, «Le villette»; `docs/persone-nuove.md`, «Le villette: modelli per i tre colpi»).
- **File toccati:**
  - `blender/villette/vk.py`: gli attrezzi comuni (muri coi buchi, solai, scatole d'urto in coordinate del gioco,
    anche girate, lastre, triangoli, scritte, ruote). Servirà anche alle navi.
  - `blender/villette/casa.py`: `casetta` (10 × 8, pavimento a 0,6, soffitta a 3,3, cantina sotto la cucina a -2 con
    la scala, il buco della botola, la finestrella sul retro a filo dell'erba; corridoio col telefono, soggiorno,
    cucina, stanza della stufa, camera dei bambini, scala ripida della soffitta; colori `muro` e `tetto`, urti di muri,
    solai, tetto e cantina; punti botola, finestrella, finestrella_dentro, telefono, stufa, tv, lettino, soffitta,
    porta), `botola`, `finestrella-cantina`, `stufa-mattoni` (pezzo cassetto, i soldi nella cenere nella variante
    aperta), `televisore-villetta` (programma, fruscio, spento), `lettino`, `damigiana`, `scaffale-cantina`.
  - `blender/villette/cortile.py`: `steccato-villetta` (dritto, rotto), `cancello-villetta` (due ante di lamiera col
    sole a raggi, pezzi `anta_s`/`anta_d`, catena col lucchetto: chiuso, aperto), `capanno` (pezzo porta, branda del
    nonno, attrezzi), `pollaio` (casetta sulle zampe, recinto di rete, porticina), `gallina` (bianca, rossa, nera;
    pezzo testa), `cuccia` (punto catena), `cane-cortile` (fermo, abbaia; pezzi come il cane randagio: testa, coda,
    zampe), `motocoltivatore`, `moto-sidecar`.
  - `blender/villette/festa.py`: `tendone` (lampadine accese o spente), `tavolata` (apparecchiata, finita; punti
    posto1…8), `strumenti-banda` (fisarmonica, tromba, tamburo), `cuscino-regalo` (pieno di buste, vuoto) e in più
    `maiale-arrosto`, che il design nomina.
  - `blender/persona/gente_villette.py` (non `villette.py`, per non confondersi con la cartella `blender/villette`):
    `padre-villetta`, `madre-villetta`, `figlio-grande`, `sposa`, `sposo`, `padrino`, `madrina` (col prosop di
    traverso), `invitato` (uomo, donna, vecchio), `musicista` (fisarmonica, tromba, tamburo: lo strumento è attaccato
    al busto). Persone come le altre di `persone.py`.
  - I `.glb` e `.blend` in `blender/<id>/`; `client/src/assets/catalog/casa/villette.ts` (colori delle persone negli
    `slots`, gli invitati per variante), `client/src/assets/index.ts`, `docs/assets.md` (sezione nuova «Le
    villette»), `docs/persone-nuove.md` (segnato fatto).
- **Lavoro di altri:** nessuno toccato.
- **Provato:** anteprime in Blender di ogni modello; in `/assets.html` ci sono tutti con tutte le varianti (casetta,
  sposi, musicisti, tendone, cane, moto guardati da vicino), nessun errore in console. `npm run typecheck`,
  `npm run build`.
- **Non provato:** niente nel gioco vero (non sono montati): urti, porte e punti vanno provati quando Davide mette le
  villette nel quartiere. Gli strumenti dei musicisti sono fermi davanti al petto: se il gioco muove le braccia per
  suonare, le mani non li seguono.
