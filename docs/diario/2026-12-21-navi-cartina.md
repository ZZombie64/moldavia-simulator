# Navi come nella cartina di Davide: la collina, il dosso, gli edifici

- **Chi:** Phil, con Claude
- **Ramo:** `navi-cartina`
- **Cosa cambia per chi gioca:** Navi è diventata una città. A sud si sale sulla collina delle vigne, a piedi o in macchina,
  fino alla chiesa; a nord c'è la torre dell'acqua sul suo dosso. In città ci sono municipio, banca, mercato coperto,
  milizia, posta, mensa, circolo, scuola, benzina e cantiere delle barche. Sono chiusi (sotto il mercato si cammina). Con M,
  di là dal lago, si vede la mappa di Navi.
- **File toccati:**
  - `client/src/world/navi/collina.ts` (nuovo): quote, terrazze e strade della collina e del dosso;
  - `client/src/world/navi/citta.ts` (nuovo): dove stanno edifici, vigne, muretti, cantiere;
  - `client/src/assets/catalog/navi/citta.ts` (nuovo): diciotto modelli in codice;
  - `layout.ts`, `navi.ts`, `confini.ts`: il terreno più largo, le strade di collina, le recinzioni attorno;
  - `client/src/game/mapModel.ts` e `night.ts`: il foglio di Navi.
- **Lavoro di altri:** la pianta è di Davide. Tolti i due posti di blocco a sud, dove ora le strade salgono; un magazzino
  del molo spostato da z = −82 a −143 per far posto alla benzina; i container dietro l'ultimo blocco.
- **Diverso dalla cartina:** scritto in `docs/mappa/navi/README.md`.
- **Provato** in locale, da soli: a piedi e in macchina dalla strada di mezzo alla chiesa; il dosso; la gradinata; le
  recinzioni sui quattro lati; la mappa; di giorno e di notte.
- **Non provato:** in due giocatori; su un computer lento.
- **Da fare:** le cinque villette sulla collina, gli interni.
