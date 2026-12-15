# Palazzi più dettagliati, mobili nuovi, mensole della cucina da frugare (tutto in Blender)

- **Chi:** XVII, con Claude
- **Ramo:** `palazzi-mobili-blender`
- **Cosa cambia per chi gioca:**
  - **Palazzi:** ogni finestra ha davanzale, architrave e telaio a croce. Al pianterreno ci sono grate o vetri
    col cartone; ai piani alti tende colorate e vasi di gerani. Agli spigoli dei lati lunghi corrono le grondaie, e
    sopra il pianterreno il tubo giallo del gas, che a un capo scende al contatore. Balcone, portone e antenna sono
    rifatti:
    - il balcone ha i pannelli ondulati, la ruggine e due verande (bianca e di legno); c'è quello pieno di roba (sci,
      damigiana, cassette, bici, parabola) e quello coi panni stesi fuori;
    - il portone ha le ante coi vetri, gradini, citofono, avvisi e la lampada con la gabbietta.
  - **Mobili nuovi:**
    - panca della cucina col cassone;
    - scaffale delle conserve;
    - tavolino del telefono col sedile;
    - cesto dei panni;
    - etagère coi ninnoli;
    - armadietto del bagno con lo specchio.
  - **Mensole della cucina da frugare:** il pensile sopra il lavello e la mensola delle spezie si frugano come i
    cassetti (tenendo E). Il pensile si apre con le ante spalancate. Sulla mensola i vasetti finiscono spostati e la
    scatola blu dei soldi della spesa resta aperta e vuota.
- **File toccati:**
  - `blender/citta/palazzo.py` e `blender/casa/mobili.py`: gli script dei modelli, coi `.glb` e `.blend` nelle
    cartelle dei loro id;
  - `catalog/citta/citta.ts`: `balcone`, `portone` e `antenna` adesso usano `k.model`; nuovi `finestra-palazzo`,
    `pluviale` e `tubo-gas`;
  - `catalog/casa/*`: `pensile` e `mensola-spezie` in Blender, coi modelli chiuso e aperto, più i sei mobili nuovi;
  - `world/city/building.ts`: cornici, grondaie e tubo del gas;
  - `shared/src/items.ts` (`DRAWER_FURNITURE`) e `items/drawers.ts`: dove sta la roba dentro i due mobili, dove si
    guarda per frugare, e il nome nel suggerimento;
  - `furnish.ts`: i mobili nuovi nelle liste, più due regole:
    - le cose appese non vanno sul vano di una porta;
    - i mobili a terra stanno a più di 55 cm dalla roba da rubare, così ci si arriva.
  - Inoltre `docs/assets.md` e `docs/design.md`, dove la proposta dei mobili da frugare ora comprende le mensole.
- **Lavoro di altri:**
  - `building.ts` e `furnish.ts` sono di Filippo (e un po' di Davide): ho aggiunto, e in `free()` di `furnish.ts` ho cambiato una riga: le cose appese passavano sempre, adesso non sul vano di una porta.
  - I dettagli nuovi della facciata non prendono numeri dal generatore della città: un hash per posto (`spotHash`),
    così la città resta com'era.
  - Il balcone `a-caso` prende dal generatore gli stessi numeri di prima, nello stesso ordine.
  - Cambiare le liste di `furnish.ts` cambia dove finiscono i mobili sorteggiati nelle case. È lo stesso per tutti i
    giocatori, e `npm run piante` passa.
- **Provato:**
  - `npm run typecheck` e `npm run build` passano, e anche `npm run piante` («tutto a posto»; prima delle due regole
    nuove dava 6 problemi).
  - In galleria tutti i modelli si caricano, con le misure giuste.
  - Nel gioco ho fatto foto da vicino:
    - le facciate (cornici, tende, vasi, grate, grondaia, tubo del gas);
    - il portone nuovo;
    - un pensile chiuso e poi aperto, in una casa vera.
  - Ho fatto partire una notte in mock con due schede (Ana e Bo): 63 mensole della cucina si possono frugare e 39
    pezzi di bottino ci finiscono dentro.
  - In Blender i posti della roba cadono negli spazi liberi dei due mobili aperti.
- **Non provato:** frugare davvero un pensile camminando fino lì con E, né vedere la roba comparire e prenderla. La
  logica del server è la stessa dei cassetti, ma va provata a mano. Non ho misurato quanto pesano sui fotogrammi le
  circa 4500 cornici (48 triangoli l'una) su un computer lento.
