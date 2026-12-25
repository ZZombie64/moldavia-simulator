# Inseguimenti rifatti da zero

**Chi:** Phil (con Claude) · **Ramo:** `inseguimenti`

## Cosa cambia per chi gioca

- **La milizia guida sul serio:** frena prima delle curve, non si pianta più negli angoli, fa manovra.
- **Lavora in squadra:** una dietro, una di fianco, una che taglia la strada. A piedi accerchiano.
- **Più macchine:** in città arrivano rinforzi finché vi vedono, fino a 6. Nella fuga dalla banca da 3 a 6.
- **Seminarle è più lungo** (9 secondi senza farsi vedere, prima 6), ma si può sempre: sanno solo quello che hanno visto.
- **Nella fuga, se vi fermate** scendono e sparano. Prima otto militi attorno a un'auto rovesciata non facevano un danno:
  il gioco li credeva sempre coperti.

## File toccati

`client/src/npc/pursuit.ts` (nuovo), `client/src/npc/militia.ts`, `client/src/heist/escape.ts`, `client/src/game/night.ts`,
`server/src/fuga.ts`, `room.ts`, `shared/src/heistEscape.ts`, `index.ts`, `server/test/inseguimento.test.ts` (nuovo),
`fuga.test.ts`, `docs/design.md`, `docs/colpo-banca.md`, `docs/tabella-di-marcia.md`.

## Provato

- Prove automatiche: tre volanti stanno addosso a chi corre, nel quartiere e a Navi; manovra nel vicolo cieco; rinforzi.
- Nel gioco, da soli, con un pilota automatico: in città chiusi e arrestati da tre volanti; a Navi seminate cinque volanti
  allontanandosi prima che vedessero la macchina; nella fuga quattro volanti dietro a 80 all'ora, poi auto distrutta.

## Non provato

- Con più giocatori veri, e con una persona al volante: i numeri sono da tarare.
- Moto col sidecar inseguita, e i rinforzi mandati dal server visti nel gioco (solo nelle prove automatiche).
