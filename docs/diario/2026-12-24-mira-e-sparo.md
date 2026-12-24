# 24 dicembre 2026 — Mira, sparo e animazioni del colpo

**Chi:** Phil, con Claude
**Ramo:** `mira-e-sparo`

## Cosa cambia per chi gioca

Tutto vale solo durante il colpo in banca, con le 9mm.

- **Si mira** col clic destro tenuto (LT col controller, se davanti non c'è niente da prendere): l'arma sale alle tacche, la
  visuale si stringe, si gira e si cammina più piano.
- **Il mirino dice la verità:** quattro tacche che si aprono camminando, correndo e a raffica, e si stringono da fermi,
  accovacciati o mirando. I colpi cadono lì dentro. Il rinculo rientra da solo.
- **In testa** fa molto più male, con un segno giallo e un suono suo. L'assalto con l'elmetto regge di più.
- **Ricarica vera:** il caricatore cade, la mano va in tasca e infila quello nuovo, a vuoto si tira anche il carrello. I colpi
  tornano quando il caricatore è dentro. Il numero diventa rosso quando ne restano pochi.
- **Animazioni:** l'arma si tira fuori dal fianco, segue in ritardo lo sguardo, si abbassa di corsa, il carrello resta aperto a
  vuoto. Meno fumo davanti al mirino.
- **Compagni:** adesso si vede che hanno la 9mm in mano (prima il server la scartava), dove puntano, il rinculo e la ricarica.
- **Guardie:** alzano l'arma prima di sparare, rinculano, e si piegano quando vengono prese.
- **La canzone del colpo rumoroso** ha i bassi più forti.

## File toccati

`client/src/game/night/guns.ts`, `client/src/game/night.ts`, `client/src/characters/viewmodel.ts`, `player.ts`,
`remotePlayers.ts`, `client/src/heist/bank.ts`, `feel.ts`, `client/src/combat/shooting.ts`, `gunfx.ts`,
`client/src/audio/sfx.ts`, `audio/musica/colpo-rave.mp3`, `suoni/colpo.py`, `client/src/ui/gamepad.ts`, `game/hud.ts`,
`main.ts`, `net/net.ts`, `client/index.html`, `client/src/style.css`, `server/src/heist.ts`, `server/src/game.ts`,
`shared/src/index.ts`, `server/test/colpo.test.ts`, `docs/colpo-banca.md`.

## Lavoro di altri

In `shooting.ts` sei righe di Davide: `entry` dice anche in che pezzo entra il colpo, chi viene preso resta lo stesso. Le armi delle
altre notti sparano come prima. `player.recoil` ha un terzo valore facoltativo; il server ora accetta in mano
tutte le armi di `WEAPONS`.

## Scelte da confermare

- Quanto si aprono i colpi, il danno in testa (× 2,5; × 1,5 all'assalto), l'Armato che ricarica in tre quarti del tempo.
- Le mani con le 9mm vanno a 24 scatti al secondo invece di 12, per leggere meglio mira e rinculo.
- LT mira solo quando non c'è niente da prendere.

## Provato

Nel gioco, da soli e con un secondo giocatore collegato: mira con le due armi, raffica, ricarica anche interrotta, corsa,
colpo in testa, pose delle guardie, arma del compagno. Una prova automatica nuova per i colpi in testa.

## Non provato

Un controller vero, una sparatoria in più persone, la canzone ascoltata dalle casse (i bassi sono stati misurati).
