# Bottino rifatto in Blender

- **Chi:** XVII, con Claude
- **Ramo:** `bottino-rifatto` (da `main`)
- **Cosa cambia per chi gioca:** gli oggetti da rubare non sono più blocchetti, sono fatti in Blender con le stesse
  misure e lo stesso davanti (+z) dei vecchi, quindi nelle case stanno dove e come prima:
  - **televisore:** mobile di legno coi piedini, schermo bombato col riflesso, pannello d'argento con la manopola dei
    canali, il volume, i tasti e la griglia, la spia rossa accesa, il centrino all'uncinetto e l'antenna a corna;
  - **radio a cassette:** due altoparlanti con l'anello d'argento, la piastra con la cassetta dietro la finestrella,
    la scala della sintonia accesa con l'ago rosso, i tasti sopra (REC rosso), la maniglia cromata, l'antenna;
  - **videoregistratore:** sportello della cassetta, tasti, il display verde acceso che dice «12:00», la spia,
    feritoie sopra e il cavo dell'antenna dietro;
  - **telefono a disco:** rosso, il disco coi dieci buchi e il fermo, la cornetta sulla forcella, il filo arricciato;
  - **icona:** tavola di legno con la riza d'oro sbalzata a puntini e rosette, la figura col velo, l'aureola, il
    manto col bordo d'oro e il libro, il puntello dietro per stare in piedi.
- **Secondo giro, tutto il resto:** trapano (corpo verde con le feritoie, mandrino, punta, cavo con la spina),
  macchina fotografica a telemetro (finta pelle, obiettivo con la ghiera, cinghia), vaso di cristallo tagliato a
  diamante col garofano, servizio buono (pila di piatti col filo d'oro e i fiorellini blu, teiera, due tazzine),
  tappeto da parete (appeso col medaglione, le greche e le frange; arrotolato con gli spaghi), orologio d'oro col
  cinturino, anello col rubino, mazzetta con la fascetta, calzino rammendato pieno di soldi, videocassetta con
  l'etichetta scritta a mano, cognac a cinque stelle, vodka, barattolo di cetriolini con l'aneto, telefonino con
  l'antenna e lo schermino acceso, collana di perle col pendente, fascio di tubi di rame legati col fil di ferro.
  In codice restano solo le due armi.
- **File toccati:** `blender/bottino/bottino.py` (nuovo, usa `fredkit.py` e i pezzi di `sputnik.py`),
  `blender/bottino-<oggetto>/` per ognuno, `catalog/oggetti/bottino.ts` (tutti nella lista `BLENDER`),
  `docs/assets.md`, `docs/persone-nuove.md` (quali sono rifatti).
- **Lavoro di altri:** nessuno; i vecchi casi in `parts` restano, come per gli altri oggetti in Blender.
- **Provato:** render in Blender di ognuno; galleria: si caricano, misure come prima (l'icona senza la croce in cima
  per restare alta 34 cm), base a terra; typecheck, build. Non provato in partita: rubarli e metterli nelle borse.
