# Gente nuova, seconda parte: nel gioco

- **Chi:** Phil, con Claude
- **Ramo:** `gente-in-gioco`
- **Cosa cambia per chi gioca:** tutte le persone hanno un modello nuovo, ed è lo stesso in ogni posa: in piedi, sedute,
  a letto, sul divano, legate e a terra. Chi dorme o è svenuto chiude gli occhi, chi è sveglio sbatte le palpebre, da
  seduti si piegano le ginocchia. Quattro persone nuove: il prete, la postina e il tipo in tuta per strada, la
  venditrice di semi al mercato. Chi mira, telefona, brinda o alza le mani porta le braccia in avanti (prima andavano
  all'indietro). Chi è colpito a letto cade da sdraiato. Quando uno si alza, la coperta si sgonfia.
- **File toccati:** `client/src/assets/gente.ts` (nuovo: scheletro, pose, `raiseArm`, `inHand`, `lieDown`), `models.ts`,
  `kit.ts` e `index.ts` (modelli con le ossa), i cataloghi delle persone e dell'ufficio, `characters/ragdoll.ts`,
  `characters/wobble.ts`, `npc/residents.ts`, `npc/office.ts`, `npc/life.ts`, `game/party.ts`, `game/porters.ts`,
  `game/shedGuards.ts`, i `.glb` delle persone. L'asset `dormiente` è diventato `abitante` più `coperta`.
- **Lavoro di altri:** rifatti i modelli delle persone di fred (villette, porto, festa, Filipp, Franciscu, Prigozhin);
  i suoi `.blend` e i suoi script restano. Tolti cinque `.glb` superati (tre teste di chi dorme, due portinaie). Zio
  Tolea, la milizia e i bambini delle culle restano come sono (deciso da Phil).
- **Provato:** in gioco, da solo: strada, mercato, cortile, ufficio di Navi, abitanti a letto, in due, sul divano, che si
  tirano su, in giro, legati, con le mani alzate, al telefono, che mirano, colpiti a letto e sul divano; la portinaia a
  terra; la festa seduti, in piedi, che ballano e a terra. Le persone costano fino a 3 ms a fotogramma su una RTX 4070.
- **Non provato:** in due giocatori, e su un computer lento. Il nonno del capanno non si vede: oggi non compare mai
  (`GUARD_ODDS` a 0). La portinaia colpita resta accasciata sulla sedia invece di finire per terra, come prima.
