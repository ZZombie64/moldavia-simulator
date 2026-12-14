# Auto della banda, passo 2: scassata o riverniciata, cofano, materasso

- **Chi:** XVII, con Claude
- **Ramo:** `auto-scocca` (parte da `auto-guida`)
- **Cosa cambia per chi gioca:** la berlina si trova scassata: ruggine su passaruota, sottoporta e bordi di cofano e
  baule, ammaccature, la portiera dietro rossa, un faro crepato e il nastro sul fanale. Verniciandola in officina torna
  pulita e tutta di un colore (portiera compresa). Il cofano si apre e sotto c'è il vano col motore. Il materasso sul
  tetto si toglie e si rimette in officina (scheda COLORE); senza materasso sul tetto si sale più in basso.
- **File toccati:**
  - `catalog/veicoli/berlina.ts`: cofano col tag `cofano` e il perno sulla cerniera, vano motore (fondo, radiatore,
    batteria) e anchor `motore`; misure comuni in `BODY`; nuovi `engine`, `rusty`, `mattress`. Ruggine, portiera
    e materasso non sono più nella carrozzeria; il faro storto è diventato un vetro crepato (nella ruggine), perché
    riverniciata ha i fari dritti.
  - `catalog/veicoli/veicoli.ts`: modelli `berlina-scassata`, `materasso`, `motore` (serie, rifatto, grosso).
  - `vehicles/car.ts`: ruggine visibile solo con la vernice 0, materasso (con il collisore del tetto), cofano che si
    apre (`hoodOpen`), motore cambiabile (`setEngine`).
  - `shared/src/garage.ts`: la vernice 0 si chiama «Scassata»; «Beige di fabbrica» pulito in fondo alla lista; azione
    `mattress`; `isWrecked`, `hasMattress`. `GangState.carMattress` (facoltativo: senza, il materasso c'è).
  - `server/src/garage.ts`: la 0 non si sceglie (non si torna scassata); il materasso si toglie di giorno con la
    macchina nel garage. `client/src/garage/`: officina con il materasso e la nota sulla macchina scassata.
- **Lavoro di altri:** `berlina.ts`, `car.ts`, i due `garage.ts` e l'officina sono di Phil: le auto del quartiere
  (`parcheggiata`, `in-strada`) restano uguali, cambia solo la variante `banda`.
- **Provato:** typecheck, build; in mock nel garage: scassata (fianco e coda), riverniciata rossa e blu senza
  materasso, cofano aperto col motore nel vano, i tre motori.
- **Non provato:** due schede insieme; una banda già salvata con un colore (resta di quel colore: le posizioni non
  sono cambiate, solo la 0 ora è la scassata).
- **Decisioni prese da me, da confermare con Phil:** il materasso non sparisce verniciando, si toglie a parte (lo ha
  chiesto XVII); alla versione scassata non si torna.
