# Modelli della mappa, giro 3: il verde (righe A)

- **Chi:** XVII, con Claude
- **Ramo:** `modelli-verde` (parte da `modelli-arredo`)
- **Cosa cambia per chi gioca:** alberi e cespugli della città sono rifatti in Blender, con più specie. Erba alta e
  canne sono nuove, solo in galleria finché la mappa non le sparge.
- **Cosa c'è:**
  - `albero` ↻: `tondo`, `pioppo`, `tiglio`, `betulla`, `salice` (i rami che pendono), `spoglio` (con un sacchetto
    impigliato). I tronchi in città sono imbiancati in basso, come prima. Scatola `col_tronco`. Circa 330 triangoli.
    `a-caso` (quella che usa la città) sceglie la specie e la gira: tira dal generatore **gli stessi numeri di prima**,
    così il resto della città non si sposta.
  - `cespuglio` ↻: `tondo`, `spelacchiato` coi rametti, `lilla` in fiore, `rosa-canina` con le bacche; `a-caso`
    come per l'albero (due numeri, come prima). Senza scatola d'urto, come prima.
  - `erba-alta` (nuova): tre ciuffi da 1–1,6 m, alti mezzo metro; circa 90 triangoli.
  - `canne` (nuove): due ciuffi alti 2 m coi sigari marroni.
- **Cosa si perde:** gli alberi di prima cambiavano altezza a caso; quelli di Blender hanno l'altezza della loro
  specie (da 4,5 a 9 m). La varietà ora viene dalle specie e dal giro.
- **File toccati:** `blender/albero/`, `blender/cespuglio/`, `blender/erba-alta/`, `blender/canne/` (nuovi); le righe
  di albero, cespuglio, erba alta e canne in `catalog/citta/esterni.ts` e `citta.ts`; `docs/assets.md`.
- **Lavoro di altri:** `streets.ts` e `courtyards.ts` non cambiano (chiamano `a-caso` come prima).
- **Provato:** typecheck, build; tutte le varianti in galleria; `a-caso` per albero e cespuglio.
- **Non provato:** quanto pesa la città con centinaia di alberi nuovi; di notte.
