# Il garage in ordine, e gli abbellimenti vivi

- **Chi:** Phil con Claude
- **Ramo:** `garage-vivo`
- **Cosa cambia per chi gioca:**
  - Nei tre garage nessun mobile sta più dentro un altro, in un muro o nel soffitto. Erano una ventina: schedari e rottami nei
    muri, taniche una nell’altra, l’acquario dentro la lavagna del colpo, il samovar mezzo fuori dal bancone, le lucine dietro
    alla lavagna. I tubi appesi nel capannone, che bucavano il muro, non ci sono più.
  - Cucù e quadro non stanno più dietro alla testa dello Zio Tolea.
  - Gli abbellimenti sono rifatti o ritoccati, si muovono e si usano con E: vedi `docs/design.md`, «Il garage cresce».
- **File toccati:** `client/src/garage/decor/` (nuovo) e `luxury.ts`; `world/garage/interior.ts` e `layout.ts` per i posti;
  `shared/src/garage.ts` e `server/src/garage.ts` (`deco`: lo stato di tutti); `blender/casa/lusso.py`; `npm run garage`
  (`scripts/controlla-garage.ts`), che misura la superficie vera di ogni mobile e segnala gli incastri.
- **Lavoro di altri:** i modelli di casa da cui vengono acquario, ventilatore, cucù e pendola restano com’erano negli appartamenti.
- **Provato:** `npm run garage` a posto; tutti e tre i garage guardati in gioco con ogni abbellimento comprato; la prova del server
  in `server/test/garage.test.ts`. Con gli abbellimenti un fotogramma costa circa un millisecondo in più.
- **Non provato:** in più persone insieme, e i suoni nuovi a orecchio.
