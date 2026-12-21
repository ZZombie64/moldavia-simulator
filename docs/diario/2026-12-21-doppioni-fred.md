# Tolti i doppioni dalla lista di fred

- **Chi:** Phil, con Claude
- **Ramo:** `doppioni-fred`
- **Cosa cambia per chi gioca:** niente, solo documenti.
- **Cosa ho fatto:** alcuni modelli erano chiesti sia a fred sia a Filippo. Phil ha deciso di toglierli a fred:
  - le **tre casette diverse** (18 dicembre): le sostituiscono le sei villette nuove di `docs/filippo.md`;
  - a Navi **municipio, mercato coperto, mensa e circolo**: restano nella lista di Filippo;
  - a Navi **case basse e blocco operai**: ci sono già (`NAVI_BUILDINGS` in `client/src/world/navi/layout.ts`), chiusi.
- **A fred resta, per Navi:** il monumento all'operaio, la fabbrica, la roba, le cose per strada e le persone.
- **File toccati:** `docs/persone-nuove.md`, `docs/mappa/davide.md` e `docs/design.md` (i rimandi).
- **Lavoro di altri:** le voci tolte le aveva scritte Davide. Nessun ramo di fred aperto su GitHub con questi modelli.
- **Da sapere:** la variante «con la cucina grande» non ha una gemella precisa fra le sei villette nuove.
- **Provato:** `npm run controllo`, typecheck e build. Nessun codice cambiato.
