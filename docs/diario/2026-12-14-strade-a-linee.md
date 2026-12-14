# Strade come linee (in corso)

- **Chi:** Phil, con Claude
- **Ramo:** `strade-a-linee`. **Non finito: da non unire.**
- **Cosa cambia per chi gioca:** niente, il codice nuovo non è ancora usato.
- **Fatto:** `world/city/roads.ts`, le strade come linee di punti con gli angoli arrotondati; `scripts/impronta-citta.ts`, per
  controllare che la mappa di adesso resti identica.
- **Da fare:** incroci, uscite e percorsi fra le uscite; poi farli usare a milizia (`carSpot`, `roadEnds`, `nextCorner`),
  traffico e passanti (`npc/life.ts`), terreno, `nav.ts` e mappa di carta. `streets.ts` resta com'è fino alla pianta nuova.
- **Lavoro di altri:** niente toccato.
- **Provato:** le linee sulle strade di `docs/mappa/pianta.json`: chi tiene la corsia in curva non fa scatti.
- **Non provato:** nel gioco.
