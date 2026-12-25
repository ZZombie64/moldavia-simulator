# Abbellimenti per tutti i garage e biliardo giocabile

**Ramo:** `abbellimenti-biliardo` (parte da `sblocchi-garage`) · **Chi:** Phil con Claude

- **Abbellimenti facoltativi** [chiesti da Phil; quali e prezzi: proposta]: dieci in tutto, tre già nel box, due dall’officina,
  cinque nel capannone. Restano passando a un garage più grande (`shared/src/garage.ts`, `client/src/garage/luxury.ts`).
- **Il biliardo si gioca** [chiesto da Phil]: piramide russa a turni, vince chi arriva a 8. Il tiro lo calcola il server, la stessa
  simulazione gira nel client (`shared/src/billiards.ts`, `server/src/billiards.ts`, `client/src/garage/billiards.ts`).
- **Provato:** `server/test/biliardo.test.ts`, `server/test/garage.test.ts`; in gioco gli abbellimenti nei tre garage e una
  partita da soli.
- **Non provato:** una partita vera in due.
