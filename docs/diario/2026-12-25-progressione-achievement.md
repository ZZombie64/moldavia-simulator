# Progressione, achievement, giacche e tenuta tattica

**Ramo:** `progressione-achievement` (parte da `abbellimenti-biliardo`) · **Chi:** Phil con Claude

- **Sblocchi** [chiesti da Phil; cosa sta dove: proposta]: una regola sola per grado, garage e achievement, `lockOf` in
  `shared/src/locks.ts` (al posto di `garageLocked`). Il garage va a gradini: box primi livelli, officina secondi, capannone terzi.
- **Achievement rifatti** [nomi, medaglie e premi: proposta]: 38, di cui 15 nuovi, in cinque capitoli, con bronzo, argento e
  oro, il conteggio di quanto manca e il vestito che sbloccano. Quelli presi prima restano. Le bacheche hanno 8 colonne.
- **Nove giacche nuove**, otto dietro a un achievement e una, il corpetto, dietro al colpo; **tenuta tattica** in sette pezzi,
  in vendita dopo il primo colpo riuscito. Corpetto +50 vita (come il giubbotto pagato, non si sommano), elmetto +25, solo nel
  colpo. Modelli in `blender/pupazzo/vestiti/grado.py`; `pupazzo-base.glb` passa da 6,5 a 9,5 MB (4,3 compressi).
- **Armadio:** A/D gira solo il pupazzo: prima girava anche la videocamera e la schiena non si vedeva mai.
- **Provato:** `server/test/sblocchi.test.ts`; in gioco compere, armadio, mani in prima persona, bacheca.
- **Non provato:** la tenuta durante un colpo vero in più persone. `colpo.test.ts` «gli imprevisti» è fallito una volta nella
  serie completa e mai nei 27 giri successivi: è ballerino, la causa non è stata trovata.
