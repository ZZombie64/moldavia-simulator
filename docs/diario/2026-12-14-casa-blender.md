# Sei mobili di casa rifatti in Blender

- **Chi:** XVII, con Claude
- **Ramo:** `casa-blender`
- **Perché questi:** nella galleria erano i più a scatola fra quelli che si vedono in quasi ogni appartamento
  (cucina, bagno, camera). Gli altri (letti, divani, parete attrezzata, lavatrice…) reggono ancora.
- **Cosa cambia per chi gioca:** stesse misure e stessi posti, scatole d'urto come prima (il water adesso ne ha una):
  - `frigo`: bombato davvero, spigoli tondi, cima a cupola col centrino, maniglia a leva cromata, targhetta senza
    scritte, un adesivo vecchio, zoccolo e piedini. Il punto `sopra` resta dov'era.
  - `fornello`: quattro fuochi con le griglie, manopole nere, porta del forno col vetro e la maniglia, paraschizzi,
    il pentolone del borsch col coperchio e la caffettiera.
  - `lavello`: mobile a due ante con le maniglie, piano d'acciaio con la vasca, piastrelle dietro, rubinetto a
    collo d'oca, piatti nello scolapiatti, detersivo e strofinaccio.
  - `vasca`: vuota dentro (con un velo d'acqua e una bacinella), bordo arrotondato, piedi a zampa, rubinetti con la
    doccia a telefono, la macchia di calcare sotto il rubinetto.
  - `water`: tazza con la tavoletta nera, cassetta alta col tubo e la catenella, i giornali al chiodo, il rotolo,
    la colatura sul muro.
  - `armadio`: ante a riquadri, cornice in cima, gambe, maniglie e la serratura; sopra la valigia e una scatola. Il
    legno prende ancora il colore `legno`.
- **File toccati:** `blender/frigo/`, `fornello/`, `lavello/`, `vasca/`, `water/`, `armadio/` (nuovi); in
  `catalog/casa/casa.ts` i loro `build` diventano `k.model(…)`; `docs/assets.md`.
- **Lavoro di altri:** `casa.ts` è di Phil: cambiano solo questi sei `build`.
- **Provato:** typecheck, build; i sei modelli in galleria; il gioco parte.
- **Non provato:** dentro gli appartamenti di notte; le scatole d'urto camminandoci contro.
