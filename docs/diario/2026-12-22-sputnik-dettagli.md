# Lo Sputnik rifatto con più dettagli

- **Chi:** Phil, con Claude
- **Ramo:** `sputnik-dettagli`
- **Cosa cambia per chi gioca:** lo Sputnik è lo stesso negozio, stessa pianta e stessi colori, ma più ricco.
  - fuori: stemma col satellite sulla fascia, ombra e stella sull'insegna, neon sotto la falda, buca delle lettere,
    bacheca, cestino, piastrelle e grata davanti alla porta, cartelloni coi prezzi, zoccolo di cemento, bulloni e
    ruggine; dietro il bancale coi vuoti, il rubinetto e la griglia dell'aria; sul tetto i puntoni della fascia e la
    parabola fatta in casa
  - dentro: soffitto a pannelli con la macchia d'acqua, cartelli dei reparti, rastrelliera delle sigarette sopra la
    cassa, espositore delle gomme, termosifone, cestelli, scopa, secchio, tendine; etichette, tappi e cartellini sulla
    merce
  - di notte la grata a soffietto davanti alla porta chiusa
- **Difetti corretti:**
  - i vetri dei banchi frigo erano neri e nascondevano la merce: al loro posto cornice cromata e riflessi
  - triangoli scuri su soffitto, muro sopra la porta e sopraluce: la plastilina gonfia le facce di circa 1 cm, e i
    pannelli staccati meno di così si bucano. Ora i bianchi entrano nel muro
  - fra tetto e fascia si vedeva il cielo
  - `fredkit.Part._add` scartava in silenzio la seconda faccia dei pezzi a due lati (fiocco e pizzo del regalo di nozze
    compresi, rigenerati)
- **Collisioni nuove:** cestino e bancale fuori, cestelli dentro. Le altre sono come prima
- **File toccati:** `blender/sputnik/dettagli.py` (nuovo), `blender/sputnik/sputnik.py`, `blender/persona/fredkit.py`,
  `client/src/assets/catalog/negozi/negozi.ts`, modelli dello Sputnik
- **Non provato:** in più giocatori
