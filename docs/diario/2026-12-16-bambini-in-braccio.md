# 16 dicembre 2026 · bambini-in-braccio · Davide (con Claude)

## Cosa ho fatto

- **Cosa cambia per chi gioca:** i bambini per strada li prende in braccio chiunque, con R, anche di giorno. Solo il Forte li
  lancia col clic; gli altri li posano con R (il clic non fa niente). Un bambino lanciato o posato resta a terra 20 secondi e poi
  torna a camminare. Non muore mai, nemmeno dal balcone, e non si può colpire, nemmeno a terra.
- **La regola [deciso]** «I bambini no» (`design.md`, «Per strada») resta per gli spari. Phil ha dato l'ok, riferito da Davide in chat,
  a prenderli in braccio e a lanciarli. L'ho scritto in «Morti, sollevati e lanciati»; il fatto che i bambini non muoiano è [proposta].
- **Come:**
  - c'è un tipo di corpo nuovo, `bimbo` (`BodyKind` in `shared`), così il server distingue i bambini senza simulare i passanti;
  - il server (`room.ts`): `lift` accetta `bimbo:` da chiunque e in tutte e due le fasi; `hurl` azzera la spinta di chi non è il
    Forte; `landed` toglie la caduta mortale; di giorno il `tick` rialza i corpi scaduti (`bUntil`);
  - il client: `life.kids()` e `fell(i, kid)` (`npc/life.ts`); `street.kids()`, e i bambini restano fuori dai bersagli
    (`npc/streetBodies.ts`); in `items/lift.ts` chi non è il Forte di notte vede solo i bambini, e `thrower()` decide il lancio;
  - in `game/night.ts` il fuoco su chi sollevare vale per tutti; il ruolo di adesso si legge dal vivo (`isStrong`), perché di
    giorno si sceglie dopo che la partita è partita;
  - il ragdoll del bambino è piccolo (`KID_SCALE` 0,62 in `characters/ragdoll.ts`, come il modello). Prima nessun bambino
    andava a terra: con le misure da adulto sarebbe venuto coi pezzi staccati.

## Parti di altri toccate

- `characters/ragdoll.ts`: la tabella `PERSON` adesso nasce da `personSpecs(k)`, con gli stessi numeri a k = 1.
- `items/lift.ts`, `npc/life.ts`, `npc/streetBodies.ts`, `game/night.ts`, `server/src/room.ts`: solo aggiunte e condizioni
  allargate per `bimbo`. Per gli altri corpi resta tutto come prima.

## Provato

- Di giorno, con lo Scassinatore: R prende il bambino; il clic non lo lancia; R lo posa. È a terra in proporzione e dopo circa
  25 s torna a camminare.
- Di giorno, col Forte e un secondo giocatore: R prende il bambino e il clic lo lancia (20 m); l'altra scheda riceve il lancio a
  16,9 m/s.
- Un `hurl` mandato a mano da chi non è il Forte arriva agli altri con spinta 0.
- `typecheck`, `build`.
- Non provato: di notte (passa dalla stessa strada del Forte di sempre), il balcone, il controller.
