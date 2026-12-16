# 2026-12-16 · filobus-blender · XVII (con Claude)

## Cosa ho fatto

- Il filobus del viale rifatto in Blender (`blender/citta/filobus.py`, esportato in `blender/filobus/`), chiesto da XVII.
  - Carrozzeria crema con la fascia blu sotto e la riga blu sotto i finestrini, passaruota col bordo di gomma.
  - Tre porte a libro sul lato destro (+z), coi vetri e il gradino; finestrini coi montanti e i vasistas.
  - Muso: parabrezza in due coi tergicristalli, cartello della linea acceso, quattro fari tondi, frecce, mascherina,
    paraurti, specchietti sui bracci.
  - Coda: lunotto, fanali, scaletta per il tetto. Sul tetto la cassa delle apparecchiature, le basi delle aste con le
    molle e i ganci per legarle.
  - Dentro, che si vede dai vetri: pavimento, sedili rossi, maniglioni gialli, il posto dell'autista col volante.
- Stesso ingombro di prima (11 × 2,5, tetto a 3,05): traffico, collisioni e fermate non cambiano.
- `catalog/veicoli/veicoli.ts`: `filobus` carica il modello. Le aste restano nel codice perché dipendono dalla corsia
  (`n`); ora partono dalle basi sul tetto (x 1, y 3,25, z ±0,3) e hanno la rotella in cima.

## Parti di altri che ho toccato

- Solo la voce `filobus` di `veicoli.ts`.

## Provato

- In Blender, da tutti i lati.
- Nel gioco: il filobus va col muso avanti, le porte stanno dalla parte del marciapiede, le aste arrivano ai fili.
- `npm run typecheck`, `npm run build`, `npm run controllo`.

## Non provato

- Di notte (il cartello e i fari sono sempre accesi, come le altre luci `luce_`).
