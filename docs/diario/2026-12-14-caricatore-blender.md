# I modelli di Blender entrano nella libreria

- **Chi:** Phil, con Claude
- **Ramo:** `caricatore-blender`
- **Cosa cambia per chi gioca:** niente, finché non arrivano modelli nuovi.
- **Cosa c'è di nuovo:** un `.glb` in `blender/<id>/` e una riga nel catalogo con `k.model('<id>')`; poi il modello si usa come
  quelli in codice. Istruzioni in `docs/assets.md`, «Modelli fatti in Blender».
- **File toccati:** `assets/models.ts` e `assets/blender.ts` (nuovi); `assets/kit.ts`, `assets/index.ts`, `assets/gallery.ts`,
  `main.ts`, `client/vite.config.ts` (i `.glb` piccoli restano file) e `scripts/controlla-piante.ts` (li legge dal disco).
- **Lavoro di altri:** niente toccato in `blender/`; il pupazzo si carica come prima.
- **Provato:** un modello di prova esportato da Blender 5.2, con due varianti e tutti i prefissi: lettura di misure, colori,
  perni e scatole; galleria; un'anta che si apre; dentro il garage sotto VHS; versione costruita. Poi è stato tolto.
- **Non provato:** scontrarsi davvero con un `col_…` camminando; tanti modelli insieme e il tempo di avvio; dentro Discord.
