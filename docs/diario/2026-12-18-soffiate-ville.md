# Soffiate dalle palazzine, due villette aperte per notte

- **Chi:** Davide, con Claude
- **Ramo:** `soffiate-ville`
- **Cosa cambia per chi gioca:**
  - Fra le soffiate c'è al più una villetta, e nessuna se la soffiata è una sola: le altre sono palazzine.
  - Ogni notte sono aperte solo due villette, sempre compresa quella della festa se c'è. Nelle altre la famiglia è
    via: non si entra, né dalla porta né dalla finestrella della cantina, e il nonno non dorme nel capanno.
- **File toccati:**
  - `shared/src/items.ts`: `OPEN_VILLAS`, `openVillas(lootSeed)` e `villaAway`.
  - `server/src/room.ts`: `open` non apre una villetta chiusa stanotte (porta e finestrella).
  - `client/src/game/night.ts`: le villette chiuse escono da `homes` (niente abitanti, cane e trappole), niente
    scasso né finestrella, niente nonno nel capanno, la scritta davanti alla porta.
  - `client/src/game/mapModel.ts`: `tipsFor` salta le villette chiuse e ne tiene al più una.
- **Lavoro di altri:** `tipsFor` (di Phil): stesso ordine per valore, solo i due filtri in più.
- **Provato:** typecheck e build. Nel browser, su 300 notti:
  - Villette fra le soffiate: con una soffiata da 284 su 300 a 0; con 3 da 726 su 900 a 253; con 5 da 1005 su 1500 a
    275; con 8 da 1252 su 2400 a 288.
  - Sempre due villette aperte, quella della festa sempre fra loro.
  - Di notte il server apre la villetta aperta e rifiuta porta e finestrella di quelle chiuse; davanti alla porta
    chiusa compare la scritta.
- **Non provato:** con due schede.
