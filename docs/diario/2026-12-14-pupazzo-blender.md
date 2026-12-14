# Pupazzo base in Blender, stile PSX

- **Chi:** XVII, con Claude
- **Ramo:** `pupazzo-blender`
- **Cosa cambia per chi gioca:** niente, per ora. È un modello a parte in `blender/pupazzo/`, non caricato dal gioco.
- **File toccati:** solo file nuovi: `blender/pupazzo/` (`.blend`, `.glb`, README) e questa voce.
- **Lavoro di altri:** nessuno. Nessun file del codice toccato; il pupazzo del gioco (`catalog/persone/persone.ts`) è
  rimasto com'è e il modello è stato rifatto guardando quello.
- **Provato:** posa di prova in Blender (gomiti, dita, ginocchia, busto, testa, giacca che segue); il `.glb` contiene le
  4 mesh, uno scheletro di 33 ossa, colori sui vertici, pesi e i 7 punti di aggancio.
- **Non provato:** caricarlo nel gioco (Three.js), animazioni vere, i vestiti dell'armadio. Prima di portarlo in partita
  va deciso con Phil se si passa a modelli fatti in Blender (oggi ogni modello sta nel catalogo, in codice).
