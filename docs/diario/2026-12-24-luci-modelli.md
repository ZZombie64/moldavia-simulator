# Modelli poveri: il negozio di vestiti e la roba di casa

- **Chi:** Phil, con Claude
- **Ramo:** `luci-modelli`
- **Cosa cambia per chi gioca:** il negozio di vestiti non è più una boutique: è l'alimentari di prima riaperto con quattro
  soldi, scrostato fuori e rattoppato dentro, con un neon che sfarfalla. Franciscu, il banco, la porta e gli orari sono
  gli stessi. Nelle case 27 mobili e oggetti che erano scatole in codice adesso sono modelli poveri e rattoppati: divano,
  letti, tavoli, sedie, libreria, pianoforte, porte, lampade, cassette della posta, contatori, bagno, stufa, acquario,
  tappeti.
- **File toccati:** `blender/casa/povero.py` (attrezzi comuni: assi storte, imbottiture, vernice scrostata, nastro, scritte a
  mano) e `rifai.py` (lancia gli script senza aprire Blender); `blender/negozio-vestiti/` (script nuovi) e i modelli del
  negozio; `catalog/negozi/vestiti.ts`, `world/city/clothesShop.ts`; `world/city/city.ts` (il tubo guasto e la sua luce);
  `blender/casa/salotto.py`, `ingresso.py` e i loro modelli; `catalog/casa/casa.ts`, `arredi.ts`, `catalog/citta/citta.ts`,
  `garage.ts`.
- **Lavoro di altri:** il negozio di prima era di Phil e fred (ramo `negozio-vestiti`): tenuti misure, collisori, posti, nomi,
  logo; rifatti gli arredi. `blender/insegna-vestiti/negozio_vestiti.py` è diventato `blender/negozio-vestiti/insegna.py`.
- **Provato:** negozio di giorno e di notte (chiuso) nel gioco; la roba di casa in galleria, un pezzo alla volta; typecheck,
  `npm run piante`, confronto di ingombri, collisori e luci con quelli di prima.
- **Non provato:** la roba di casa dentro gli appartamenti, nel gioco; in due giocatori insieme.
