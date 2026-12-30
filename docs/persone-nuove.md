# Persone nuove, walkman, berlina e vestiti: lavoro per XVII

Chiesto da Phil il 15 dicembre 2026. Come si consegnano i modelli: `docs/assets.md`, «Modelli fatti in Blender».
Stile: plastilina sotto filtro VHS, `clayMaterial`, niente look presi da giochi esistenti.

## Prima di tutto [deciso da Phil, 15 dicembre]

In quest'ordine, prima di ogni altra cosa:

1. **Termosifoni da rubare** (fatto, in `main`).
2. **Franciscu Conturv in Blender** (fatto, in `main`).
3. **Lo Sputnik in Blender** (fatto, in `main`).
4. **Il negozio di vestiti in Blender** (fatto, in `main`).
5. **Rifare il cappotto lungo** (fatto, in `main`).
6. **Adesso: rifare il bottino brutto** [deciso da Phil, 15 dicembre]. Guarda tutti i modelli degli oggetti da rubare e
   rifai in Blender quelli fatti male o troppo semplici.
   - **Dove sono:** `client/src/assets/catalog/oggetti/bottino.ts`, un modello per ogni oggetto di
     `shared/src/items.ts` (`bottino-<oggetto>`). Si vedono tutti insieme in galleria, `/assets.html`, bottone
     «bottino».
   - **Già in Blender:** pelliccia, samovar, walkman e termosifone (la lista `BLENDER` in `bottino.ts`). Tutti gli
     altri sono ancora fatti a blocchetti nel codice: orologio, anello, banconote, calzino, videocassetta, macchina
     fotografica, cognac, vodka, telefono a disco, telefonino a mattone, vaso di cristallo, radio, videoregistratore,
     servizio di piatti, icona, televisore, tappeto, trapano, cetriolini, collana e tubi di rame.
   - **Come:** come per il walkman (`blender/bottino-walkman/`): stessa misura del vecchio (`size` in `items.ts`),
     origine alla base, davanti +x, colori pieni che si leggano sotto il VHS; poi aggiungi l'oggetto a `BLENDER`.
     Tappeto e pelliccia hanno due varianti (`in-mano` e `in-posto`). I piccoli il gioco li ingrandisce da solo
     (`items/itemModels.ts`).
   - **Prima i peggiori:** scegli tu l'ordine guardando la galleria; segna qui sotto quali rifai.
   - **Rifatti tutti** (ramo `bottino-rifatto`, script `blender/bottino/bottino.py`): televisore, radio a cassette,
     videoregistratore, telefono a disco, icona, trapano, macchina fotografica, vaso di cristallo, servizio di piatti,
     tappeto (arrotolato e appeso), orologio, anello, banconote, calzino coi soldi, videocassetta, cognac, vodka,
     cetriolini, telefonino, collana, tubi di rame. In codice restano solo le due armi degli abitanti.

Fatti i primi sei. La città l'ha sistemata Phil: vedi «La città» qui sotto.

## La città [chiesto da Phil, 15 dicembre]

Fatto da Phil il 16 dicembre (ramo `citta-arredo-nuovo`): piazzole, mucchi d'immondizia, edicole, colonne dei
manifesti, semafori e cabine del telefono sono in città (`world/city/arredo.ts`). Resta una cosa piccola, se ti va:

- **Il giallo dei semafori che lampeggia di notte** (fatto da XVII, ramo `semafori-lampeggianti`: il giallo è un gruppo a
  parte in `city.ts`, acceso fisso di giorno, di notte 0,8 s acceso e 0,8 s spento). Oggi il semaforo è stampato fisso, col giallo sempre acceso. Per
  farlo lampeggiare piano la luce (`luce_giallo` nel modello) deve stare in una mesh sua, che si accende e si spegne
  col tempo; i semafori sono quelli messi da `buildStreetFurniture`.

## Poi: palazzo 19, case nuove, bottino sensato, pezzi della scocca [chiesto da Phil, 16 dicembre]

Dopo «la città». Un ramo e una pull request per punto, in quest'ordine. Prima di ogni punto leggi le ultime voci di
`docs/diario/` e, se tocchi piante o arredo, alla fine `npm run piante` deve dire «tutto a posto».

### 1. Palazzo 19 rifatto: scala a chiocciola con l'ascensore sovietico in mezzo (ramo `palazzo-19`)

**Fatto** (ramo `palazzo-19`, diario `2026-12-16-palazzo-19`): modelli in `blender/ascensore/ascensore.py`, il viaggio
in `shared/src/elevator.ts`, la cabina nel gioco in `client/src/world/elevator.ts`. Resta da provare con un corpo
trascinato.

**Ascensore rifatto** (Phil, 30 dicembre; diario `2026-12-30-navi-turni-ascensore`): cabina di 1,2 m per lato in misura
vera, porta del piano a libro (non più a battente), tasti e piani che si accendono, contrappeso. La cabina ha pareti e
soffitto anche per la fisica; la roba posata e quella pesante viaggiano con lei, e niente resta nel vano.

Il 19 è `a13` in `world/city/plan.ts` (mosaico, 9 piani, uno dei sei che si aprono). Oggi ha la stessa tromba delle
scale degli altri (`world/city/stairwell.ts`).

- **La scala:** una chiocciola che gira attorno al vano dell'ascensore, dal piano terra all'ultimo piano, con i
  pianerottoli davanti alle porte delle case. Ci si deve salire e scendere camminando e correndo senza incastrarsi
  (anche col bottino pesante e trascinando un corpo), e la milizia deve saperla percorrere (`world/` navigazione).
- **L'ascensore:** cabina sovietica stretta (due persone, porte a battente esterne e porta a soffietto della cabina,
  pulsantiera di bachelite, luce gialla, lamiera graffiata), nel vano in mezzo alla chiocciola, con la rete metallica
  attorno così si vede salire. Modelli in Blender (`blender/ascensore/`).
- **Funziona davvero:** si chiama dal pianerottolo, si entra, si sceglie il piano, sale e scende piano piano con chi
  c'è dentro (giocatori, oggetti trasportati). **Lo decide il server** (a che piano è, porte aperte o chiuse, chi è
  dentro): tutti devono vederlo uguale. Messaggi nuovi in `shared/src/index.ts`, e la logica in `game.ts`/`room.ts`
  del server (niente `fs`, va anche su Cloudflare).
- **Fa rumore:** porte che sbattono e motore che ronza si sentono sulle scale; la milizia e chi è sveglio li sentono
  come gli altri rumori. È più veloce delle scale ma si fa notare [proposta].
- Si prova con due schede: uno chiama l'ascensore, l'altro lo vede arrivare.

### 2. Dieci mobili nuovi (ramo `mobili-nuovi`)

In Blender, come gli altri (`docs/assets.md`, «Modelli fatti in Blender»), in `catalog/casa/`. Dieci a scelta tua fra
quelli che mancano in una casa di Chișinău del 1996, per esempio: parete attrezzata col vetro, divano letto,
poltrona, macchina da cucire a pedale, frigorifero piccolo da cucina, lavatrice a vasca, scaffale coi barattoli,
specchiera dell'ingresso, culla, scrivania del bambino, stendino, stufa a legna. Scrivi qui quali fai. Al muro come
tutti (regola «Mobili al muro» in `docs/design.md`); quelli che si frugano con le varianti `chiuso`/`aperto`.

**Fatto** (ramo `mobili-nuovi`, `blender/casa/mobili2.py`): divano letto, letto a castello, box del bambino, scaffale
degli attrezzi, e da frugare scrivania del bambino, specchiera dell'ingresso, mobile bar, congelatore a pozzo, banco
dello sgabuzzino, mobile basso della cucina. Per ora li mette il riempimento delle stanze (`furnish.ts`); nelle
piante li mette il punto 3.

### 3. Dieci piante nuove e quelle vecchie rimesse a posto (ramo `piante-nuove`)

Oggi ci sono dieci piante (`world/apartments/apartmentPlans.ts` e `apartmentPlans2.ts`). Se ne aggiungono altre dieci,
diverse da quelle (stanze, giro, dove sta il telefono), arredate anche coi mobili nuovi. Poi si ripassano le dieci
vecchie: dove ci sta meglio un mobile nuovo lo si mette. Regole delle piante in `docs/design.md` (giro di chi non dorme,
telefono ad almeno 3 m dalla porta, mobili al muro). `planOf` deve usarle tutte. Alla fine `npm run piante`.

**Fatto** (ramo `piante-nuove`, `apartmentPlans3.ts`): castello, ripostiglio, ingresso, cucinone, nonna, doppia,
lungo, sartoria, studenti, centrale. Delle vecchie solo due avevano posto per un mobile nuovo (corridoio, famiglia):
nelle altre i mobili nuovi li mette il riempimento delle stanze. `npm run piante`: 76 case, 20 piante, tutto a posto.

### 4. Cinque oggetti nuovi da rubare, meno termosifoni (ramo `bottino-nuovo`)

- **Cinque oggetti nuovi** in `shared/src/items.ts` (nome in ogni lingua, valore, peso, misura) e il modello in
  Blender (`blender/bottino-<oggetto>/`, aggiunto a `BLENDER` in `catalog/oggetti/bottino.ts`). Li scegli tu, del
  1996: per esempio una macchina da scrivere, un ferro da stiro, un mangianastri doppio, una scatola di medaglie, una
  fisarmonica. Scrivi qui quali.
- **Meno termosifoni:** oggi ogni casa ne ha sempre due (`RADIATORS` in `rollApartment`). Un po' meno [proposta]: in
  media uno e mezzo per casa (due in metà delle case, uno nell'altra metà), tirato col seme come il resto.

**Fatto** (ramo `bottino-nuovo`): macchina da scrivere (120 lei), ferro da stiro (30, si trova anche nelle case
povere), mangianastri doppio (150), scatola di medaglie (170, rara; anche nel baule), fisarmonica (210, rara, nove
caselle). Termosifoni: uno o due per casa col seme, 1,48 in media su 4000 case.

### 5. Il bottino dove ha senso, e messo bene (ramo `bottino-stanze`)

Oggi `rollApartment` dà a ogni oggetto un numero (`spot`) e il client lo mette in un posto qualsiasi della casa: così
si trovano cetriolini in bagno o il televisore in corridoio.

- **Ogni oggetto ha le sue stanze:** in `shared/src/items.ts` una lista di stanze dove può stare (cetriolini e vodka in
  cucina o in dispensa, il televisore in soggiorno o in camera, l'icona in camera o nell'angolo del soggiorno, il
  trapano nello sgabuzzino o nell'officina, l'anello nel comodino, i soldi nascosti dove si nascondono). Il client
  sceglie il posto solo fra quelli delle stanze giuste; se nella pianta non ce n'è, l'oggetto va nella stanza più
  vicina che ha senso, mai a caso.
- **Messo bene:** appoggiato sul mobile o a terra, mai dentro un mobile o sospeso, mai davanti a una porta, raggiungibile.
  `npm run piante` lo deve controllare per tutte le case, come fa coi mobili.
- Sempre deterministico (stesso seme, stessa casa per tutti), niente `Math.random`.

**Fatto** (ramo `bottino-stanze`): `ITEM_ROOMS` e `ROOM_NEAR` in `shared/src/items.ts`, ogni posto sa la sua stanza,
il client sceglie in `client/src/items/lootSpots.ts`. `npm run piante` ora segnala anche la roba affondata nel piano
o dentro un mobile e quella a terra davanti alle porte, e conta quanta finisce in una stanza di ripiego (il 4–5%,
quasi tutto trapano e cetriolini in case senza officina o con la cucina piena). Sistemati 23 posti che stavano 2–8
cm dentro il piano del mobile.

### 6. Paraurti e minigonne della berlina rifatti sulla scocca (ramo `scocca-pezzi`)

I paraurti e le minigonne dell'officina (`pezzo-scocca`, varianti `paraurti` e `minigonne`, in `blender/pezzo-scocca/`)
non seguono bene la forma della berlina (`blender/berlina/`). Vanno rifatti partendo dalla scocca vera: stessa curva
dei fianchi e del muso, attaccati senza spazi né pezzi che entrano dentro, coi passaruota giusti. Si guardano in
officina su tutti i colori della carrozzeria e con le altre parti montate (spoiler, presa d'aria), anche sulla berlina
scassata.

**Fatto** (ramo `scocca-pezzi`): `blender/berlina/pezzi_scocca.py`. Il labbro davanti gira attorno al muso con gli
angoli tondi della scocca e ha le ali sui fianchi fino al passaruota; le minigonne vanno da un passaruota all'altro,
4 cm fuori dal fianco, con la lamiera che rientra nel sottoporta. Sempre a 18 cm da terra.

## Poi: tre tipi di scala, i modelli [chiesto da Phil, 17 dicembre]

Oggi tutti i condomini aperti hanno la stessa scala, tranne il 19. Phil ha scelto tre tipi nuovi (come si giocano:
`docs/design.md`, «Tipi di scala»). Qui solo i modelli, in Blender, uno script per tipo come `blender/ascensore/`;
la scala nel gioco la monta Phil (o il suo Claude) dopo. Un ramo e una pull request per tipo, in quest'ordine.
Misure della scala di oggi in `client/src/world/city/stairwell.ts`: vano largo 2,8 m, piano alto 2,8, rampe di 8
gradini da 17,5 cm su 3 m, pianerottolo di mezzo piano; davanti +x, origine a terra.

### 7. La portinaia (ramo `scala-portinaia`)

- `guardiola-portinaia`: la guardiola a vetri accanto al portone, dentro il vano scala (larga circa 1,2 m, profonda
  1, alta 2,2): banco col registro e il telefono a disco, la lampada da tavolo, la radiolina, il bollitore, la
  piantina, i santini e il calendario sul vetro, la sedia. Varianti `luce-accesa` e `luce-spenta`; punti
  `punto_sedia` (dove si siede lei) e `punto_telefono`; `col_` per i muri e il banco, il vetro su `vetro_`.
- `portinaia`: la portinaia (in `blender/persona/`, come le altre persone, stessi tag `gamba-s/d`, `braccio-s/d`):
  anziana, robusta, fazzoletto in testa, golf lungo sopra la vestaglia, calzettoni e ciabatte, occhiali sul naso.
  Deve stare seduta in `punto_sedia`, a testa giù quando dorme e dritta quando è sveglia (un tag `testa` col perno al
  collo basta).

**Fatto** (ramo `scala-portinaia`): la guardiola in `blender/scale/guardiola.py` (porta sul fianco come pezzo `porta`;
c'è anche la stufetta elettrica, accesa con la luce), la portinaia in `blender/persona/portinaia.py` con le varianti
`seduta` (origine a terra sotto l'anca: va messa su `punto_sedia`, girata a guardare il vetro) e `in-piedi`. Catalogo
in `catalog/citta/scalaPortinaia.ts`.

### 8. La scala crollata (ramo `scala-crollata`)

- `rampa-crollata`: una rampa della scala di oggi (larga 1,4, da un pianerottolo a quello di mezzo) spaccata a metà:
  i gradini di sopra appesi coi ferri dell'armatura che spuntano, quelli di sotto in un mucchio di macerie e polvere.
  Il mucchio si deve poter scavalcare a piedi (`col_` a gradoni bassi, niente salti più alti di 30 cm).
- `barricata-rottami`: la barricata che chiude la rampa, larga quanto la rampa (1,4; fino al 21 dicembre quanto il vano, 2,8) e alta fino al soffitto:
  armadio sdraiato, rete del letto, assi inchiodate, due copertoni, una sedia, il filo spinato in cima. Varianti
  `intera` (`col_` che chiude tutto) e `sfondata` (aperta in mezzo per 1 m, i pezzi per terra, `col_` solo ai lati).
- `cartello-pericolo`: un cartello scritto a mano «ПРОХОДА НЕТ» / «Nu este trecere» appeso al corrimano.

**Fatto** (ramo `scala-crollata`, `blender/scale/crollata.py`, catalogo `catalog/citta/scalaCrollata.ts`): la rampa
sale verso +x dall'origine (attacco della rampa) e ha i gradini 5–8 appesi; il mucchio ha tre gradoni da 25 cm
(`col_macerie1…3`) che portano fino al primo gradino appeso, e la parte appesa ha un urto liscio (`col_rampa`). La
barricata ha dietro i fogli di compensato, così dai buchi non si vede la scala; nella `sfondata` restano gli urti ai
lati e sopra il buco (da 2,1 m). Il cartello ha l'origine sul corrimano (`punto_corrimano` anche nella rampa).

### 9. Il ballatoio (ramo `palazzo-ballatoio`)

- `ballatoio`: un pezzo di ballatoio lungo quanto una casa (7 m) e profondo 1,4: la soletta col bordo, la ringhiera
  di ferro verniciato verde scrostato, le mensole sotto. Varianti `vuoto`, `panni` (il filo coi panni stesi e la
  bacinella) e `piante` (vasi, una sedia, il gatto). Punti `punto_porta` dove va la porta di casa.
- `scala-esterna`: la scala esterna di un piano (cemento con la ringhiera uguale, due rampe), che sale lungo la
  testata del palazzo fino al ballatoio di sopra. `col_` come rampe lisce, perché i gradini fanno inciampare.
- `facciata-ballatoio`: la facciata del palazzo basso (3–4 piani, mattoni o intonaco giallo) dietro il ballatoio,
  con le porte e le finestrelle della cucina, da ripetere per piano e per casa; e la sua testata col tetto a padiglione.

**Fatto** (ramo `palazzo-ballatoio`, `blender/scale/ballatoio.py`, catalogo `catalog/citta/scalaBallatoio.ts`): il
ballatoio ha l'origine sul filo della facciata e `punto_porta` a z -1,8, dove la facciata ha la porta (pezzo `porta`,
imbottita). La scala esterna sale verso +z lungo il muro della testata, in due rampe dritte (7,2 m in tutto) con urti
lisci; arriva in `punto_arrivo`. La facciata ha quattro varianti: `piano` (una casa per un piano, intonaco giallo coi
mattoni dove è caduto), `testata`, `tetto` (lamiera, sporge 1,6 m sopra il ballatoio dell'ultimo piano) e
`tetto-testata` (la falda di testa, sugli ultimi 4 m). Provato montando un palazzetto di prova in Blender.

**Rifatti il 30 dicembre** (chiesto da Phil): `ballatoio` e `scala-esterna` ora sono in `blender/scale/casa_ballatoio.py`,
con facciata, pilastri, portale e tettoia nuovi. `ballatoio.py` resta per `facciata-ballatoio`.

## Da fare

- [ ] **Navi, la città dei turni: modelli [chiesto da Davide, 17 dicembre]** (il design è in `docs/design.md`,
      «Navi, la città dei turni»; le navi del porto ci sono già). In Blender come gli altri:
  - **la città:** solo il monumento all'operaio, in mezzo alla piazza. Municipio, mercato coperto, mensa e circolo li fa
    Filippo (`docs/filippo.md`); le case basse e il blocco operai ci sono già [deciso da Phil, 21 dicembre];
  - **la fabbrica del vino e del cognac:** recinto e portineria, cisterne, ciminiere, capannone, binario col vagone
    cisterna, cancello del binario, la sirena del cambio turno;
  - **la roba:** botti di cognac, casse di bottiglie, bottiglie senza etichetta, taniche di alcol, le buste della paga;
  - **per strada:** il pullmino della fabbrica, le biciclette degli operai, le tute stese ad asciugare;
  - **persone nuove** (`blender/persona/`): operai in tuta, la moglie sveglia in vestaglia, il capo turno col
    motorino, i guardiani della fabbrica col cane.

- [x] **Navi, la città sull'acqua: modelli [chiesto da Davide, 17 dicembre]** (fatto, ramo `navi-modelli`: le navi
      in `blender/navi/navi.py` (dal 30 dicembre in `flotta.py`), il molo e le barche in `molo.py`, la roba in `roba.py`, le persone in
      `blender/persona/gente_navi.py`; nel catalogo `client/src/assets/catalog/citta/navi.ts`, ids e varianti in
      `docs/assets.md`, «Navi». In più un pezzo d'acqua del fiume. Solo i modelli) (il design è in `docs/design.md`,
      «Navi, la città sull'acqua»). In Blender come gli altri, tutto arrugginito e rattoppato, roba della flotta del
      fiume lasciata lì dopo il '91:
  - **le navi**, con lo scafo, il ponte di lamiera e le cabine dentro (basse, strette, con gli oblò): **chiatta**,
    **battello passeggeri**, **rimorchiatore**, **nave da crociera fluviale**, **pontone**; **scalette** e **reti** sui
    fianchi;
  - **passerelle** fra le navi (giù e alzata) con l'**argano**; **ponte levatoio** con la garitta del guardiano;
  - sul molo: **torre del capitano del porto** col **faro**, **magazzini**, **pontile** con la **barca a remi** e la
    **barca a motore**; la **lancia a motore** della guardia del porto; la **sirena** di bordo;
  - la roba: **oblò**, **campana di bordo**, **bussola**, **timone**, **casse di sigarette e di vodka** sotto i teloni,
    **vasetti di caviale**, **storione affumicato**, **motore fuoribordo**, **ancora**, **salvagente**;
  - **persone nuove** (`blender/persona/`): barcaioli, pescatori, vecchi marinai, il capitano del porto, le guardie del
    porto, il guardiano del ponte.

- [x] **Le villette: modelli per i tre colpi [chiesto da Davide, 17 dicembre]** (fatto, ramo `villette-modelli`:
      `blender/villette/casa.py`, `cortile.py`, `festa.py`, le persone in `blender/persona/gente_villette.py`; nel
      catalogo `client/src/assets/catalog/casa/villette.ts`, ids e varianti in `docs/assets.md`, «Le villette». In
      più il maiale arrosto. Solo i modelli: nel gioco li monta Davide) (il design è in `docs/design.md`,
      «Le villette»). In Blender come gli altri:
  - **la casetta** con la soffitta, la cantina sotto, la **finestrella della cantina** a filo dell'erba e la **botola**
    che sale in cucina; **steccato** e **cancello col lucchetto**; il **capanno** degli attrezzi; il **pollaio** con le
    galline; la **cuccia col cane alla catena**;
  - dentro: **stufa di mattoni** col cassetto della cenere, **televisore acceso** (schermo col fruscio), **damigiane** e
    **scaffali di conserve** in cantina, il **lettino** dei bambini;
  - fuori: **motocoltivatore**, **moto col sidecar**;
  - la festa: **tendone** con le lampadine, **tavolate** apparecchiate, la **banda** (fisarmonica, tromba, tamburo), il
    **cuscino ricamato** dove si tengono le buste del regalo;
  - **persone nuove** (`blender/persona/`): padre in canottiera, madre col grembiule, il figlio grande, sposa e sposo,
    padrini, invitati vestiti a festa, musicisti.

- [x] **Il garage di Prigozhin, Prigozhin e le armi nuove, da rifare in Blender [chiesto da Davide, 16 dicembre]** (fatto,
      ramo `prigozhin-blender`: `blender/arsenale/arsenale.py` per arsenale, armi e l'interno del garage
      (`garage-aperto`; i muri pieni restano in `open.ts`), `blender/persona/prigozhin.py` per Prigozhin):
      oggi sono tutti fatti in codice. Stessi id, misure, varianti, etichette (tag) e punti (anchor), così il gioco
      li prende da solo; si guardano in `/assets.html`.
  - **Il garage aperto del vicino** (palazzo 12, a 60 m dal covo, sempre aperto di giorno; di notte la saracinesca è
    giù): il guscio è fatto a scatole in `client/src/world/garage/open.ts`. L'arsenale è in
    `client/src/assets/catalog/oggetti/arsenale.ts`: `scaffale-armi` (scaffale coi barattoli di zinco, fucili
    coricati, pistole, caricatori, scatole di cartucce, elmetti), `rastrelliera-fucili` (sei fucili in piedi),
    `fucile-militare`, `cassa-munizioni` (varianti `chiusa` e `aperta`), `bandiera-russa` (sul muro dietro di
    lui). Roba dell'esercito sparita dai magazzini dopo il '91, consumata.
  - **Yevgeny Prigozhin, il venditore d'armi** (`venditore-armi`, stesso file): anziano, pelato, robusto, con la felpa
    marrone col cappuccio e i lacci. Sta in piedi davanti alle casse di munizioni e guarda chi entra. Va fatto con la
    cura del pupazzo e dei pedoni (`blender/persona/`), davanti -z come le persone.
  - **Le armi nuove dell'Armato**, in mano (canna verso -z, origine all'impugnatura, come oggi):
    - `pistola`, che ora è una **rivoltella** a cinque colpi (`client/src/assets/catalog/oggetti/armi.ts`): tag
      `tamburo` (gira attorno al suo punto, sull'asse della canna), `cane`, `grilletto`, ognuno col suo punto
      dello stesso nome; punti `bocca` e `finestra`;
    - `pistola-piombini` (`arsenale.ts`): pistola ad aria da poco, plastica nera, canna lunga e sottile, la
      bomboletta di CO2 nel calcio col tappo d'ottone; punti `bocca` e `finestra`.
  - Si provano in gioco: le armi in mano (Q) di giorno e di notte, Prigozhin col suo listino (E), il garage di giorno e
    di notte.

- [x] **Rifare i pedoni** (fatto, ramo `pedoni-blender`: `blender/persona/`): le persone per strada (passanti, chi aspetta alla fermata, chi siede sulle panchine) e chi
      sta in casa sveglio. Oggi è tutto `persona` (`catalog/persone/persone.ts`: nonna, nonno, uomo, donna, bimbo),
      fatto in codice. Vanno rifatti con la cura del pupazzo della banda.
- [x] **Farne un paio in più** (fatto: `operaio`, `studente`, `fazzoletto`; in giro con gli altri, da `npc/life.ts`), per esempio un operaio in tuta, uno studente, una donna col fazzoletto in testa e la
      borsa della spesa. Phil sceglie quali.
- [x] **Anche mentre dormono** (fatto: la testa di chi dorme è quella delle persone, in Blender) (`dormiente`: nonna con la cuffia, nonno col berretto, ubriaco; a letto e sul divano):
      stessi personaggi di quelli svegli, così chi entra in una casa riconosce chi ha visto.
- [x] **Controllare che i modelli siano fatti bene** (fatto: `npm run piante` a posto): niente parti che passano attraverso altre (`npm run piante` per
      chi dorme nei letti), piedi a terra, origine ai piedi, davanti verso -z come oggi.
- [x] **Rifare il walkman** (fatto, ramo `walkman-nuovo`, `blender/bottino-walkman/`) (`catalog/oggetti/bottino.ts`, `case 'walkman'`) molto meglio: cassetta che si vede dalla
      finestrella, tasti, cuffie col filo.
- [x] **Nervature del cofano nel `.blend`** (fatto, ramo `auto-freno-mano`: posizione a zero, `.glb` riesportato): in `berlina.blend` l'oggetto `colore_carrozzeria.002` (figlio di
      `piatto_cofano`, dentro `pezzo_cofano`) ha la posizione (0,84; 0; 0,87), la stessa del cofano: nel gioco si
      sommavano e le due nervature volavano un metro sopra e davanti alla macchina. Il 2026-12-15 Claude l'ha tolta
      solo nel `.glb` (il `.blend` è di un Blender più nuovo del 5.2 di Phil e non l'ha risalvato): nel `.blend` va
      messa a zero la posizione di quell'oggetto (Alt+G), sennò al prossimo export tornano su.
- [x] **Molle dietro della berlina al posto giusto** (fatto, `auto-freno-mano`: sopra il mozzo, più strette, fra gomma e passaruota): oggi le molle-ammortizzatori posteriori stanno dietro la ruota
      invece che sopra il mozzo. Le mette lì `vehicles/car.ts` (`o.spring.position.set(w.x - 0.36, …)`, nel giro
      delle ruote di `update`), perché sopra il mozzo dietro c'era il divano posteriore. Va controllato nel modello
      (`blender/berlina/`) se c'è spazio nel vano ruota per metterle sopra il mozzo; se serve, si sposta il divano
      o si fa più stretta la molla, poi si cambia quella riga.

- [x] **Freno a mano vero nell'abitacolo** (fatto, `auto-freno-mano`: tag `freno-mano`, `hand` in `CarState`): una leva fra i due sedili davanti, nel modello della berlina
      (`blender/berlina/`), con l'origine sulla cerniera e un tag suo (per esempio `freno-mano`, da aggiungere a
      `SEDAN_PARTS` in `catalog/veicoli/berlina.ts`). Nel codice (`vehicles/car.ts`) si alza mentre chi guida tiene
      SPAZIO, come i pedali; chi siede accanto lo vede alzato perché `CarState` porta anche il freno a mano (oggi
      dice solo se si frena). Il freno a mano blocca già le ruote dietro e fa scivolare il dietro: va riprovato che in
      derapata si senta bene e che da fermi tenga la macchina in salita.

- [x] **Più vestiti nell'armadio del garage ("più drip")** (fatto, ramo `vestiti-drip`: magliette, giacche, accessori; `extra` resta com'era, due posti nuovi `neck` e `hands`; prezzi [deciso da Phil]). Oggi si cambiano berretto, giacca (solo il colore),
      pantaloni, scarpe e un accessorio (`OUTFIT` in `shared/src/gear.ts`, prezzi compresi; il pupazzo li indossa in
      `blender/pupazzo/` e `assets/pupazzo.ts`, l'armadio è `items/wardrobe.ts`). Da fare:
  - **la maglietta** che si sceglie a parte, sotto la giacca: diversi colori e qualche stampa;
  - **giacche diverse di forma**, non solo di colore: tuta sportiva, giubbotto di pelle, bomber, cappotto lungo;
  - **una giacca costosa** con la bandiera della Moldavia e la scritta **NAVI MOLDAVIA**. Attenzione: «NAVI» è
    anche il nome di una squadra di esport vera, quindi niente loro logo, colori o caratteri, solo la scritta e la
    bandiera;
  - **più accessori**: per esempio cappelli nuovi, occhiali diversi, orologio d'oro, anelli, cuffie del walkman al
    collo, borsello, guanti. Oggi se ne porta uno solo: se ne servono di più insieme, va diviso `extra` in più
    posti (testa, collo, mani), con Phil o il suo Claude perché tocca il codice;
  - prezzi nuovi in `OUTFIT`, i vestiti più belli cari, da far decidere a Phil.
- [x] **Termosifoni da rubare** [deciso da Phil, 15 dicembre] (fatto, ramo `termosifoni`): nelle case i termosifoni di ghisa si possono staccare
      con la **chiave a tubo** (l'attrezzo `chiave` in `shared/src/gear.ts`, «giratubi», quello che oggi smonta i tubi di
      rame) e portare via come **bottino pesante, come il televisore**: si tiene con due mani, pesa, rallenta.
  - **Modello** in Blender, come gli altri (`docs/assets.md`): termosifone a elementi di ghisa, verniciato bianco o
    crema un po' scrostato, coi due raccordi dei tubi; la versione **attaccata al muro** sotto la finestra e quella
    **staccata** da portare via (in mano, nelle borse no).
  - **Negli appartamenti**: uno o due per casa sotto le finestre (`world/apartments/furnish.ts`), deterministici come
    il resto del bottino (`rollApartment` in `shared`, niente `Math.random`).
  - **Come oggetto da rubare**: un tipo nuovo in `shared/src/items.ts` sul modello di `televisore` (`hands: true`,
    `weight` alto, valore da far decidere a Phil); per staccarlo serve la chiave a tubo alla cintura (o l'autista,
    come per i tubi di rame: guarda `tubi` in `SECRETS`, `gear.ts`), qualche secondo e un po' di rumore. Il peso e la
    presa a due mani come il televisore: `MASS` in `client/src/items/grab.ts`, `client/src/items/loot.ts`.
  - Lo Zio Tolea lo deve comprare. Prova con due schede: uno lo stacca, l'altro lo vede sparire dal muro e in mano.

- [x] **Franciscu Conturv, il commesso del negozio di vestiti [deciso da Phil, 15 dicembre]** (fatto, ramo `negozio-vestiti-blender`): oggi è fatto in codice
      (`franciscu-conturv` in `client/src/assets/catalog/negozi/vestiti.ts`), va rifatto in Blender come il pupazzo.
      Giovane e magro, capelli castani lisci fino alle spalle con la riga in mezzo, occhiali tondi scuri, felpa blu col
      cappuccio e la tasca davanti, jeans. Sta dietro il bancone del negozio (`world/city/clothesShop.ts`), guarda i
      clienti. Tenere lo stesso id, così il negozio lo prende da solo.

- [x] **Lo Sputnik in Blender [deciso da Phil, 15 dicembre]** (fatto, ramo `sputnik-blender`: anche il guscio; la vetrina ora è `vetrina-sputnik`, perché `vetrina-negozio` era già la vetrina dei negozietti e le due si pestavano): il minimarket sul viale l'ha fatto Davide in codice
      (`client/src/assets/catalog/negozi/negozi.ts`, guscio in `client/src/world/city/market.ts`); Filipp, il
      cassiere, è già in Blender. Da rifare: `insegna-sputnik`, `vetrina-negozio`, `porta-sputnik`,
      `ringhiera-rossa`, `banco-frigo`, `scaffale-alimentari`, `cassa-bilancia`, `plafoniera`, `aiuola-sassi`. Stessi
      id, misure e varianti (si guardano in `/assets.html`), così il negozio li prende da solo. Le scritte restano in
      cirillico.

- [x] **Il negozio di vestiti in Blender [deciso da Phil, 15 dicembre]** (fatto, ramo `negozio-vestiti-blender`; il guscio resta in codice): «Видишь туфли — видишь деньги» sul viale,
      fatto in codice (`client/src/assets/catalog/negozi/vestiti.ts`, guscio in `client/src/world/city/clothesShop.ts`).
      Da rifare: `insegna-vestiti` (tabella nera, due righe d'oro in cirillico, il logo), `logo-vestiti` (scarpa a
      punta nera su una moneta d'oro con la banconota dietro), `vetrata-vestiti`, `stender-vestiti`, `manichino`,
      `scaffale-scarpe`, `specchio-negozio`, `banco-vestiti`. Stessi id e misure. Franciscu è la voce sopra.

- [x] **Rifare il cappotto lungo [deciso da Phil, 15 dicembre: «il modello fa schifo»]** (fatto, ramo `cappotto-nuovo`): è la mesh `Giacca_Cappotto`
      del pupazzo (`blender/pupazzo/pupazzo-base.blend`, collezione «Vestiti»; in gioco `client/src/assets/pupazzo.ts`),
      usata dai due cappotti dell'armadio, «Cappotto lungo grigio» e «Cappotto color cammello» (`shape: 'cappotto'` in
      `shared/src/gear.ts`). Va rifatta per bene: lungo fin sotto le ginocchia, revers e bottoni, tasche, spacco dietro,
      che segue il corpo e le gambe quando cammina senza passarci attraverso. Tenere il nome della mesh e il suo colore
      di base, così l'armadio la colora da solo (`blender/pupazzo/README.md`). Prova all'armadio coi due colori,
      fermo e camminando.

## Cosa non si deve rompere

La gente ora ha un modello solo con le ossa per ogni posa (`blender/gente/README.md`; le pose in
`client/src/assets/gente.ts`): chi ne aggiunge una la scrive in `blender/gente/gente.py`, coi nomi e le misure di lì.
Se cambiano le ossa va riprovato a buttare giù un passante, a legare un abitante e a guardarne uno a letto. Il resto
qui sotto vale per i modelli a pezzi, come la milizia.

Le persone le usano anche il codice degli abitanti, dei passanti e i corpi che cadono: i tag `gamba-s/d` e
`braccio-s/d` servono a chi cammina, e `characters/ragdoll.ts` conta sui pezzi per le cadute. Se cambiano nomi dei
pezzi o proporzioni, va riprovato a buttare giù un passante e a legare un abitante (`npc/residents.ts`). I modelli
nuovi li monta nel gioco Phil (o il suo Claude): basta consegnarli coi tag uguali a quelli di oggi.
