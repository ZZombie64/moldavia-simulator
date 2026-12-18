# La torre rotonda nello sfondo

- **Chi:** Davide, con Claude
- **Ramo:** `orizzonte-torre-rotonda`
- **Cosa cambia per chi gioca:** nell'orizzonte, sulla collina verso −z (nella seconda delle tre vedute, lontano dalla
  torre della TV), c'è una torre rotonda di Chișinău: il fusto coi balconi a onde e il «piattino» in cima con
  l'antenna. Una sola, piatta come il resto dello sfondo. Di notte ha le finestre accese e la luce rossa in cima.
- **Come:** `client/src/render/horizonTower.ts` (nuovo) disegna la figura in codice su due tele (giorno e notte), nei
  colori della veduta, a pixel grossi. La mette su un pezzo d'anello 3 m dietro quello dipinto, con lo stesso shader e
  la stessa luce: la collina e gli alberi dipinti ne coprono il piede. In `render/horizon.ts` (di fred) ho solo
  esportato raggio, altezza, base e shader, e aggiunto la riga che la crea. Le immagini della veduta non le ho toccate.
- **Lavoro di altri:** `horizon.ts` di fred: nessuna riga tolta, solo `export` e una chiamata.
- **Provato:** typecheck, build; nel gioco di giorno e di notte, dal prato fra i palazzi a nord: si vede sulla collina,
  coperta alla base dalla veduta. Da altri punti la coprono i palazzi del quartiere.
- **Non provato:** dentro Discord; il passaggio della sera (giorno → notte) da vicino.
