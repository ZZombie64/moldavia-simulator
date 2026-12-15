# 16 dicembre 2026 · bambini-in-braccio · Davide (con Claude)

## Cosa ho fatto

- **Cosa cambia per chi gioca:** i bambini per strada li prende in braccio chiunque, con R, anche di giorno. Solo il Forte li
  lancia col clic; gli altri li posano con R (il clic non fa niente). Un bambino lanciato o posato resta a terra 20 secondi e poi
  torna a camminare. Non muore mai, nemmeno dal balcone, e non si può colpire, nemmeno a terra.
- **La regola [deciso]** «I bambini no» (`design.md`, «Per strada») resta per gli spari. Phil ha dato l'ok, riferito da Davide in chat,
  a prenderli in braccio e a lanciarli. L'ho scritto in «Morti, sollevati e lanciati»; il fatto che i bambini non muoiano è [proposta].
- **Come:**
  - c'è un tipo di corpo nuovo, `bimbo` (`BodyKind` in `shared`), così il server distingue i bambini senza simulare i passanti;
  - il server (`room.ts`): `lift` accetta `bimbo:` da chiunque e in tutte e due le fasi; `hurl` azzera la spinta di chi non è il
    Forte; `landed` toglie la caduta mortale; di giorno il `tick` rialza i corpi scaduti (`bUntil`);
  - il client: `life.kids()` e `fell(i, kid)` (`npc/life.ts`); `street.kids()`, e i bambini restano fuori dai bersagli
    (`npc/streetBodies.ts`); in `items/lift.ts` chi non è il Forte di notte vede solo i bambini, e `thrower()` decide il lancio;
  - in `game/night.ts` il fuoco su chi sollevare vale per tutti; il ruolo di adesso si legge dal vivo (`isStrong`), perché di
    giorno si sceglie dopo che la partita è partita;
  - il ragdoll del bambino è piccolo (`KID_SCALE` 0,62 in `characters/ragdoll.ts`, come il modello). Prima nessun bambino
    andava a terra: con le misure da adulto sarebbe venuto coi pezzi staccati.

## Parti di altri toccate

- `characters/ragdoll.ts`: la tabella `PERSON` adesso nasce da `personSpecs(k)`, con gli stessi numeri a k = 1.
- `items/lift.ts`, `npc/life.ts`, `npc/streetBodies.ts`, `game/night.ts`, `server/src/room.ts`: solo aggiunte e condizioni
  allargate per `bimbo`. Per gli altri corpi resta tutto come prima.

## Provato

- Di giorno, con lo Scassinatore: R prende il bambino; il clic non lo lancia; R lo posa. È a terra in proporzione e dopo circa
  25 s torna a camminare.
- Di giorno, col Forte e un secondo giocatore: R prende il bambino e il clic lo lancia (20 m); l'altra scheda riceve il lancio a
  16,9 m/s.
- Un `hurl` mandato a mano da chi non è il Forte arriva agli altri con spinta 0.
- `typecheck`, `build`.
- Non provato: di notte (passa dalla stessa strada del Forte di sempre), il balcone, il controller.

## Seconda parte: i bambini delle culle, urla, volo doppio, una notte a terra

- **Cosa cambia per chi gioca:**
  - di notte, nelle case, i tre bambini di ogni culla si prendono uno per uno con R; la culla resta senza quello preso;
  - si lanciano come gli altri (solo il Forte), anche dal balcone, e non muoiono mai;
  - tutti i bambini lanciati urlano e volano più forte: 36,2 m/s (deciso poi da Davide; prima era il doppio, 32) invece di 16;
  - non si rialzano più dopo 20 s: restano dove finiscono e tornano dopo una notte (quelli delle culle la notte dopo, quelli
    per strada il giorno dopo).
- **Come:**
  - `items/cribs.ts` (nuovo) disegna le culle a parte, come gli acquari, e tiene i ragdoll dei bambini;
  - la culla in `assets/catalog/casa/arredi.ts` toglie con `k.n` le figurine che mancano (un bit per una);
  - `world/apartments/apartment.ts` mette la culla fra i mobili disegnati a parte (`cribs`);
  - `characters/ragdoll.ts`: il ragdoll del bambino della culla (all'inizio un bambino che cammina rimpicciolito, poi
    cambiato: vedi la quarta parte);
  - nuovo corpo `neonato` (chiave `neonato:<casa>.<n>`) in `shared`;
  - nel server: niente `bUntil` per i bambini (restano giù fino a `freshWorld`), tetto del lancio 48 invece di 24, mai morti;
    tolto il giro del `tick` di giorno, che non serve più;
  - `sfx.wail`, l'urlo.
- Le figurine nella culla il modello le chiama «bambole che ti fissano»: Davide le vuole bambini, e così le tratta il gioco. Il
  modello non l'ho cambiato.

### Provato (seconda parte)

- Di notte, con due schede (Autista e Forte):
  - 6 culle aperte, 18 bambini da prendere;
  - l'Autista ne prende uno: la culla ne ha uno in meno anche nell'altra scheda, il clic non lo lancia e R lo posa (spinta 0);
  - il Forte ne prende uno da un'altra culla e lo lancia: l'altra scheda riceve il lancio a 32,4 m/s, il bambino si ferma vivo;
  - nessun errore in console.
- `typecheck`, `build`, `npm run piante`.
- Non provato: il lancio vero dal balcone, la notte dopo (che tornino nella culla), l'urlo sentito con le orecchie (il codice
  lo chiama come lo sforzo del lancio), il controller.

## Terza parte: lancio dei bambini a 36,2 m/s

- Davide ha chiesto 36,2 m/s invece del doppio (32): `KID_THROW` in `items/lift.ts` è ora la velocità stessa. Resta la spinta in
  alto di 2,5 di tutti i lanci, quindi in tutto fa 36,3. Il tetto del server per i bambini (48) basta.
- Provato: di notte, con due schede, il Forte lancia un bambino della culla e l'altra scheda riceve 36,2 m/s in piano e 2,6 in
  alto. `typecheck`, `build`.

## Quarta parte: il bambino della culla resta com'era nella culla

- Davide non vuole che il bambino preso dalla culla diventi un bambino che cammina rimpicciolito: deve restare uguale.
- In `assets/catalog/casa/arredi.ts` la figurina della culla ora la disegna `babyDoll`, con gli stessi numeri di prima. La
  usano la culla e il modello nuovo `neonato`: lo stesso bambino coi piedi in zero, diviso in corpo e testa per il ragdoll
  (`BABY_PIVOTS`). `k.n` sceglie quale dei tre, cioè il colore del vestitino.
- `characters/ragdoll.ts`: `BabyLook` e la tabella `BABY` (corpo e testa, unite da un giunto). Tolto `PersonLook.scale`, che
  non serve più. `items/cribs.ts` usa `{ baby: i }`.
- `docs/assets.md`: `neonato` accanto alla culla.
- Provato:
  - nella galleria `/assets.html` il `neonato` è uguale ai tre nella culla;
  - nel gioco, di notte con due schede, il Forte prende il secondo bambino di una culla e il ragdoll ha i due pezzi del
    `neonato`; lo lancia a 36,2 m/s, l'altra scheda lo vede, e la console non dà errori;
  - `typecheck`, `build`, `npm run piante`.
- Non provato: com'è il ragdoll a occhio dentro casa (al buio non si vedeva bene).

## Merge con `main`: la nebbiolina rossa di Phil

- Phil ha unito `bambini-fumo`: un bambino colpito o investito sparisce in una nebbiolina rossa. Aveva una sua `life.kids()`
  (tutti i bambini, anche quelli seduti, numerati nella lista dei bambini). Ho tenuto la sua e ho chiamato la mia
  `walkingKids()`: i bambini che camminano, col numero del passante, che servono per prenderli in braccio
  (`street.kids()`).
- `design.md`: la mia riga diceva «sparargli resta vietato», ora rimanda alla regola di Phil (colpito, sparisce).
- Un bambino lanciato e a terra non era fra i bersagli. Davide ha deciso che, se gli spari, sparisce: vedi la parte dopo.

## Quinta parte: un bambino a terra, colpito, sparisce

- Davide: se spari a un bambino già lanciato e a terra, sparisce nella nebbiolina rossa di Phil, come quelli in piedi.
- **Come:**
  - nuovo colpo `{ who: 'lyingKid', key }` (`ShotHit` in `shared`); il server lo accetta solo se il corpo (`bimbo:` o
    `neonato:`) è a terra, non è già sparito e nessuno lo tiene in braccio;
  - il server segna il corpo `gone` (campo nuovo di `BodyState`) e lo rimanda a tutti; chi arriva dopo lo trova già sparito;
  - ogni client, in `lift.onBody`, toglie il ragdoll e fa la nebbiolina (`street.mist`). Il bambino della culla
    (`cribs.vanish`) resta fuori dalla culla fino alla notte dopo; quello per strada (`street.vanishBody`) fino al cambio
    di giorno o notte (`clear`);
  - un corpo sparito non si può più prendere in braccio (`lift` nel server);
  - bersagli: `street.targets` e `cribs.targets`.
- Corretto anche:
  - **i bambini delle culle già lanciati si possono riprendere in braccio:** prima `cribs.liftable` dava solo quelli nella culla;
  - **i bambini colpiti non sanguinano più:** il sangue dello sparo usciva da qualunque bersaglio, anche dai bambini di Phil.
    La sua regola dice «niente sangue», così ora vale per `kid` e `lyingKid` (in `onShot`, `game/night.ts`).
- **Provato:** di notte con due schede (Forte e Armato).
  - Il Forte lancia un bambino della culla, che resta di nuovo da prendere ed è fra i bersagli.
  - Lo sparo dell'Armato (mandato a mano, col colpo `lyingKid`): il server lo segna `gone`, in tutte e due le schede il
    corpo sparisce, la culla resta senza di lui e non si può più prendere.
  - Ricaricando la scheda dell'Armato è ancora sparito; nessun errore in console.
  - `typecheck`, `build`.
- **Non provato:**
  - lo sparo vero col mouse e la nebbiolina guardata a occhio;
  - un bambino per strada a terra colpito: i bambini girano di giorno e si spara solo di notte, quindi oggi non capita.

## Sesta parte: un bambino per culla, il pianto, il sangue nuovo

Davide: un bambino solo per culla, gli altri usati come modelli diversi; i bambini piangono se si fa troppo rumore vicino
e piangendo fanno rumore; il sangue rifatto meglio, e di più per spari e investimenti.

- **Un bambino per culla** (`items/cribs.ts`, `culla` e `neonato` in `assets/catalog/casa/arredi.ts`):
  - i tre vestitini di prima, per tre capigliature (castani come prima, biondi, un ciuffo solo), fanno nove aspetti
    (`BABY_LOOKS`);
  - ogni culla ne ha uno, scelto da `hashSeed` sulla casa: uguale per tutti;
  - `k.n` della culla ora è l'aspetto (-1 vuota), non più la maschera dei bambini mancanti;
  - le chiavi diventano `neonato:<casa>.<numero della culla>` (il server le accettava già).
- **Il pianto:**
  - `cribs.hear` fa sentire il mio rumore (ogni mezzo secondo, come per chi dorme) ai bambini entro 7 m sullo stesso piano;
    il fastidio si accumula e cala da solo, e oltre una soglia il bambino piange (messaggio `cry`);
  - il server (`room.cry`) lo fa piangere per tutti per 12 s;
  - in `tick` il bambino che piange alza l'allarme come un giocatore rumoroso e sveglia la casa (`disturb` a nome di
    chi l'ha fatto piangere);
  - il suono è `sfx.babyCry`; c'è un messaggio a schermo per chi è vicino.
- **Il sangue** (`combat/gunfx.ts` e asset `sangue` in `oggetti/armi.ts`, di Phil):
  - **lo sparo:** il doppio delle gocce, più uno spruzzo fine. Le gocce si stirano nel verso in cui volano e dove toccano
    terra lasciano una macchiolina. Gli schizzi su muri e pavimento sono di più e arrivano più lontano (4,5 m invece di 3,2);
  - **l'asset:** la goccia ha un punto lucido, gli schizzi le code, la pozza un riflesso bagnato;
  - **chi viene investito** (`gunfx.runOver`, dal messaggio `walker` in `game/night.ts`): gocce e una scia di schizzi per
    terra. Vale per i passanti; non per i randagi (ramo `cani-investiti`) né per i bambini;
  - **i limiti:** `MAX_STAINS` passa da 40 a 140.
- **Provato:**
  - di notte con due schede (Forte e Armato):
    - sei culle con aspetti diversi;
    - il rumore vicino a una culla la fa piangere in tutte e due le schede, e smette dopo 12 s;
    - con un bambino che piange l'allarme sale da 11 a 13 in 6 s;
  - il sangue chiamato a mano su un passante investito per strada: 94 pezzetti, 20 macchie, nessun errore;
  - nella galleria: le nove culle e lo schizzo con le code;
  - `typecheck`, `build`, `piante`.
- **Non provato:**
  - il pianto sentito con le orecchie, e il rumore vero (corsa, porte) invece di quello mandato a mano;
  - investire davvero un passante guidando;
  - il sangue guardato in una stanza illuminata.

## Settima parte: il bambino nero, raro

Davide: per essere inclusivi, nelle culle anche un bambino nero coi capelli neri molto corti, e molto raro.

- **Il modello** (`babyDoll` in `assets/catalog/casa/arredi.ts`):
  - tre aspetti in più (`BABY_RARE`, numeri da 9 a 11, uno per vestitino), con la pelle scura e i capelli neri a calotta;
  - il bianco degli occhi, se no i puntini neri sulla pelle scura non si vedono;
  - per il resto è fatto come gli altri, stessa plastilina;
  - `BABY_COMMON` sono i nove di prima.
- **Quanto raro** (`items/cribs.ts`):
  - le culle in città sono solo 6 e sempre le stesse: con l'aspetto fisso, il bambino raro ci sarebbe stato sempre o mai;
  - per questo ora ogni bambino si ritira a ogni sessione, col seme della notte (`cribs.reset(net.world.lootSeed)` in
    `game/night.ts`), uguale per tutti;
  - una culla su 50 ha quello raro (`RARE_ONE_IN`): con 6 culle, più o meno una notte su 8.
- **Provato:**
  - nella galleria, da vicino e nelle culle;
  - di notte con due schede: gli stessi bambini in tutte e due;
  - 2000 semi provati: 247 notti col bambino raro;
  - `typecheck`, `build`.
- **Unito `main`** (dentro c'erano i randagi investiti, PR 52, uniti da Phil): niente conflitti. Il sangue di chi viene
  investito (`case 'walker'` in `game/night.ts`) ora guarda `stray`: vale anche per i randagi, e un randagio investito
  non fa più uscire il sangue da un passante con lo stesso numero. Non provato guidando.
