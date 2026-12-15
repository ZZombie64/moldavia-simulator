# La mappa con M più leggibile

- **Chi:** Phil, con Claude
- **Ramo:** `mappa-leggibile`
- **Cosa cambia per chi gioca:** la mappa di carta che si tira fuori con M è più grande (quasi tutto lo schermo) e
  dritta. I palazzi si staccano dal verde: cortili più chiari, palazzi chiusi più scuri, quelli in cui si entra di un
  arancione più acceso; strade più larghe. Freccia tua più grande e col bordo scuro, compagni, milizia, macchina e
  cartellini delle soffiate più grossi. Il foglietto accanto ha scritte più grandi e una legenda con una voce per riga
  (anche tu, compagni, palazzi chiusi, soffiata e negozi, che prima mancavano). Con tante soffiate il foglietto si stringe da
  solo (classe `many`) per stare nello schermo.
- **File toccati:** `client/src/game/mapModel.ts` (colori, misure dei segni, bordo della freccia), `client/src/game/night.ts`
  (misura e posizione della mappa in mano, classe `many`), `client/index.html` (legenda), `client/src/style.css`
  (foglietto; le regole nuove delle soffiate valgono solo dentro `#map-notes`, la lavagna resta com'era).
- **Lavoro di altri:** `mapModel.ts` è anche la lavagna del garage (`main.ts`): ha preso gli stessi colori e segni,
  controllata a occhio e va bene.
- **Provato:** in dev a 1280×720, di giorno: mappa e foglietto in inglese; con 8 soffiate finte il foglietto ci sta
  (659 px su 720). Lavagna del garage guardata da vicino.
- **Non provato:** di notte con compagni e milizia sulla mappa, schermi più bassi di 720 px.
- **Con lo Sputnik di Davide (PR 21):** lui aggiunge «negozi» alla vecchia legenda; qui c'è già nella nuova. Nel conflitto su `client/index.html` si tiene questa legenda (eventualmente con «anche lo Sputnik»).
