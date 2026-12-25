# Modelli poveri: il negozio di vestiti e la roba di casa

- **Chi:** Phil, con Claude
- **Ramo:** `luci-modelli`
- **Cosa cambia per chi gioca:** il negozio di vestiti non è più una boutique: è l'alimentari di prima riaperto con quattro
  soldi, scrostato fuori e rattoppato dentro, con un neon che sfarfalla. Franciscu, il banco, la porta e gli orari sono
  gli stessi. Nelle case 27 mobili e oggetti che erano scatole in codice adesso sono modelli poveri e rattoppati: divano,
  letti, tavoli, sedie, libreria, pianoforte, porte, lampade, cassette della posta, contatori, bagno, stufa, acquario,
  tappeti. Poi quello che sta appeso ai muri (quadri, foto, specchio, orologi, icona, piatti, calendario), la roba da
  garage (banco, scaffale, radio, cassaforte, doppietta) gli animali del quartiere (cane, gatto, piccione) e
  il resto della roba sparsa per le case (sedia coi vestiti, conserve, scatoloni, damigiane, stendino, stufa a legna,
  pile dell'accumulatore e così via).
- **File toccati:** `blender/casa/povero.py` (attrezzi comuni: assi storte, imbottiture, vernice scrostata, nastro, scritte a
  mano) e `rifai.py` (lancia gli script senza aprire Blender); `blender/negozio-vestiti/` (script nuovi) e i modelli del
  negozio; `catalog/negozi/vestiti.ts`, `world/city/clothesShop.ts`; `world/city/city.ts` (il tubo guasto e la sua luce);
  gli altri script di `blender/casa/` (`salotto`, `ingresso`, `muri`, `officina`, `animali`, `casa3`) e i loro modelli;
  `catalog/casa/`, `catalog/citta/`, `catalog/oggetti/armi.ts`, `catalog/persone/persone.ts`.
- **Lavoro di altri:** il negozio di prima era di Phil e fred (ramo `negozio-vestiti`): tenuti misure, collisori, posti, nomi,
  logo; rifatti gli arredi. `blender/insegna-vestiti/negozio_vestiti.py` è diventato `blender/negozio-vestiti/insegna.py`.
- **Provato:** negozio di giorno e di notte (chiuso) nel gioco; la roba di casa in galleria, un pezzo alla volta; typecheck,
  `npm run piante`, confronto di ingombri, collisori e luci con quelli di prima.
- **Non provato:** la roba di casa dentro gli appartamenti, nel gioco; in due giocatori insieme.
