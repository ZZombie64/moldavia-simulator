# Dieci piante nuove

- **Chi:** XVII (fred), con Claude
- **Ramo:** `piante-nuove` (parte da `mobili-nuovi`: usa i mobili nuovi)
- **Cosa cambia per chi gioca:** le case sono venti invece di dieci, e nessuna si ripete nello stesso palazzo, nemmeno
  in quelli di nove piani. Le nuove hanno stanze, giro di chi non dorme e posto del telefono diversi da quelle vecchie,
  e dentro ci sono anche i mobili nuovi: castello (cameretta col letto a castello), ripostiglio (sgabuzzino col banco),
  ingresso (ingresso lungo con la specchiera), cucinone (si entra in cucina, telefono in cucina), nonna (stufa a legna e
  stufa di maiolica), doppia (due camere dietro), lungo (corridoio sul muro della scala), sartoria (laboratorio con la
  macchina da cucire), studenti (cucina in fondo alla casa), centrale (soggiorno in mezzo alle camere).
- **File toccati:** `client/src/world/apartments/apartmentPlans3.ts` (nuovo: le dieci piante), `apartmentPlans.ts`
  (le aggiunge a `PLANS`; specchiera nell'ingresso di _corridoio_), `apartmentPlans2.ts` (nella cameretta di _famiglia_
  la scrivania con la sedia diventa la scrivania del bambino), `docs/design.md` (elenco, come proposta),
  `docs/persone-nuove.md`. Dal ramo `mobili-nuovi` (commit a parte): il coperchio aperto del congelatore usciva dal muro
  e un graffio del banco sporgeva dietro, sistemati in `blender/casa/mobili2.py`.
- **Lavoro di altri:** la scrivania di _famiglia_ l'aveva messa Filippo: resta una scrivania nello stesso posto, solo
  del bambino; tolta la sedia, che non ci stava più. Nelle altre piante vecchie ho provato la specchiera
  nell'ingresso e lo scaffale degli attrezzi nell'officina, ma toccavano mobili che ci sono già: lasciate come erano.
  Lì i mobili nuovi li mette il riempimento delle stanze.
- **Provato:** `npm run piante` (76 case, 20 piante, tutto a posto), typecheck, build. In gioco (mock, di notte):
  castello (soggiorno col mobile bar, cameretta col castello, il box e la scrivania), nonna (stufa di maiolica),
  sartoria (macchina da cucire, stendino, cassettiera); le case nuove compaiono nei palazzi con le altre.
- **Non provato:** tutte e dieci una per una in gioco con gli abitanti che fanno il giro (il giro lo controlla
  `npm run piante`, non l'ho guardato camminare).
