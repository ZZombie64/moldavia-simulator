# Pezzi di città in Blender

- **Chi:** XVII, con Claude
- **Ramo:** `citta-blender` (da `main`)
- **Cosa cambia per chi gioca:** cinque cose della città che erano scatole ora sono fatte in Blender, con lo stesso id
  e lo stesso ingombro, quindi stanno dove stavano:
  - **fermata del filobus:** muro di cemento col mosaico a tessere (cielo, sole a raggi, campo di girasoli), ali di
    vetro col telaio, tetto con le colature, panchina di listelli, cartello col T, cestino; variante coi vetri rotti,
    tessere cadute, scritte e cocci per terra;
  - **cabina del telefono:** telaio rosso a riquadri coi vetri, fascia col disegno della cornetta, telefono a gettoni
    col disco, elenco gonfio, lampadina accesa; varianti senza cornetta (filo strappato) e coi vetri rotti;
  - **pali dei fili del filobus:** pali rastremati a tre tronchi sulla base di cemento, ruggine in basso, fogli
    incollati, cavo che pende con gli isolatori e i reggifili;
  - **chiosco:** lamiera a costole, vetrina con bottiglie, sigarette e biscotti sulle mensole, sportellino col
    piattino, insegna con una bottiglia e un pacchetto disegnati, cassette di vuoti, sgabello, cartacce; variante
    chiusa con le ante e il lucchetto (senza luce);
  - **siepe:** zolle tagliate dritte, coi rami dentro; variante coi buchi e rametti che scappano. Le foglie prendono il
    verde a caso come prima (slot `foglie`), e dallo stesso numero si sceglie potata o coi buchi: il generatore della
    città consuma gli stessi numeri di prima.
- **Nuovi, solo in galleria** (righe B dell'arredo di strada in `docs/mappa/modelli.md`; in città li metterà chi
  fa la pianta): piazzola dei cassonetti (muretto, rete), mucchio d'immondizia (sacchi, cartoni, misto), edicola
  (aperta con le riviste, chiusa con le serrande), colonna dei manifesti, semaforo (giallo acceso, spento e girato).
- **File toccati:** `blender/citta/citta.py` (nuovo), `blender/<id>/` per i dieci, `catalog/citta/citta.ts`
  (fermata, pali, chiosco, siepe), `catalog/citta/esterni.ts` (cabina e i cinque nuovi), `docs/assets.md`,
  `docs/mappa/modelli.md`.
- **Lavoro di altri:** i vecchi modelli in codice di fermata, pali, chiosco, siepe e cabina sono stati sostituiti
  (stessi id, stessi posti in `world/city/streets.ts`, che non è toccato). La luce del chiosco resta come prima, solo
  sulla variante aperta.
- **Provato:** render in Blender; galleria: si caricano tutti, misure giuste, base a terra; il gioco in locale parte
  senza errori. Non provato: girare a piedi fino al chiosco e alla fermata di notte (urti e luce).
- **Le righe A** (lampioni, cestini, panchine, cassonetti, alberi, cespugli, erba, canne, steccati, cancelli, muri,
  cordoli, ponticello, tubi, insegne, serrande, vetrine) erano già in Blender. Gli edifici (negozio, casetta…) no:
  li costruisce `world/city/small.ts` a misura dalla pianta, e un modello fisso non ci starebbe; da decidere con Phil.
