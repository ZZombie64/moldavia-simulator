# Modelli per la mappa nuova

La lista della spesa per chi fa i modelli. Le zone e la pianta sono nelle [istruzioni](README.md).

**Si fanno in Blender o in codice, come si preferisce** [deciso da Phil]. Regole di consegna per Blender:
[`docs/assets.md`](../assets.md#modelli-fatti-in-blender). Nomi, misure e quantità qui sotto sono **[proposta]**: misure in
metri, lunghezza × profondità × altezza.

Priorità: **A** serve per montare la pianta · **B** dà carattere a una zona · **C** riempie e sporca.

**↻** accanto al nome vuol dire che il modello c'è già ma è fatto di scatole: va **rifatto più bello, con lo stesso id**.

## Per fred: da dove partire

**Non ora** [deciso da Phil, 15 dicembre]: prima le cinque cose in cima a `docs/persone-nuove.md` (termosifoni,
Franciscu, Sputnik e negozio di vestiti in Blender, cappotto lungo). Questa lista viene dopo.

I modelli esterni della mappa li fai tu, in Blender se vuoi. Un giro alla volta, un ramo e una pull request per giro:

1. **Uno di prova:** `cestino`. Serve a controllare insieme esportazione, colori e misure prima di farne altri.
2. **Arredo di strada**, le righe A: lampioni, cestini, panchine, cassonetti. Si vedono dappertutto.
3. **Verde**, le righe A: alberi, cespugli, erba alta. Cambiano la mappa più di ogni altra cosa.
4. **Recinti, strade e pezzi dei negozi**, le righe A.
5. **Edifici**, prima i negozi e le casette.
6. Le righe **B**, una zona alla volta. Poi le **C**, quando vuoi.

Per ogni modello:

- consegna in `blender/<id>/` come scritto in [`docs/assets.md`](../assets.md#modelli-fatti-in-blender);
- se è **↻**, tieni id, varianti e ingombro di adesso: si guardano in `/assets.html`. Puoi aggiungere varianti nuove;
- fai almeno **una versione storta, rotta o rattoppata** di ogni cosa che si ripete. Niente di lindo;
- guardalo **da lontano e di notte**: sotto il filtro VHS contano sagoma e colore, i dettagli piccoli spariscono;
- niente marchi veri, scritte leggibili o cose prese da altri giochi. I disegni vanno bene;
- se una misura non torna o ti viene un'idea migliore, cambiala e scrivilo nel diario.

Per vederlo nella galleria basta mettere il `.glb` al suo posto e scrivere **una riga nel catalogo**: i tre passi sono in
[`docs/assets.md`](../assets.md#modelli-fatti-in-blender).

## Arredo di strada

| Pr. | Modello                       | id                  | Misura           | Varianti                                                 |
| --- | ----------------------------- | ------------------- | ---------------- | -------------------------------------------------------- |
| A   | Lampione del viale ↻          | `lampione`          | h 7, braccio 1,5 | acceso, rotto, storto                                    |
| A   | Lampione da cortile           | `lampione-cortile`  | h 4              | palla di vetro, cappello di lamiera, spento, senza testa |
| A   | Cestino dei rifiuti           | `cestino`           | 0,4×0,4×0,8      | di cemento, di ferro ribaltabile, bruciato, traboccante  |
| A   | Cassonetto ↻                  | `cassonetto`        | 1,4×1×1,3        | chiuso, aperto e pieno, bruciato, senza ruota            |
| A   | Panchina ↻                    | `panchina`          | 1,8×0,6×0,9      | assi sane, asse mancante, cemento e legno, ribaltata     |
| B   | Piazzola dei cassonetti       | `piazzola-rifiuti`  | 5×2×1,6          | muretto, rete                                            |
| B   | Mucchio di immondizia         | `mucchio-rifiuti`   | 1–2,5            | sacchi, cartoni, misto con mobili                        |
| B   | Fermata del filobus ↻         | `fermata-filobus`   | come adesso      | piastrelle a mosaico, vetri rotti                        |
| B   | Cabina del telefono ↻         | `cabina-telefono`   | come adesso      | sana, senza cornetta, vetri rotti                        |
| B   | Pali dei fili del filobus ↻   | `portale-filobus`   | come adesso      | —                                                        |
| B   | Chiosco ↻                     | `chiosco`           | come adesso      | aperto, chiuso con le ante                               |
| B   | Edicola dei giornali          | `edicola`           | 2,5×2×2,6        | aperta, chiusa                                           |
| B   | Colonna dei manifesti         | `colonna-manifesti` | 1,2, h 3         | —                                                        |
| B   | Semaforo                      | `semaforo`          | h 3,5            | giallo che lampeggia, spento e girato                    |
| C   | Fontanella di ghisa           | `fontanella`        | h 1              | a leva, che perde                                        |
| C   | Cassetta della posta          | `cassetta-posta`    | 0,4×0,3×1,2      | a muro, su palo                                          |
| C   | Portabici di ferro            | `portabici`         | 2×0,5×0,6        | —                                                        |
| C   | Fioriera di cemento           | `fioriera`          | 1,2, h 0,5       | coi fiori, secca, piena di mozziconi                     |
| C   | Idrante e chiusino dell'acqua | `idrante`           | h 0,8            | —                                                        |
| C   | Armadietto dei cavi           | `armadietto-cavi`   | 0,8×0,4×1,2      | chiuso, aperto coi fili fuori                            |

Fatto (ramo `citta-blender`, script `blender/citta/citta.py`): le righe A erano già in Blender; ora anche fermata,
cabina, pali del filobus, chiosco e siepe (rifatti, stesso id), e piazzola, mucchio, edicola, colonna dei manifesti e
semaforo (nuovi, in galleria). Dove metterli in città: `docs/persone-nuove.md`, «Prossimo: la città».

## Edifici

| Pr. | Modello                               | id                  | Misura                          | Varianti                                    |
| --- | ------------------------------------- | ------------------- | ------------------------------- | ------------------------------------------- |
| A   | Negozio basso, vuoto dentro           | `negozio`           | 10×14, 12×10, 20×10, 22×12; h 4 | una per misura; porta 1,2 e retro           |
| A   | Fila di tre negozi                    | `negozio-fila`      | 26×8×4                          | tre porte, tre vetrine                      |
| A   | Grande magazzino                      | `grande-magazzino`  | 26×16×8                         | —                                           |
| A   | Posta e cassa di risparmio            | `posta`             | 20×12×8                         | —                                           |
| A   | Casetta con tetto di lamiera o tegole | `casetta`           | 9–11×8×5                        | tre: intonaco, legno azzurro, mezza rifatta |
| B   | Casa della cultura, con colonne       | `casa-cultura`      | 28×18×9                         | —                                           |
| B   | Scuola                                | `scuola`            | 52×14×11                        | —                                           |
| B   | Centrale termica col camino           | `centrale-termica`  | 14×12×8, camino 25              | —                                           |
| B   | Magazzino con banchina di carico      | `magazzino-frutta`  | 28×18×6                         | —                                           |
| B   | Asilo con finestre murate             | `asilo-abbandonato` | 20×12×7                         | —                                           |
| B   | Scheletro del cantiere                | `cantiere`          | 30×14×10                        | —                                           |
| B   | Gru ferma                             | `gru`               | h 30                            | —                                           |
| B   | Lo Sputnik, il minimarket ↻           | `sputnik`           | 14×8, h 5,2                     | aperto (giorno), chiuso (notte)             |

**Lo Sputnik** [richiesta di Davide, 16 dicembre] è il minimarket sul viale dove si entra davvero (cassiere Filipp
Rotonov, vedi _Persone_). Oggi il guscio è fatto di scatole in codice (`world/city/market.ts`), coi pezzi nel catalogo
`negozi`: `insegna-sputnik`, `vetrina-negozio`, `porta-sputnik`, `ringhiera-rossa`, `banco-frigo`,
`scaffale-alimentari`, `cassa-bilancia`, `plafoniera`, `aiuola-sassi`. Va rifatto più bello, guscio e pezzi
(questi coi loro id). Da tenere com'è: l'aspetto di un negozio di paese (lamiera grigia ondulata, fascia blu in alto
con la falda inclinata, pilastri blu agli angoli, tre vetrine coi cartelloni, porta azzurra a destra con l'insegna
rossa «СПУТНИК», ringhiera rossa a zig-zag; dentro muri bianchi, piastrelle cotto, scaffali rossi pieni, banchi frigo);
le misure (14×8, facciata arretrata di 1,4, pavimento rialzato di 30 cm con gradino e due scalini); la porta e la cassa
dove sono (`MARKET_CASHIER` in `shared/src/market.ts`); i muri che non si attraversano; e la versione **chiusa** per
la notte (porta sbarrata, luci spente, senza Filipp).

Fatto (ramo `sputnik-blender`): `blender/sputnik/` (varianti `fuori`, `dentro`, `chiuso`) e i pezzi coi loro id;
la vetrina dello Sputnik ora si chiama `vetrina-sputnik` (prima aveva lo stesso id della vetrina dei negozietti).

Le torri e i palazzi li genera il codice (`world/city/building.ts`): non servono modelli interi, solo i pezzi da appendere.

## Pezzi per negozi e palazzi

| Pr. | Modello                          | id                  | Misura      | Varianti                                                             |
| --- | -------------------------------- | ------------------- | ----------- | -------------------------------------------------------------------- |
| A   | Insegna col disegno, senza testo | `insegna-negozio`   | 2,5×0,2×0,8 | pane, chiave, forbici, croce, pesce, gomma, boccale, busta, bilancia |
| A   | Serranda giù                     | `serranda-negozio`  | 2,5×0,1×2,6 | sana, ammaccata, con scritta                                         |
| A   | Vetrina                          | `vetrina-negozio`   | 2,5×0,3×2   | piena, vuota, rotta col cartone                                      |
| B   | Tettoia                          | `tettoia-negozio`   | 3×1,2×0,4   | lamiera, telo strappato                                              |
| B   | Chiusura fai-da-te del balcone   | `balcone-chiuso`    | 3×1×2,6     | vetri spaiati, lamiera, assi, telo                                   |
| B   | Tettoia del portone              | `pensilina-portone` | 3×1,5×0,4   | dritta, crepata coi ferri fuori                                      |
| C   | Parabola                         | `parabola`          | 0,9         | padella, pentola adattata                                            |
| C   | Condizionatore                   | `condizionatore`    | 0,8×0,3×0,6 | —                                                                    |
| C   | Tubo del gas giallo              | `tubo-gas`          | 3 a pezzo   | dritto, angolo, ad arco sulla porta                                  |
| C   | Grondaia                         | `grondaia`          | 3 a pezzo   | dritta, staccata, rotta in fondo                                     |
| C   | Cassette delle lettere           | `cassette-lettere`  | 1,2×0,2×0,8 | sana, sfondata                                                       |
| C   | Bacheca con annunci              | `bacheca`           | 1,2×0,1×1,8 | —                                                                    |
| C   | Sporco da facciata               | `sporco-facciata`   | 1–4         | colatura, mattoni a vista, scritta coperta, crepa, terra in basso    |

Per lo sporco si parte da `sporco-muro` e `intonaco-scrostato`, che ci sono già.

## Strade e stradine

| Pr. | Modello                           | id                  | Misura    | Varianti                                            |
| --- | --------------------------------- | ------------------- | --------- | --------------------------------------------------- |
| A   | Ponticello sul fosso              | `ponticello`        | 12×14×1   | per la strada; passerella di assi per chi è a piedi |
| A   | Tubi del riscaldamento            | `tubi-calore`       | 6 a pezzo | dritto, angolo, arco alto 5 sulla strada, rotto     |
| A   | Cordolo                           | `cordolo`           | 2 a pezzo | sano, rotto, interrato                              |
| B   | Palo della luce di legno coi fili | `palo-fili`         | h 8       | dritto, storto, col trasformatore                   |
| B   | Pensilina e pompe di benzina      | `benzina`           | 10×6×5    | pompa anche da sola                                 |
| C   | Toppe d'asfalto                   | `toppa-asfalto`     | 1–3       | tre forme                                           |
| C   | Crepe con l'erba                  | `crepa-erba`        | 1–4       | tre forme                                           |
| C   | Buca                              | `buca`              | 0,6–1,5   | asciutta, con l'acqua                               |
| C   | Pozzanghera                       | `pozzanghera`       | 1–3       | due forme                                           |
| C   | Tombino                           | `tombino`           | 0,7       | chiuso, affondato, aperto con un ramo dentro        |
| C   | Cartello stradale                 | `cartello`          | h 2,3     | dritto, piegato, arrugginito                        |
| C   | Blocchi e paletti messi a mano    | `blocco-parcheggio` | 0,5–1,5   | cemento, gomma interrata, catena                    |

Strade, stradine e solchi li disegna il codice dalla pianta: qui ci sono solo le cose appoggiate sopra.

## Recinti e casette

| Pr. | Modello                    | id                | Misura           | Varianti                           |
| --- | -------------------------- | ----------------- | ---------------- | ---------------------------------- |
| A   | Steccato                   | `steccato`        | 2 a pezzo, h 1,2 | intero, storto, con assi mancanti  |
| A   | Cancello                   | `cancello`        | 1 e 3, h 1,6     | a piedi, per l'auto, scardinato    |
| A   | Muro di cemento a pannelli | `muro-cemento`    | 3 a pezzo, h 2,2 | intero, scritto, rotto da passarci |
| B   | Rete                       | `rete`            | 3 a pezzo, h 2   | intera, bucata                     |
| B   | Pollaio                    | `pollaio`         | 2×1,5×1,6        | —                                  |
| B   | Gabinetto nell'orto        | `gabinetto-orto`  | 1×1×2,1          | —                                  |
| C   | Catasta di legna           | `legna`           | 2×0,6×1,2        | piena, mezza                       |
| C   | Cuccia                     | `cuccia`          | 0,8×1×0,8        | —                                  |
| C   | Bidone della pioggia       | `bidone-acqua`    | 0,6×0,6×0,9      | pieno, rovesciato                  |
| C   | Spaventapasseri            | `spaventapasseri` | h 1,8            | —                                  |
| C   | Serra di plastica          | `serra`           | 4×2×1,8          | intera, strappata                  |

## Verde

| Pr. | Modello                       | id                | Misura      | Varianti                                         |
| --- | ----------------------------- | ----------------- | ----------- | ------------------------------------------------ |
| A   | Albero ↻                      | `albero`          | h 4–10      | tondo, pioppo, tiglio, betulla, salice, spoglio  |
| A   | Cespuglio ↻                   | `cespuglio`       | 1–2         | tondo, spelacchiato, lillà in fiore, rosa canina |
| A   | Erba alta                     | `erba-alta`       | 1–2, h 0,5  | tre ciuffi                                       |
| A   | Canne del fosso               | `canne`           | 1–2, h 2    | due ciuffi                                       |
| B   | Siepe ↻                       | `siepe`           | come adesso | potata, coi buchi                                |
| B   | Albero da frutto              | `albero-frutto`   | h 3,5       | noce, melo, ciliegio, secco                      |
| B   | Abete                         | `abete`           | h 8         | intero, pelato in basso                          |
| B   | Vite sul muro o sul balcone   | `vite-muro`       | 3×0,3×6     | verde, secca                                     |
| C   | Albero caduto o tagliato male | `albero-caduto`   | 4–6         | —                                                |
| C   | Ceppo                         | `ceppo`           | 0,6         | —                                                |
| C   | Fiori ed erbacce              | `fiori-selvatici` | 0,5–1       | tarassaco, ortica, papavero                      |
| C   | Foglie e cartacce             | `foglie-terra`    | 1–2         | foglie, carte, bottiglie e mozziconi             |

## Roba buttata e cose di tutti i giorni

| Pr. | Modello                          | id                | Misura        | Varianti                              |
| --- | -------------------------------- | ----------------- | ------------- | ------------------------------------- |
| B   | Auto senza ruote sui mattoni     | `carcassa-auto`   | 4,2×1,7×1,3   | una coperta col telo                  |
| C   | Elettrodomestico buttato         | `frigo-buttato`   | 0,6×0,6×1,4   | frigo, cucina a gas                   |
| C   | Vasca da bagno all'aperto        | `vasca-buttata`   | 1,6×0,7×0,6   | con l'acqua, coi fiori                |
| C   | Bancali e cassoni                | `bancali`         | 1,2×0,8×0,2–1 | uno, pila, rotto                      |
| C   | Mucchio di macerie               | `macerie`         | 2–3           | mattoni, terra, cemento e ferri       |
| C   | Panca fatta in casa              | `panca-fai-da-te` | 1,8×0,4×0,5   | asse su mattoni, porta vecchia        |
| C   | Sedia spaiata davanti al portone | `sedia-cortile`   | 0,5           | legno, ufficio senza schienale        |
| C   | Rampa di legno                   | `rampa-legno`     | 1,5×0,8×0,3   | —                                     |
| C   | Gioco rotto                      | `gioco-rotto`     | 2             | dondolo senza sedile, giostra piegata |

## Vita di quartiere e punti di riferimento

Idee per abbellire [proposta]. Le cose grosse sono **una sola in tutta la mappa**: servono a capire dove si è.

| Pr. | Modello                                   | id                    | Misura      | Varianti                                 |
| --- | ----------------------------------------- | --------------------- | ----------- | ---------------------------------------- |
| B   | Monumento coi fiori finti                 | `monumento`           | 4×4×6       | —                                        |
| B   | Fontana asciutta della piazza             | `fontana`             | 6×6×2       | vuota, con acqua verde e foglie          |
| B   | Torre dell'acqua arrugginita              | `torre-acqua`         | h 18        | —                                        |
| B   | Vecchio carro armato su piedistallo       | `carro-monumento`     | 7×3×4       | con un gatto sopra                       |
| B   | Cappella piccola con la cupola            | `cappella`            | 4×4×7       | —                                        |
| B   | Croce di legno dipinta sotto un tettuccio | `croce-strada`        | 1,2×1,2×3   | —                                        |
| B   | Vagone usato come baracca                 | `vagone-baracca`      | 10×3×3,5    | —                                        |
| B   | Filobus abbandonato                       | `filobus-abbandonato` | 11×2,5×3    | —                                        |
| B   | Arrampicata di ferro per bambini          | `giostra-ferro`       | 3, h 3      | globo, razzo, dondolo a barca            |
| B   | Palco di legno per le feste               | `palco`               | 6×4×1       | —                                        |
| B   | Barca rovesciata sul fosso                | `barca`               | 3,5×1,4×0,8 | —                                        |
| B   | Bancarella sul cofano dell'auto           | `bancarella-auto`     | 4,5×2×1,5   | calze, cassette audio, pezzi di ricambio |
| B   | Telo a terra con la roba in vendita       | `telo-mercatino`      | 2×1,5       | bicchieri, libri, rubinetti              |
| C   | Scacchiera di cemento con sgabelli        | `tavolo-scacchi`      | 1,5×1,5×0,8 | —                                        |
| C   | Griglia per gli spiedini                  | `griglia`             | 1×0,4×0,8   | spenta, accesa                           |
| C   | Bidone col fuoco dentro                   | `bidone-fuoco`        | 0,6, h 0,9  | acceso, spento                           |
| C   | Damigiane e secchi d'uva                  | `damigiane-uva`       | 1–1,5       | —                                        |
| C   | Torchio per l'uva                         | `torchio`             | 1, h 1,5    | —                                        |
| C   | Tappeto steso ad asciugare                | `tappeto-steso`       | 2×0,1×1,5   | tre disegni                              |
| C   | Cigno o tartaruga fatti di copertoni      | `animali-copertoni`   | 0,8–1,2     | cigno, tartaruga                         |
| C   | Aiuola col bordo di bottiglie             | `aiuola-bottiglie`    | 2×1×0,4     | coi fiori, calpestata                    |
| C   | Peluche e bambole appesi agli alberi      | `pupazzi-appesi`      | 0,3–0,6     | tre                                      |
| C   | Nido di cicogna sul palo                  | `nido-cicogna`        | 1,2         | vuoto, con la cicogna                    |
| C   | Casetta per i gatti                       | `casa-gatti`          | 1×0,6×0,5   | cartone, legno, ciotole                  |
| C   | Buca dei lavori, recintata e mai chiusa   | `lavori-in-corso`     | 3×2×1,5     | nastro, assi                             |
| C   | Motocarro o moto col sidecar              | `moto-sidecar`        | 2,3×1,6×1   | intera, smontata                         |
| C   | Rimorchio col telo                        | `rimorchio`           | 2,5×1,5×1,3 | —                                        |
| C   | Carretto e carriola                       | `carretto`            | 1,5×0,7×0,7 | carretto, carriola                       |
| C   | Fili di lampadine da festa                | `luci-festa`          | 8 a pezzo   | accesi, mezzi bruciati                   |

## Persone

| Pr. | Modello                       | id               | Misura       | Varianti |
| --- | ----------------------------- | ---------------- | ------------ | -------- |
| B   | Filipp Rotonov, il cassiere ↻ | `filipp-rotonov` | h 1,75 circa | —        |

**Filipp Rotonov** [richiesta di Davide, 16 dicembre] sta dietro la cassa dello Sputnik. Oggi è la persona del
quartiere di codice (`persona`, variante `capellone`, in `catalog/persone/persone.ts`), messa da
`world/city/market.ts`: va rifatto meglio in Blender, con un id suo. Come deve essere:

- **Capelli:** castani, lunghi e lisci, con la riga in mezzo; cadono dritti fin poco sotto le spalle e due ciocche
  davanti ai lati del viso. Sottili, non a palla.
- **Faccia:** giovane, barba sfatta, una sbaffatura nera sulla guancia e una sulla fronte.
- **Vestiti:** maglia scura a maniche lunghe, unta sulle maniche; sopra un **grembiule** bianco sporco col laccio al
  collo, pieno di chiazze di grasso e qualche schizzo di sugo, irregolari (niente pois); mani nere.
- **Posa:** in piedi dietro il bancone, guarda i clienti. Come le altre persone: davanti = -z, origine ai piedi.
- Fatto (ramo `pedoni-blender`): `blender/filipp-rotonov/`, e `market.ts` mette `filipp-rotonov`.

## C'è già: si rifà solo se avanza tempo

`sacco-spazzatura`, `banco-mercato`, `cassetta-frutta`, `gabbia-angurie`, `cisterna-kvas`, `altalena`,
`castello-scivolo`, `sabbiera`, `tavolo-domino`, `battitappeti`, `stendipanni`, `orto`, `girasole`, `pianta-pomodori`,
`pergola`, `pozzo`, `piccionaia`, `cabina-elettrica`, `box-lamiera`, `porta-calcio`, `canestro`, `copertone-fiori`, `ringhiera`,
`campana`, `tv-rotta`, `balcone`, `portone`, `antenna`, `mosaico`, `gomme`, `materasso`, `divano-sfondato`, `mucchio-rottami`,
`tanica`, `bancone-negozio`, `scaffalatura`, `merce`.

Molti sono troppo puliti: di questi si può fare una **variante malmessa**, a cominciare da altalena, scivolo e sabbiera.

L'arredo dei negozi (casse, scaffali, vetrinette) si aggiunge quando Phil ha deciso cosa vendono.

## Da tenere d'occhio

- **Quante copie:** lampioni, alberi, erba e sporco si ripetono a centinaia, quindi pochi triangoli. I pezzi unici possono
  averne di più.
- **Luci:** poche accendono davvero. In un lampione la parte luminosa si chiama `luce_…`; quali illuminano lo decide il gioco.
- **Nascondigli e urti:** cassonetti, edicola, siepi e carcasse coprono dalla milizia. La scatola `col_…` segue la sagoma.
- **Da spostare o rompere:** per ora è tutto fermo. I pezzi che un giorno si muoveranno (coperchi, ante) restano separati.
