# Le villette sistemate (lavoro 20, da Phil)

- **Chi:** Davide, con Claude
- **Ramo:** `villette-sistemate`
- **Cosa cambia per chi gioca:**
  - **Arredo:** l'arredo della casetta è rifatto con le misure vere dei muri, delle porte e delle finestre del
    modello di fred.
    - Prima la credenza entrava nel divano, l'armadio copriva la finestra della camera e i letti avevano il cuscino
      dalla parte sbagliata.
    - Ora il soggiorno ha il divano davanti al televisore, la credenza e la poltrona. La cucina ha il tavolo con due
      sedie e la dispensa. Nella stanza della stufa c'è il letto della nonna col comodino accanto al cuscino. In
      camera ci sono il letto dei genitori sotto la finestra, la culla accanto e l'armadio contro il muro del
      corridoio.
  - **Il cane in cortile** è quello degli appartamenti, cioè la trappola `cane`. Si stende, muore, diventa ragdoll,
    il Forte lo prende, Fred lo calma, il salame lo zittisce, e lo stato lo tiene il server. Corre e morde solo nel
    cerchio della catena (2,6 m davanti alla cuccia) e non entra nei muri. Ogni villetta ne ha sempre uno solo.
  - **Più roba:**
    - in casa, da 3 a 6 cose in più e 2–4 nei cassetti;
    - i soldi in uno o due dei quattro nascondigli: la stufa, il materasso della nonna, la scatola dei bottoni sul
      tavolo della cucina, il buco dietro l'icona;
    - in cantina una o due damigiane di vino (70 lei, a mani piene), il salame di casa (50) e le conserve.
- **File toccati:**
  - `shared/src/items.ts`: `villaLoot`, `VILLA_STASHES`, gli oggetti `damigiana` e `salameCasa`, il cane sempre
    nelle trappole della villetta.
  - `client/src/world/apartments/villa.ts` e `apartment.ts` (`chain`), `items/traps.ts`, `items/drawers.ts`,
    `items/loot.ts` (`stash`).
  - `game/villas.ts` e `game/night.ts`: tolto il vecchio cane alla catena.
  - `assets/catalog/casa/nascondigli.ts` (nuovo, in codice) e `oggetti/bottino.ts`.
- **Lavoro di altri:**
  - `items/traps.ts`, `drawers.ts` e `loot.ts`: solo aggiunte per la catena e i nascondigli. Negli appartamenti non
    cambia niente.
  - `bottino.ts`: la mappa dei modelli presi da altri ora dice anche la variante; il regalo resta com'era.
  - Il modello `cane-cortile` di fred resta nel catalogo, ma non si usa più.
- **Provato:**
  - typecheck, build e `npm run piante`;
  - in gioco, con una scheda:
    - l'arredo stanza per stanza, guardato di giorno;
    - il cane che mi azzanna e sveglia la nonna, che si ferma al muro quando sono in casa, e che muore coi piombini
      dell'Armato;
    - il bottino della villetta (17 oggetti: vino, salame e conserve in cantina);
    - l'icona aperta col buco;
    - le banconote nella scatola dei bottoni, che si prendono.
- **Non provato:**
  - due schede;
  - il Forte che prende in braccio il cane di cortile;
  - Fred e il salame col cane di cortile;
  - investirlo con la macchina;
  - frugare passando dalla cantina: ho aperto la casa con un messaggio di prova.
