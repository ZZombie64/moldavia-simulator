# Navi: notte più lunga, navi nuove, baule per la roba pesante

- **Chi:** Phil, con Claude
- **Ramo:** `navi-notte-lunga`
- **Cosa cambia per chi gioca:**
  - Il ponte pagato resta giù fino alle **5:15** (prima 4:30); la sirena suona alle 4:55.
  - Quando il ponte si alza, si alza **solo dal lato di Navi**. Dal quartiere si cammina fino al varco, dove ci sono le
    transenne; chi cade in acqua lì sotto non arriva a Navi.
  - Le **case di Navi** valgono il 20% in più, etichette comprese.
  - Il carico del furgone vale per **tutte le auto**, ma solo per la **roba pesante**: berlina 4, auto della fuga 3, furgone
    10 (14 con gli scaffali; prima 12 e 20 di qualunque cosa). Si vede impilata, e il coperchio resta socchiuso.
  - Le cinque **navi** sono rifatte da zero e pensate per rubarci. Si derubano anche **battello** (il custode al bar guarda
    verso poppa) e **pontone** (la baracca dei pescatori). Sulla crociera: ufficio con la cassaforte, cambusa con la porta
    sul lago, salone, una scala anche a prua.
  - Le scalette e le reti del molo si prendono anche dal gradino sotto il muro: chi ci arrivava a nuoto restava lì.
- **File toccati:** `shared/src/bridge.ts`, `trunk.ts` (nuovo), `items.ts`, `places.ts`, `harbour.ts`;
  `server/src/room/trunk.ts` (nuovo), `loot.ts`, `dawn.ts`, `quarter.ts`; `client/src/game/bridge.ts`, `items/hold.ts`,
  `vehicles/`, `world/navi/`; `blender/navi/cantiere.py` e `flotta.py` (nuovi), i modelli delle navi e delle passerelle.
- **Lavoro di altri:** le navi di prima erano di fred (17 dicembre), sostituite per ordine di Phil. Tenuti suoi il molo, le
  barche, la scaletta e la rete. `navi.py` ora ha solo quello che serve ancora.
- **Provato:** nel gioco, in due: si è camminato in tutti e due i sensi su ogni percorso delle navi, scale e passerelle
  comprese; tutte le scalette e le reti; porte scassinate di crociera, battello, chiatta e pontone; il ponte alzato, dalle
  transenne, dal varco, dalla riva e a nuoto da Navi, e quello pagato: giù all'una, su dopo le 5:15; la cassaforte di bordo; il carico sui tre mezzi, fino al pieno, visto dall'altro giocatore.
  Le prove automatiche (242), tipi, build, piante e garage.
- **Non provato:** una notte intera a Navi giocata da persone vere, coi tempi e i guadagni nuovi; computer lenti: le navi
  hanno più dettagli di prima (la crociera 70 mila triangoli, prima 24 mila).
