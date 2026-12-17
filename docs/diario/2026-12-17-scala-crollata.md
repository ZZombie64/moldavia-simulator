# La scala crollata: i modelli

- **Chi:** XVII (fred), con Claude
- **Ramo:** `scala-crollata`
- **Cosa cambia per chi gioca:** ancora niente: ci sono i modelli, la scala nel gioco la monta Phil
  (`docs/persone-nuove.md`, punto 8).
- **File toccati:**
  - `blender/scale/crollata.py`, con `blender/rampa-crollata/`, `blender/barricata-rottami/`,
    `blender/cartello-pericolo/`.
    - `rampa-crollata`: le misure della rampa di `stairwell.ts` (larga 1,4, 8 gradini da 17,5 su 3 m, spessi 30 cm).
      Origine all'attacco, sale verso +x. I gradini 5–8 restano appesi con la soletta frastagliata e i ferri piegati;
      il corrimano sopra resta, sotto si spezza e pende. Sotto, il mucchio: tre gradini interi caduti, un pezzo di
      soletta, calcinacci e mattoni, polvere per terra (`piatto_polvere`). Urti `col_macerie1…3`, gradoni da 25 cm
      fino a 75 cm, poi il primo gradino appeso è a 87,5 cm (12,5 cm più su); `col_rampa` liscia sulla parte appesa.
    - `barricata-rottami`: 2,8 × 2,8 × 0,8. Armadio sdraiato, rete del letto, materasso, porta vecchia, cassette e
      cartoni, la tavola a gambe all'aria contro il solaio, sedia, due copertoni, sacchi, assi inchiodate da muro a
      muro, puntelli e compensato dietro, filo spinato in cima. Varianti `intera` (`col_barricata`) e `sfondata`
      (buco di 1 m in mezzo, rete, sedia, assi e un copertone per terra davanti; urti ai lati e sopra il buco).
    - `cartello-pericolo`: cartone col pennarello, rosso «ПРОХОДА НЕТ» e nero «Nu este trecere» (scritte fatte con
      il testo di Blender e convertite in mesh), appeso col fil di ferro; origine sul corrimano.
  - `client/src/assets/catalog/citta/scalaCrollata.ts`, `client/src/assets/index.ts`, `docs/assets.md`,
    `docs/persone-nuove.md`.
- **Lavoro di altri:** nessuno toccato.
- **Provato:** anteprime in Blender; in `/assets.html` (categoria palazzo) rampa, barricata nelle due varianti e
  cartello. `npm run typecheck`, `npm run build`.
- **Non provato:** salire sul mucchio nel gioco (gli urti sono pensati per il controller, non provati).
