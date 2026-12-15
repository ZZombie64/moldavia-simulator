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

Fatti i primi sei. Adesso tocca alla città: vedi «Prossimo: la città» qui sotto [chiesto da Phil, 15 dicembre].

## Prossimo: la città [chiesto da Phil, 15 dicembre]

Due lavori, in quest'ordine, un ramo e una pull request ciascuno. Il primo è piccolo, il secondo è grosso: si può
spezzare in più pull request (una per palazzo va benissimo).

### 1. Mettere in città i cinque modelli nuovi (ramo `citta-arredo-nuovo`)

Piazzola, mucchio, edicola, colonna dei manifesti e semaforo oggi stanno solo in galleria. Dove metterli [proposta]:

- **Piazzola dei cassonetti** (`piazzola-rifiuti`): attorno a ogni fila di cassonetti dei cortili (`DUMPSTERS` in
  `world/city/courtyards.ts`, tre cassonetti larghi 1,8 m: la piazzola 5 m ci sta giusta). Col muretto vicino ai
  palazzi di mattoni, con la rete negli altri.
- **Mucchio d'immondizia** (`mucchio-rifiuti`): accanto a una piazzola su due, dietro i negozi (sul retro), al
  cantiere fermo e all'asilo abbandonato. La variante «misto» (coi mobili) vicino alle casette. Copre dalla milizia
  (`docs/mappa/modelli.md`, «Nascondigli e urti»), quindi serve la scatola di urto.
- **Edicola** (`edicola`): una in piazza del mercato, di fronte al chiosco, e una sul viale vicino alla fermata del
  filobus accanto alla base. Aperta di giorno, chiusa la notte, come lo Sputnik.
- **Colonna dei manifesti** (`colonna-manifesti`): una in piazza del mercato e una davanti alla casa della cultura.
- **Semaforo** (`semaforo`): agli incroci del viale (gli incroci sono in `world/city/roads.ts`, `junctions`), due o
  tre in tutto, non dappertutto. Di notte il giallo lampeggia (la luce si accende e si spegne, piano); a un incrocio
  uno è «spento e girato», storto, come se l'avesse preso un camion.

Regole: posizioni scritte nel codice o tirate col seme della città (mai `Math.random`); all'aperto l'altezza da
`city.heightAt(x, z)`; non sulle stradine e non davanti ai portoni. Si guarda di giorno e di notte, e si lancia
`npm run pianta-citta`.

### 2. Palazzi da rubare tutti diversi (ramo `palazzi-diversi`) [deciso da Phil che vanno rifatti; come: proposta]

**Il problema, visto nel codice.** I sei palazzi che si aprono (3, 4, 5, 10, 16, 19; ogni notte 3 a caso, e il
sorteggio è giusto: in 160 notti simulate escono tutti più o meno uguale) sono lo stesso palazzo:

- **dentro ci sono le stesse case:** `planOf` in `world/apartments/apartmentPlans.ts` dà a ogni palazzo di cinque
  piani tutte e dieci le piante, solo in un altro ordine. Chi ha fatto tre palazzi ha visto tutte le case;
- **stessa forma:** tutti profondi 12 m, una scala sola percorribile, due case per pianerottolo, la stessa tromba
  delle scale (`world/city/stairwell.ts`);
- **stessa gente e stessa roba:** `rollApartment` in `shared/src/items.ts` tira bottino e abitanti con gli stessi
  pesi dappertutto. In casa ci sono solo nonna, nonno e ubriaco, in ogni palazzo;
- **fuori:** quattro stili di facciata per sei palazzi, e due sono ripetuti.

**L'idea: ogni palazzo ha un carattere**, che si vede da fuori, sulle scale e in casa, e cambia cosa conviene.
Scegliere dove andare stanotte diventa una scelta, non un tiro di dadi. Sei caratteri, uno per palazzo [proposta]:

| Palazzo                      | Carattere                      | Case (piante)                                                                                                  | Chi c'è e cosa c'è                                                                                            | Fuori                                                            | Sulle scale                                                                               |
| ---------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 5 (`a9`, mattoni, 5 piani)   | **dei funzionari**             | grandi: classica, trilocale, famiglia, più una nuova da quattro stanze                                         | ricche due su cinque, poca gente sveglia; porte blindate e cassaforte più spesso                              | portone di legno, aiuole curate, una berlina nera lucida davanti | la portinaia nel gabbiotto al piano terra: si passa zitti o si chiama la milizia          |
| 16 (`a12`, mattoni, 5 piani) | **dei pensionati**             | accumulatore, monolocale, kommunalka                                                                           | quasi tutti in casa e col sonno leggero; roba vecchia (samovar, icone, pellicce, cristalli), poca elettronica | panchine con le nonne di giorno, gatti, vasi sui davanzali       | buie: metà delle lampadine bruciate                                                       |
| 10 (`a8`, pannelli, 9 piani) | **dormitorio operaio**         | una pianta nuova: corridoio lungo con quattro stanzette per piano invece di due case, cucina e docce in comune | tante stanze con poca roba ciascuna; gente che lavora di notte e rientra (porte che si aprono)                | biancheria stesa, biciclette legate alla ringhiera               | l'ascensore rotto col cartello, scritte sui muri                                          |
| 19 (`a13`, mosaico, 9 piani) | **dei nuovi ricchi**           | officina, trilocale                                                                                            | elettronica (videoregistratori, televisori, telefonini), grate alle finestre, abitanti armati più spesso      | parabola, macchina straniera, grate al piano terra               | portone col citofono e il codice: lo apre lo Scassinatore, o si aspetta che esca qualcuno |
| 4 (`a0`, mosaico, 5 piani)   | **delle famiglie**             | famiglia, classica, corridoio, trenino                                                                         | roba media, tante case con qualcuno dentro; i bambini                                                         | passeggini, giocattoli in cortile, altalena                      | carrozzine e biciclette sul pianerottolo: se le urti fanno rumore                         |
| 3 (`a1`, fasce, 5 piani)     | **mezzo vuoto**, lavori a metà | una pianta nuova: casa vuota o col cantiere dentro; poche case abitate                                         | si entra facile e c'è poca roba, ma ci dormono abusivi e ubriachi; ogni tanto un colpo grosso dimenticato     | impalcatura, finestre col nylon o murate                         | calcinacci per terra che scricchiolano sotto i piedi                                      |

Come farlo, a pezzi:

1. **Il carattere scritto nei dati:** un campo `carattere` per i sei palazzi `apribile` in `world/city/pianta.json`,
   e la tabella dei caratteri in `shared/` (lo devono sapere sia il client sia il server, che decide il bottino).
2. **Piante:** `planOf` sceglie solo fra le piante del carattere del palazzo; perché nello stesso palazzo non si
   ripeta la stessa casa uguale, a un piano sì e a uno no si usa la pianta specchiata. Servono tre piante nuove (da
   quattro stanze, dormitorio, mezza vuota): si disegnano come le altre in `apartmentPlans2.ts`, e poi
   `npm run piante` deve dire «tutto a posto». Tenere il giro di chi non dorme e il telefono a 3 m dalla porta.
3. **Bottino e abitanti:** `rollApartment` riceve il carattere e cambia i pesi (quanti ricchi, che roba, chi è in
   casa, quante trappole). **Su tutta la città la media resta quella di oggi** (uno su cinque ricco), così
   l'economia non cambia: cambia solo dove si trova cosa. Tutto deterministico, niente `Math.random`. Abitanti nuovi
   oltre a nonna, nonno e ubriaco (l'operaio, la famiglia, l'abusivo) prendono i pupazzi già fatti in Blender
   (`blender/persona/`). Gli abitanti armati e i bambini sono lavoro di Davide: se ne cambi quanti ce ne sono,
   chiedi a lui.
4. **Scale e ingresso:** un pezzo diverso per carattere (portinaia, buio, ascensore rotto, citofono, carrozzine,
   calcinacci), nella tromba delle scale. Modelli nuovi in Blender: gabbiotto della portinaia, ascensore col
   cartello, citofono, carrozzina, calcinacci, impalcatura, grate, parabola.
5. **Fuori:** i quattro stili di facciata restano; si aggiunge quello che dice il carattere (la tabella sopra).
6. **Sulla mappa e sulla lavagna** accanto al numero c'è il carattere: «palazzo 5 · funzionari». Così di giorno si
   decide dove andare.

Da chiedere a Phil prima di cominciare: se i caratteri vanno bene così, e se i palazzi che si aprono restano sei
(si potrebbe aprirne di più, prendendoli fra i chiusi, ma ogni palazzo nuovo va costruito anche dentro).

## Da fare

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

Le persone le usano anche il codice degli abitanti, dei passanti e i corpi che cadono: i tag `gamba-s/d` e
`braccio-s/d` servono a chi cammina, e `characters/ragdoll.ts` conta sui pezzi per le cadute. Se cambiano nomi dei
pezzi o proporzioni, va riprovato a buttare giù un passante e a legare un abitante (`npc/residents.ts`). I modelli
nuovi li monta nel gioco Phil (o il suo Claude): basta consegnarli coi tag uguali a quelli di oggi.
