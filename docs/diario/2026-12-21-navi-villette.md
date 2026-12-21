# Le cinque villette sulla collina di Navi

- **Chi:** Phil, con Claude
- **Ramo:** `navi-villette`
- **Cosa cambia per chi gioca:** sulla collina di Navi ci sono cinque villette da svaligiare, col cancello, il cane, la
  cantina e la famiglia. Ogni notte se ne aprono due. Bisogna aver pagato il ponte; se è pagato, il portinaio può
  parlarne nelle soffiate. Se qualcuno chiama la milizia, la volante arriva dai posti di blocco di Navi. Il lago la ferma.
- **File toccati:**
  - `shared/src/items.ts`: `NAVI_VILLAS`, quali si aprono (nel quartiere restano le stesse di prima);
  - `client/src/world/apartments/villa.ts`, `context.ts`: una villetta può stare in quota (`Building.y`);
  - `client/src/world/navi/`: i lotti e la rete delle strade (`layout.ts`), i vialetti (`collina.ts`), il buco delle
    cantine (`navi.ts`), gli steccati (`citta.ts`);
  - `client/src/world/nav.ts`: i percorsi hanno una griglia per sponda, il quartiere e Navi;
  - `client/src/npc/militia.ts`: le strade della sponda dove sta;
  - `client/src/game/mapModel.ts`: le villette sul foglio di Navi e le loro soffiate.
- **Lavoro di altri:** `villa.ts` e `nav.ts` sono di Davide e fred: per il quartiere i conti sono gli stessi. Corretto un
  difetto della mappa: la lettera della soffiata di una villetta finiva sul palazzo più vicino, ora sta sulla villetta.
- **Deciso da Phil:** due aperte su cinque a notte.
- **Scelte da confermare:** niente soffiate di Navi senza ponte; la milizia non passa il lago.
- **Provato** in locale, da soli: finestrella, botola, abbaino, cane, famiglia che si sveglia, volante che sale a V1, V2,
  V3 e V5 e se ne va, mappa, cancello chiuso.
- **Non provato:** in due giocatori; un colpo intero fino alla base col ponte pagato; la macchina della banda in cortile.
- **Già così anche nel quartiere:** davanti a una villetta chiusa gli agenti restano fermi alla porta fino a fine ricerca.
