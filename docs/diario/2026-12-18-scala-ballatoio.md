# Il palazzo col ballatoio (palazzo 16)

- **Chi:** Davide, con Claude
- **Ramo:** `scala-ballatoio` (lavoro 18 della lista di Davide, l'ultimo dei tre tipi di scala)
- **Cosa cambia per chi gioca:** il palazzo 16, le notti che è aperto, non ha più la scala dentro: dal primo piano in
  su un ballatoio lungo tutta la facciata, coi panni e le piante, e una scala esterna sulla testata di destra. Le
  porte delle case stanno in una nicchia per piano aperta sul ballatoio, e si vedono dalla strada. Alla ringhiera si
  scavalca e si salta giù (dal primo piano senza danni, più su ti stendi) e la roba trascinata si cala in strada.
- **Come:** le piante delle case hanno la porta sul muro di fianco, verso la scala. Per non rifarle tutte (e non
  toccare `npm run piante`) le porte restano lì: il vano della scala diventa, piano per piano, una nicchia senza muro
  davanti e senza rampe, col retro pieno. La scala esterna di fred sale dritta un piano per volta: per prendere la
  rampa dopo si torna indietro su una passerella (un ballatoio girato lungo la testata) e un pianerottolo.
- **File:** `pianta.json` (`"scala": "ballatoio"` su a12), `world/city/stairwell.ts` (le nicchie), `building.ts`
  (`buildGallery`: ballatoi, scala esterna, passerelle; niente balconi né targhe sulla facciata),
  `world/apartments/apartment.ts` (`noBalcony` nel frame), `world/nav.ts` (la milizia sale da fuori),
  `game/galleries.ts` (nuovo: ringhiere, salto, roba calata), `game/night.ts`.
- **Lavoro di altri:** `stairwell.ts`, `building.ts`, `nav.ts` e `apartment.ts` sono di Phil: solo il caso del
  ballatoio, gli altri palazzi restano come sono. Usati i modelli `ballatoio` e `scala-esterna` di fred; la
  `facciata-ballatoio` no (va con case con la porta sulla facciata).
- **Provato:** typecheck, build, piante. Nel gioco (palazzo 16 aperto con `city.setNight`): su per la prima rampa
  fino al ballatoio del primo piano; la nicchia con la porta 3 e la scritta per scassinarla; indietro sulla
  passerella, il pianerottolo e su per la seconda rampa; il salto dal primo piano (a terra senza danni) e dal terzo
  (atterraggio a 16,9 m/s: steso); un televisore calato dal primo piano finisce in strada sotto la ringhiera; la
  strada della milizia dalla strada alla porta di una casa del terzo piano passa per la scala esterna.
- **Non provato:** la roba calata con un oggetto vero preso in una casa (provato con un televisore messo in mano dalla
  prova: lato server è lo stesso lasciare la presa di sempre), due schede, la milizia che sale davvero.
