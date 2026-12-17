# Navi, la città sull'acqua: i modelli

- **Chi:** XVII (fred), con Claude
- **Ramo:** `navi-modelli`
- **Cosa cambia per chi gioca:** per ora niente. Ci sono solo i modelli; il quartiere nel gioco non c'è ancora
  (`docs/design.md`, «Navi, la città sull'acqua»; `docs/persone-nuove.md`, «Navi, la città sull'acqua: modelli»).
- **File toccati:**
  - `blender/villette/vk.py`: è la stessa copia del ramo `villette-modelli` (gli attrezzi comuni). Il file è identico,
    quindi unire i due rami non dà conflitti.
  - `blender/navi/nk.py`: gli attrezzi delle navi:
    - scafo a sezioni e coperta;
    - ringhiere, oblò, cabine con porte e oblò, cuccette;
    - copertoni, colature di ruggine, bitte, rotoli di cima.
  - `blender/navi/navi.py`, le navi con l'origine al pelo dell'acqua e la prua a +x:
    - `chiatta`: stiva aperta col telone, casetta a poppa;
    - `rimorchiatore`;
    - `battello`: salone a finestroni, ponte di sopra;
    - `nave-crociera`: corridoio con 16 cabine e le porte `porta1`…`porta16`, salone a vetri, plancia, scialuppe;
    - `pontone`;
    - `scaletta-bordo` e `rete-bordo`, per risalire dall'acqua.
  - `blender/navi/molo.py`:
    - `passerella` (giù, alzata; pezzo passerella sul perno) e `argano` (pezzo manovella);
    - `ponte-levatoio` (giù, su; la campata è il pezzo ponte, col contrappeso) e `garitta-ponte` (pezzi porta e leva,
      luce_lampada);
    - `torre-capitano` (acceso, spento): ufficio col posto della cassaforte, scala di ferro fuori, ballatoio, lanterna
      col faro che gira (pezzo faro);
    - `magazzino-molo` (chiuso, aperto; pezzi serranda e porticina);
    - `pontile`;
    - `barca-remi` (pezzi remo_s, remo_d) e `barca-motore`;
    - `lancia-guardia` (faro acceso o spento; pezzo faro);
    - `sirena` (pezzo manovella);
    - in più `acqua-fiume`, un pezzo d'acqua 20 × 20 che si ripete.
  - `blender/navi/roba.py`:
    - `oblo`, `campana-bordo`, `bussola`, `timone`;
    - `cassa-sigarette` e `cassa-vodka` (chiusa, aperta). Sulla cassa di sigarette c'è scritto solo «ТАБАК №3»,
      niente marche;
    - `telone-contrabbando` (coperto, scoperto), `caviale` (vasetto, latta), `storione`;
    - `motore-fuoribordo`, `ancora`, `salvagente`;
    - in più `rete-pesca`.
  - `blender/persona/gente_navi.py`, persone come le altre di `persone.py`:
    - `barcaiolo`;
    - `pescatore`, con la canna;
    - `vecchio-marinaio`: maglia a righe, giacca aperta, pipa;
    - `capitano-porto`: divisa coi galloni, berretto;
    - `guardia-porto`: fascia rossa, torcia accesa;
    - `guardiano-ponte`: fufaika, thermos.
  - I `.glb` e `.blend` sono in `blender/<id>/`.
  - Nel client e nei documenti:
    - `client/src/assets/catalog/citta/navi.ts`, nuovo, coi colori delle persone negli `slots`;
    - `client/src/assets/index.ts`;
    - `docs/assets.md`: sezione nuova «Navi»;
    - `docs/persone-nuove.md`: segnato fatto.
- **Lavoro di altri:** nessuno toccato.
- **Provato:**
  - in Blender, le anteprime di ogni modello;
  - in `/assets.html`, tutti i 38 id con tutte le varianti: si aprono senza errori nuovi in console, e ho guardato da
    vicino la torre e le persone coi colori del catalogo;
  - `npm run typecheck` e `npm run build`.
- **Non provato:** niente nel gioco vero, perché i modelli non sono ancora montati. Urti, porte, punti e i pezzi che
  girano (faro, passerella, ponte) vanno provati quando qualcuno monta il quartiere. Le navi sono grandi: la nave da
  crociera pesa 1,9 MB.
