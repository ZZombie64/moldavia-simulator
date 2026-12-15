# Niente più roba fantasma nel baule

- **Chi:** Phil, con Claude
- **Ramo:** `baule-fantasma`
- **Cosa cambia per chi gioca:** quando il server manda di nuovo tutto il mondo (riconnessione, server ripartito, nuova
  notte) la roba che non è più nel baule sparisce davvero; prima restava visibile ma non esisteva.
- **File toccati:** `client/src/items/loot.ts` (`applyWorld`: `removeFromParent` invece di `scene.remove`, perché gli
  oggetti nel baule sono figli della macchina, non della scena).
- **Lavoro di altri:** la riga era di Phil (prima versione giocabile); fa la stessa cosa, ora anche per il baule.
- **Provato:** in locale, da console: un oggetto messo nel baule con `applyWorld` (la macchina passa da 37 a 38 figli),
  poi un mondo vuoto: torna a 37. Typecheck e build.
- **Non provato:** con due schede e una riconnessione vera. La causa delle disconnessioni su Discord non era nel codice:
  Fly spegneva la macchina ogni 5 minuti perché l'account era ancora in prova (senza carta).
