# 16 dicembre 2026 · cani-investiti · Davide (con Claude)

## Cosa ho fatto

Voce 8 della lista di Davide (`docs/mappa/davide.md`): i randagi si investono, e volano via.

- **Cosa cambia per chi gioca:** prima la macchina della banda passava attraverso i cani randagi; ora chi li prende in corsa
  li spara via nella direzione della macchina, più lontano e più in alto dei passanti. Poi restano a terra come ragdoll e si
  rialzano dopo 9 secondi, come i passanti investiti. Si sentono un guaito e il botto; la macchina rallenta meno che con una
  persona.
- **Come:**
  - chi guida controlla anche `life.strays()` in `client/src/main.ts`, accanto al giro dei passanti, con lo stesso
    `lifeCar.hit`;
  - la spinta è la velocità della macchina × 1,5, e in alto da 4 a 6 m/s (più veloce, più in alto);
  - per mandarla si riusa il messaggio `walker` col campo nuovo `stray` (`shared/src/index.ts`); il server lo rimanda a
    tutti, solo se chi lo manda è al volante (`walker` in `room.ts`, controllo di sempre);
  - ogni client chiama `street.runOverStray` (`npc/streetBodies.ts`);
  - `fell` ha un parametro `fly`: per l'investimento la spinta la decide già chi guida, quindi lì niente ×1,8 dei colpi;
  - `sfx.crash` più piano e `car.bump(push, 25)`, contro 70 per una persona.
- Uguale per tutti come i passanti: la spinta la decide chi guida e passa dal server, niente `Math.random`. Il rumore di notte è
  quello degli altri investimenti: per i passanti non c'è un rumore a parte, e non l'ho aggiunto nemmeno qui.

## Parti di altri toccate

- `client/src/main.ts`: un giro in più accanto a quello dei passanti, e il messaggio `walker` che sceglie fra passante e
  randagio.
- `npc/streetBodies.ts`: un parametro in più a `fell` (il default è quello di prima) e `runOverStray`.
- `shared/src/index.ts`, `server/src/game.ts`, `server/src/room.ts`: il campo `stray`, facoltativo.

## Provato

- Di notte, con due schede (Autista al volante e Forte), ho fatto correre la macchina a 14 m/s contro i randagi.
  - Chi guida ne ha presi tre, li ha mandati al server con `stray` e spinta (20,7 avanti, 5,7 in alto).
  - L'altra scheda li ha messi a terra; due su tre sono finiti più o meno nello stesso punto nelle due schede (3 m di scarto).
  - Il terzo è finito 28 m più in là, ma nella prova facevo correre il tempo solo nella scheda di chi guida.
- `typecheck`, `build`.
- Non provato: guidare davvero col volante (la macchina l'ho spinta a mano), sentire il guaito e il botto, Discord.
