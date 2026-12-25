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
  pile dell'accumulatore e così via). E i 29 mobili che erano già in Blender ma nuovi di fabbrica (armadio, comodino, frigo,
  lavello, pensile, fornello, vasca, credenza…) adesso sono ingialliti, scheggiati, arrugginiti e tenuti col nastro.
  A Navi gli edifici pubblici (municipio, milizia, posta, mensa, circolo, scuola, mercato, benzina, chiesa, torre
  dell'acqua) hanno l'intonaco che cade, infissi uno diverso dall'altro, lamiere rappezzate e insegne con le lettere storte.
- **File toccati:** `blender/casa/povero.py` (attrezzi comuni: assi storte, imbottiture, vernice scrostata, nastro, scritte a
  mano) e `rifai.py` (lancia gli script senza aprire Blender); `blender/negozio-vestiti/` (script nuovi) e i modelli del
  negozio; `catalog/negozi/vestiti.ts`, `world/city/clothesShop.ts`; `world/city/city.ts` (il tubo guasto e la sua luce);
  gli altri script di `blender/casa/` (`salotto`, `ingresso`, `muri`, `officina`, `animali`, `casa3`) e i loro modelli;
  `blender/navi/edifici.py`; `catalog/navi/citta.ts`, `catalog/casa/`, `catalog/citta/`, `catalog/oggetti/armi.ts`, `catalog/persone/persone.ts`.
- **Lavoro di altri:** il negozio di prima era di Phil e fred (ramo `negozio-vestiti`): tenuti misure, collisori, posti, nomi,
  logo; rifatti gli arredi. `blender/insegna-vestiti/negozio_vestiti.py` è diventato `blender/negozio-vestiti/insegna.py`.
  I 29 mobili invecchiati sono di fred: `blender/casa/vissuto.py` ci passa sopra senza toccare forma, misure e nomi (i `.blend`
  erano salvati con un Blender più nuovo del 5.2: riaperti e confrontati oggetto per oggetto, non manca niente).
- **Provato:** negozio di giorno e di notte (chiuso) nel gioco; la roba di casa in galleria, un pezzo alla volta; typecheck,
  `npm run piante`, confronto di ingombri, collisori e luci con quelli di prima.
  Gli edifici di Navi nel gioco, di giorno e di notte, dentro e fuori; `scripts/impronta-citta.ts` prima e dopo: stessi urti,
  percorsi, quote, luci e mappa di carta.
- **Non provato:** in due giocatori insieme.
