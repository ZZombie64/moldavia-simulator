# Il colpo in banca: più lungo, più difficile, più chiaro

- **Chi:** Phil, con Claude
- **Ramo:** `colpo-piu-lungo`
- **Cosa cambia per chi gioca:**
  - **Soldi:** contano quanti siete. 300 lei a carico, due carichi per pila a persona, samovar 2.000 lei fissi. Il massimo
    è 4.400 da soli, 6.800 in due, 9.200 in tre, 11.600 in quattro, 14.000 in cinque.
  - **Due porte da trapanare:** la porta corazzata del corridoio e il caveau. Il trapano sta nel baule: si prende, si
    monta, si smonta e si porta alla seconda porta. Il codice del caveau accorcia il secondo giro.
  - **Samovar da trascinare** a mano fino al baule dell'auto.
  - **Assalto a ondate:** la milizia entra dalle due porte a squadre, si ripara, avanza, aggira, va a fermare il trapano e
    lancia lacrimogeni; dalle ondate dopo arriva la squadra con l'elmetto. Nessuno sta più addosso agli altri.
  - **Si capisce quando sparano:** bordo rosso, freccia verso chi ti ha preso, fischio dei colpi vicini, croce quando
    colpisci. In alto a sinistra: che ondata è, quanti restano, quando arriva la prossima.
  - **I corpi non bloccano più il passaggio.**
  - **Auto della fuga:** il portellone si apre; dentro ci sono trapano, munizioni e medicazioni, e ci si carica l'oro.
  - **Dopo ogni colpo si rifà tutto**, trapano compreso.
- **File toccati:** `shared/src/heist.ts` (regole), `server/src/assalto.ts` (nuovo: come si muove la milizia),
  `server/src/heist.ts`, `client/src/heist/` (`bank.ts`, `interior.ts`, `hud.ts`, nuovo `feel.ts`), `vehicles/car.ts`,
  `items/grab.ts`, `characters/ragdoll.ts`; modelli in `blender/auto-fuga`, `blender/banca`, `blender/gente`.
- **Lavoro di altri:** nessuno
- **Scelte da confermare:** il codice accorcia il secondo trapano a meno di metà solo senza allarme; anche fallendo si perde
  il trapano; i militi caduti spariscono dopo 35 secondi.
- **Provato:** nel gioco, da soli: colpo intero dal baule alla paga con samovar; sparatoria con ondate, lacrimogeni, morte e
  colpo fallito; camminata attraverso i corpi. Prove automatiche su sei banche, da uno a quattro giocatori.
- **Non provato:** in più persone vere insieme; se la difficoltà delle ondate è giusta giocando a mano.
