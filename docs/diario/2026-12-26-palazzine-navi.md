# Le case dei portuali a Navi

- **Chi:** Phil, con Claude
- **Ramo:** `palazzine-navi`
- **Cosa cambia per chi gioca:** a Navi ci sono due palazzine da derubare, la 2 e la 4, dietro il parco giochi: 14 case,
  aperte tutte le notti (ci si arriva col ponte pagato). Sono un tipo nuovo, la casa dei portuali: scala di legno che
  scricchiola, e a ogni piano un portellone da cui si cala la roba in strada col paranco, o si salta. Sulla cartina di Navi
  sono arancioni, e le soffiate ne parlano se il ponte è pagato
- **File toccati:** modelli nuovi in `blender/scale/portuali.py` (`scala-portuali`, `portellone-carico`, `paranco`,
  `portale-portuali`); `shared/src/items.ts` (`NAVI_FLATS`, `inNavi`); `client/src/world/city/` (`stairwell.ts`,
  `building.ts`, `city.ts`, `plan.ts`); `client/src/world/navi/` (`layout.ts`, `navi.ts`); `game/galleries.ts`,
  `game/night/noise.ts`, `game/map/navi.ts`, `game/map/tips.ts`; `scripts/controlla-piante.ts`
- **Lavoro di altri:** nessuno. I due blocchi grigi che c'erano al loro posto (chiusi) non ci sono più
- **Provato:** nel gioco, di giorno e di notte: la scala della 2 a piedi fino in cima, la calata di un televisore dal
  secondo piano, il salto dal primo, il percorso della milizia fin dentro le case, gli abitanti, la cartina
- **Non provato:** in Discord; in più giocatori; una notte intera col bottino portato in base; le scritte in spagnolo sullo
  schermo
