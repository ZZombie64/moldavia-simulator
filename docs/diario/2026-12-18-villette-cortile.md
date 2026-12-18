# Il cortile delle villette: il motocoltivatore e la damigiana davanti al capanno

- **Chi:** Davide, con Claude
- **Ramo:** `villette-cortile` (lavoro 17, terzo colpo, della lista di Davide)
- **Cosa cambia per chi gioca:** davanti al capanno di ogni villetta c'è il motocoltivatore (nuovo oggetto, 320 lei,
  a mani piene, pesante: il Forte lo trascina meglio) e in una casa su due una damigiana piena. Si vedono e si
  prendono anche con la casa chiusa; stanno fuori dal giro della catena del cane.
- **File:** `shared/src/items.ts` (oggetto `motocoltivatore`, campo `yard`, `villaLoot`), `server/src/room.ts` (la
  roba `yard` si prende senza aprire la casa), `client/src/items/loot.ts` (posti e visibilità della roba del
  cortile), `client/src/world/apartments/apartment.ts` e `villa.ts` (`yardSpots`), `client/src/items/grab.ts` (il
  peso), `catalog/oggetti/bottino.ts` (il modello di fred).
- **Lavoro di altri:** il modello `motocoltivatore` di fred, usato com'è; nessun file di fred toccato.
- **Provato:** typecheck, build, piante. Nel gioco: nelle sei villette il motocoltivatore e, dove c'è, la damigiana
  davanti al capanno; preso il motocoltivatore col Forte con la casa chiusa (il server lo dà) e mollato a terra (il
  server lo segna lì).
- **Non provato:** portarlo fino al baule della macchina (la pagina di prova andava a 1 fotogramma al secondo), e se ci
  sta dentro. Non fatti: il lucchetto del cancello, la moto col sidecar da guidare, il nonno nel capanno.
