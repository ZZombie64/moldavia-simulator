# Il cane lanciato lontano muore

- **Chi:** Davide, con Claude
- **Ramo:** `cane-lanciato`
- **Cosa cambia per chi gioca:** un cane (di casa o randagio) lanciato dal Forte che si ferma a più di 15 m (in piano)
  da dove è partito muore; più vicino resta stordito come prima. Prima moriva solo giù da un balcone.
- **File toccati:**
  - `shared/src/index.ts`: `DOG_LETHAL_THROW` = 15, accanto a `LETHAL_FALL`.
  - `server/src/room.ts`: `hurl` si segna da dove parte un cane lanciato (`dogFrom`, come `kidFrom` per i bambini);
    `landed` misura la distanza fino a dove si ferma e oltre i 15 m lo uccide con `kill`, come per la caduta.
    Niente messaggi nuovi fra client e server.
- **Lavoro di altri:** `landed` e `hurl` (di Phil e di altri): aggiunto solo il conto del cane, il resto com'era.
- **Provato:** typecheck, build. In locale, di notte col Forte: un randagio lanciato a 26 m muore (il server lo segna
  morto e resta a terra); uno lanciato a 9 m resta stordito.
- **Non provato:** il cane di un appartamento (stesso codice del randagio); con due schede.
