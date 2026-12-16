# Il garage aperto del vicino

- **Chi:** Davide, con Claude
- **Ramo:** `garage-aperto`
- **Cosa cambia per chi gioca:** nel palazzo 12 (`c7`), sulla facciata est che dà sul giro del cortile della banda, a
  circa 60 m dal covo, c'è al piano terra un garage aperto grande come il covo (8,4 × 11,4 m dentro, portone 3,2 × 2,3
  m), senza saracinesca. Arredo diverso dal covo: la cantina di un vicino, con scaffali delle conserve, damigiane,
  cassette di patate, cassapanca, banco da lavoro, bici appesa, bombole, scatoloni e tavolo del domino con gli
  sgabelli. Pareti a calce con lo zoccolo verde, una trave sul soffitto e una lampadina accesa dentro e una fuori.
  Per ora si entra e basta: niente oggetti da rubare né cose da usare.
- **File toccati:** nuovo `client/src/world/garage/open.ts` (`OPEN_GARAGE`, `buildOpenGarage`, `inOpenGarage`);
  `client/src/world/city/building.ts` (il palazzo `c7` si costruisce col garage, niente finestre né portoni dove c'è
  il garage); `client/src/world/city/city.ts` (niente siepi davanti al suo portone); `docs/design.md`.
- **Lavoro di altri:** `building.ts` e `city.ts` (di Phil, la mappa la fa lui): tre righe aggiunte in
  `buildBuilding` e il portone del garage aggiunto a `doorways`, niente tolto. Gli altri palazzi restano uguali.
- **Provato:** typecheck, build; in gioco (mock) davanti e dentro il garage: portone in facciata, arredo, luce,
  nessun errore in console.
- **Non provato:** con due schede, e se ci entra la macchina (il portone è largo come quello del covo).
- **Avanzi:** la spia delle prestazioni (FPS, scheda video), lasciata a metà quando Davide ha trovato da solo la causa
  del lag, è in uno stash: «spia delle prestazioni (FPS, scheda video), lasciata a metà su richiesta di Davide».
