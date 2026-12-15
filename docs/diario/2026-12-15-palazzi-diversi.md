# Palazzi da rubare più diversi: il piano per fred

- **Chi:** Phil, con Claude
- **Ramo:** `palazzi-diversi`
- **Cosa cambia per chi gioca:** niente, per ora. È un piano scritto nella lista di fred (`docs/persone-nuove.md`,
  «Prossimo: la città»):
  1. dove mettere in città i cinque modelli nuovi di fred: piazzola, mucchio, edicola, colonna dei manifesti e semaforo;
  2. come rendere diversi i sei palazzi da rubare, con un carattere per palazzo: funzionari, pensionati, dormitorio
     operaio, nuovi ricchi, famiglie, mezzo vuoto.
- **Cosa ho guardato:** il sorteggio dei palazzi della notte è giusto (160 notti simulate, tutti escono più o meno
  uguale). Il problema è che i palazzi sono uguali:
  - `planOf` dà a ogni palazzo di cinque piani tutte e dieci le piante;
  - `rollApartment` tira bottino e abitanti con gli stessi pesi dappertutto;
  - la scala è la stessa ovunque.
- **File toccati:** `docs/persone-nuove.md`, `docs/design.md` (una voce [proposta]), `docs/mappa/modelli.md`
  (rimando).
- **Lavoro di altri:** nella lista di fred ho cambiato solo la riga «non ora» sui modelli della città, perché i
  primi sei lavori sono fatti. Abitanti armati e bambini sono lavoro di Davide: il piano dice di chiedere a lui.
- **Non provato:** niente codice cambiato.
