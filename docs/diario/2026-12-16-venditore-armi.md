# Il venditore d'armi nel garage aperto

- **Chi:** Davide, con Claude
- **Ramo:** `venditore-armi`
- **Cosa cambia per chi gioca:** nel garage aperto del palazzo 12, davanti alle casse di munizioni e girato verso il
  portone, sta in piedi il venditore d'armi: anziano, pelato, robusto, felpa col cappuccio marrone abbassato e
  pantaloni scuri (dall'immagine di riferimento di Davide). È fermo e non parla né vende ancora niente.
- **File toccati:** `client/src/assets/catalog/oggetti/arsenale.ts` (asset `venditore-armi`: il modello
  `persona-uomo` di Blender coi colori suoi, capelli color pelle, cappuccio e lacci aggiunti, collisore),
  `client/src/world/garage/open.ts`, `docs/assets.md`, `docs/design.md`.
- **Lavoro di altri:** usa il modello `persona` di Blender (di Filippo) senza cambiarlo.
- **Provato:** typecheck, build; in gioco (mock) da lontano e da vicino, nessun errore in console.
- **Non provato:** con due schede.
