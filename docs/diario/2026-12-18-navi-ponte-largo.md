# Navi: il ponte largo come il viale, col levatoio di fred alle due teste

- **Chi:** Davide, con Claude
- **Ramo:** `navi-ponte-largo`
- **Cosa cambia per chi gioca:** il ponte sul lago era largo 8 m e il viale che ci arriva 17: non combaciavano. Ora
  il ponte è largo 17 da una riva all'altra. A tutte e due le teste c'è il **ponte levatoio di fred** (abbassato),
  allargato a 17; in mezzo tre campate fisse con lo stesso asfalto e lo stesso marciapiede stretto del levatoio. Di
  là la strada di Navi ha la misura del viale (12 di asfalto, marciapiedi da 2,5); la banchina del porto, la lancia
  della guardia e la piazza si sono scostate per fargli posto.
- **File toccati:**
  - `client/src/world/navi/navi.ts`: il ponte (due levatoi allargati con `stretch`, campate fra le punte), la
    banchina a partire dal ponte, i marciapiedi delle strade con la loro larghezza.
  - `client/src/world/navi/layout.ts`: `BRIDGE.half` 8,5, `SOUTH_BANK`, la banchina, la piazza, la strada del ponte.
  - `client/src/assets/catalog/navi/porto.ts`: la campata larga 17; il muro della ringhiera copre il marciapiede
    stretto come sul levatoio, così chi striscia il bordo passa dall'uno all'altra senza sbattere.
- **Lavoro di altri:** il levatoio di fred (`catalog/citta/navi.ts`) usato com'è, allargato solo dove si piazza.
- **Provato:** typecheck, build, `npm run piante`. In locale: il raccordo col viale e quello con la strada di Navi
  visti da terra e dall'alto; in macchina dal viale a Navi (fino a 50 km/h), vicino ai bordi da tutte e due le parti
  e strisciando la ringhiera sui due giunti levatoio-campata: si passa.
- **Non provato:** con due schede (è tutto fermo e uguale per tutti).
