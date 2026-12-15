# Il negozio di vestiti e Franciscu Conturv in Blender

- **Chi:** XVII, con Claude
- **Ramo:** `negozio-vestiti-blender` (sopra `termosifoni`)
- **Cosa cambia per chi gioca:** i pezzi di «Видишь туфли — видишь деньги» sono fatti in Blender, stessi id e misure:
  insegna nera col filo d'oro, le due righe in lettere vere d'oro accese e il logo (moneta col bordo a puntini,
  banconota storta, scarpa a punta col riflesso e i lacci d'oro); vetrata col davanzale, i maniglioni d'ottone e
  «СКИДКИ -50%» a pennello sul vetro; stender con le rotelle, la traversa e il cartellino; manichino con la giacca
  coi revers e i bottoni, i pantaloni coi risvolti, le scarpe a punta (giacca e pantaloni ancora a caso); scaffale
  delle scarpe coi bordini d'ottone; specchio con la cornice dorata a riccioli; bancone coi pannelli, il registratore
  coi tasti, il sacchetto coi manici, il campanello. I vestiti appesi, le scarpe e le magliette piegate li mette
  ancora il codice, diversi da mobile a mobile.
- **Franciscu Conturv** è fatto come le persone del quartiere (`blender/persona/persone.py`): capelli lisci fino alle
  spalle con la riga in mezzo, occhiali tondi scuri, felpa blu col cappuccio, la tasca e i laccetti, jeans.
- **File toccati:** `blender/<id>/` per i nove pezzi (script in `blender/insegna-vestiti/negozio_vestiti.py`),
  `catalog/negozi/vestiti.ts`, `catalog/negozi/negozi.ts` (tolte le lettere a quadretti, non servono più).
- **Provato:** typecheck, build, `npm run piante`, galleria.
