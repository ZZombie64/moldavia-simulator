# Le armi comprate restano, si sceglie all'armadio; piombini a 4 colpi

- **Chi:** Phil, con Claude
- **Ramo:** `armi-armadio`
- **Cosa cambia per chi gioca:**
  - la pistola a piombini (lo scacciacani) ha 4 colpi (prima 10) e fa un po' più rumore (+6 di allarme a colpo,
    prima 0,9);
  - si parte sempre con quella. Le armi comprate da Prigozhin (rivoltella, doppietta) restano tue, e non prendono più
    il posto delle altre: all'armadio, scheda ARMI, si sceglie quale portare. I piombini non si vendono più, perché
    ce l'hanno tutti.
- **Come:** `Gear.armi` tiene le armi comprate; `weaponsOf` dice quali hai, contando anche quelle comprate prima
  (`fucile`, `arma`); `weaponOf` porta quella scelta, sennò i piombini. Il server accetta la scelta (`arm`) solo fra
  quelle che hai.
- **File toccati:** `shared/src/gear.ts`, `shared/src/armsDealer.ts`, `server/src/room.ts`,
  `client/src/items/wardrobe.ts`, `client/src/market/arms.ts`, `docs/design.md`.
- **Lavoro di altri:** il venditore, le armi e la regola «un'arma sola che si sostituisce» erano di Davide (stamattina).
  Phil l'ha cambiata: tengo la sua struttura, ho tolto solo la sostituzione e i piombini dal banco.
- **Provato:** typecheck e build. Uno script sulle regole: si parte coi piombini; comprando rivoltella e doppietta si
  hanno tutte e tre e si continua a portare i piombini, finché non si sceglie; un vecchio salvataggio con la
  doppietta la tiene.
- **Non provato:** nel gioco (scheda ARMI dell'armadio e banco di Prigozhin a schermo).
