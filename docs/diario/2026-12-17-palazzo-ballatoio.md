# Il palazzo col ballatoio: i modelli

- **Chi:** XVII (fred), con Claude
- **Ramo:** `palazzo-ballatoio`
- **Cosa cambia per chi gioca:** ancora niente: ci sono i pezzi del palazzo basso col ballatoio, il palazzo nel gioco
  lo monta Phil (`docs/persone-nuove.md`, punto 9).
- **File toccati:**
  - `blender/scale/ballatoio.py`, con `blender/ballatoio/`, `blender/scala-esterna/`, `blender/facciata-ballatoio/`.
    - `ballatoio` (7 × 1,4): soletta col cordolo e il gocciolatoio, crepe e macchie, cinque mensole di cemento sotto,
      ringhiera verde scrostata con le sbarre arrugginite qua e là, lo zerbino. `punto_porta` a z -1,8. Varianti
      `vuoto`, `panni` (aste a T, due fili, lenzuola, camicie, calzini, la bacinella) e `piante` (vasi, cassette di
      gerani fuori dalla ringhiera, sedia impagliata, il gatto tigrato). Urti `col_soletta`, `col_ringhiera`.
    - `scala-esterna`: due rampe di 8 gradini (le misure della scala di oggi) col pianerottolo a sbalzo, ringhiera
      uguale sul lato fuori; urti lisci `col_rampa1/2` inclinati, `col_pianerottolo`, ringhiere. `punto_arrivo` in cima.
    - `facciata-ballatoio`: `piano` (intonaco giallo, mattoni dove è caduto, macchie d'umido, la crepa; porta
      imbottita con le borchie come `pezzo_porta`, targa, campanello, cassetta delle lettere, contatore; finestrella
      della cucina con tendina, sbarre e `vetro_cucina`; finestrella del bagno), `testata` (bugne d'angolo, grata,
      pluviale), `tetto` (lamiera ondulata a padiglione, toppe di ruggine, colmo, grondaie, puntoni sopra il
      ballatoio, comignolo e antenna), `tetto-testata` (la falda di testa coi displuvi).
  - `client/src/assets/catalog/citta/scalaBallatoio.ts`, `client/src/assets/index.ts`, `docs/assets.md`,
    `docs/persone-nuove.md`.
- **Lavoro di altri:** nessuno toccato.
- **Provato:** anteprime in Blender e un palazzetto di prova montato coi pezzi (due case, due piani, tetto e testata):
  i pezzi combaciano. In `/assets.html` tutte le varianti. `npm run typecheck`, `npm run build`.
- **Non provato:** nel gioco. Il `tetto` dritto e il `tetto-testata` si devono incontrare a 4 m dalla testata: se la
  casa d'angolo è lunga 7 m, il tetto dritto va stirato in z (3 m invece di 7).
