# Pelliccia della nonna e samovar in Blender

- **Chi:** XVII, con Claude
- **Ramo:** `bottino-blender`
- **Cosa cambia per chi gioca:** due pezzi del bottino hanno un modello nuovo, fatto in Blender.
  - **Pelliccia della nonna:** piegata (in mano e nelle borse) è un cuscino di pelo coi ciuffi, il collo chiaro, le
    maniche in croce, i bottoni e la fodera rossa che spunta; appesa nell'appartamento (`in-posto`) è un cappotto
    di pelo sulla gruccia di legno, largo in fondo, con le maniche e i polsini chiari.
  - **Samovar:** pancia d'ottone scanalata su un piedino quadro, maniglie nere ai lati, rubinetto davanti (+x),
    corona e la teiera bianca col bordo blu sopra.
  - Misure: la pelliccia come prima (appesa alta 1,15 m col gancio); il samovar con la teiera è alto 0,64 m (prima
    0,51). Nell'inventario prendono le stesse caselle di prima, perché lì la scala viene dalla forma.
- **File toccati:** `blender/bottino-pelliccia/` e `blender/bottino-samovar/` (nuovi);
  `catalog/oggetti/bottino.ts` (i due oggetti usano `k.model`; il loro vecchio caso in `parts` resta ma non si usa);
  `docs/assets.md`.
- **Lavoro di altri:** il catalogo del bottino è di Phil, cambia solo la scelta per questi due.
- **Provato:** typecheck, build; i tre modelli nella galleria.
- **Non provato:** dentro un appartamento e nelle borse in gioco.
