# Le armi del colpo rifatte

- **Chi:** Phil, con Claude
- **Ramo:** `armi-colpo`
- **Cosa cambia per chi gioca:** pistola e mitraglietta del colpo hanno modelli nuovi, fatti per gli accessori: il mirino sta
  nella sua sede, il silenziatore si avvita sul filetto, e insieme ai mirini c'è un freno di bocca (solo estetico). La
  ricarica è rifatta: la mano porta davvero il caricatore, e da vuota tira il carrello o la leva. Anche i compagni ricaricano
  sul serio invece di agitare un braccio. Danno, colpi e durata della ricarica sono quelli di prima
- **File toccati:** `blender/banca/armi.py` (nuovo: `pistola9`, `mitraglietta9`, `silenziatore9`, `freno9`, `frenomitra9`; via da
  `banca.py`), `client/src/characters/` (`reload9.ts` nuovo, `viewmodel.ts`, `optics.ts`, `remotePlayers.ts`),
  `client/src/game/night/guns.ts`, `catalog/navi/banca.ts`, `docs/colpo-banca.md`, `docs/assets.md`
- **Lavoro di altri:** nessuno. Le guardie usano gli stessi due modelli, senza accessori
- **Da sapere:** il caricatore pieno conta al 62% (pistola) e al 64% (mitraglietta) della ricarica, prima al 68%: conta solo per
  chi mette via l'arma a metà
- **Provato:** nel gioco: tutte le tappe delle due ricariche in prima persona, una ricarica vera della pistola col tasto R (15,
  0, 15 colpi), mira con e senza lente, silenziatore, un secondo giocatore finto che ricarica la mitraglietta
- **Non provato:** un colpo intero; le guardie coi modelli nuovi in mano; i tempi dei suoni a orecchio; in Discord
