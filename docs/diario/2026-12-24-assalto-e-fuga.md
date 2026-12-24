# Il colpo in banca con l'allarme: assalto e fuga rifatti

- **Chi:** Phil, con Claude (e quattro agenti: assalto, fuga, modelli, animazioni ed effetti)
- **Ramo:** `assalto-e-fuga`
- **Cosa cambia per chi gioca:** l'assalto dura di più e ha un ritmo (arrivo, assalto, ritirata, calma). Ci sono la guardia
  con lo scudo antisommossa, che si crepa e si spacca, e il tank con la mitragliatrice a canne rotanti e la visiera che
  salta. Le guardie si coprono, avanzano a turno, ricaricano, si ritirano se ferite. Armi, colpi a segno e impatti si
  sentono e si vedono di più. La fuga ha quattro fasi: piazza sotto il fuoco, giro per Navi con le volanti che sparano e
  speronano, ponte che si alza, ultime volanti da seminare. L'auto ha una vita, e ce n'è una di riserva. Munizioni: 120
  per la pistola, 250 per la mitraglietta. Difficoltà uguale da uno a cinque (75% di riuscita per un gruppo medio).
- **File toccati:** `server/src/assalto.ts`, `heist.ts`, `fuga.ts` (nuovo), `room.ts`; `shared/src/heist.ts`,
  `heistEscape.ts` (nuovo), `gear.ts`; `client/src/heist/` (`bank.ts`, `escape.ts`, `guardAnim.ts` nuovi o rifatti,
  `hud.ts`, `feel.ts`), `combat/gunfx.ts`, `characters/`, `npc/militia.ts`, `audio/sfx.ts`; `blender/banca/assalto.py` e i
  modelli nuovi (scudo, mitragliatrice, visiera, blocchi, striscia chiodata).
- **Lavoro di altri:** la milizia di `npc/militia.ts` (Davide): nelle notti normali si comporta come prima, il resto vale
  solo con l'allarme della banca.
- **Provato:** nel gioco vero, da soli: tre ondate con lo scudo, tutte le pose, piazza, giro, blocchi, ponte, quartiere,
  «seminati», auto distrutta e riserva; nessun errore, circa 6 ms a fotogramma. Difficoltà misurata con partite simulate:
  72, 78, 76 e 72% da uno a quattro (200 l'una), circa 75% in cinque. Prove automatiche dell'assalto e della fuga.
- **Non provato:** a più giocatori veri, i suoni a orecchio, gli spari dal finestrino con un passeggero vero, la difficoltà
  della fuga con persone alla guida.
