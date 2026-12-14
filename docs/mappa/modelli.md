# Modelli per la mappa nuova

La lista della spesa per chi fa i modelli. Le zone e la pianta sono nelle [istruzioni](README.md).

**Si fanno in Blender o in codice, come si preferisce** [deciso da Phil]. Regole di consegna per Blender:
[`docs/assets.md`](../assets.md#modelli-fatti-in-blender). Nomi, misure e quantità qui sotto sono **[proposta]**: misure in
metri, lunghezza × profondità × altezza.

Priorità: **A** serve per montare la pianta · **B** dà carattere a una zona · **C** riempie e sporca.

Per cominciare conviene un solo pezzo piccolo, per esempio `steccato`: si prova nel gioco e poi si fanno gli altri.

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

| Pr. | Modello           | id              | Misura     | Varianti                                     |
| --- | ----------------- | --------------- | ---------- | -------------------------------------------- |
| A   | Erba alta         | `erba-alta`     | 1–2, h 0,5 | tre ciuffi                                   |
| A   | Canne del fosso   | `canne`         | 1–2, h 2   | due ciuffi                                   |
| B   | Albero da frutto  | `albero-frutto` | h 3,5      | noce, melo, tronco imbiancato a calce, secco |
| C   | Ceppo             | `ceppo`         | 0,6        | —                                            |
| C   | Foglie e cartacce | `foglie-terra`  | 1–2        | foglie, carte, bottiglie e mozziconi         |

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

## C'è già: non si rifà

`albero`, `cespuglio`, `siepe`, `panchina`, `cassonetto`, `sacco-spazzatura`, `lampione`, `cabina-telefono`, `chiosco`,
`banco-mercato`, `cassetta-frutta`, `gabbia-angurie`, `cisterna-kvas`, `fermata-filobus`, `portale-filobus`, `altalena`,
`castello-scivolo`, `sabbiera`, `tavolo-domino`, `battitappeti`, `stendipanni`, `orto`, `girasole`, `pianta-pomodori`,
`pergola`, `pozzo`, `piccionaia`, `cabina-elettrica`, `box-lamiera`, `porta-calcio`, `canestro`, `copertone-fiori`, `ringhiera`,
`campana`, `tv-rotta`, `balcone`, `portone`, `antenna`, `mosaico`, `gomme`, `materasso`, `divano-sfondato`, `mucchio-rottami`,
`tanica`, `bancone-negozio`, `scaffalatura`, `merce`.

Molti sono troppo puliti: di questi si può fare una **variante malmessa**, a cominciare da panchina, cassonetto, lampione,
altalena e fermata.

L'arredo dei negozi (casse, scaffali, vetrinette) si aggiunge quando Phil ha deciso cosa vendono.
