# Libreria degli asset

Ogni modello visibile del gioco sta in `client/src/assets/` come definizione: una lista di pezzi
(box, sfere, cilindri, anelli, coni) con colori, strato (`clay`, `glow` per ciò che fa luce, `decal`
per gli strati sottili appoggiati) e collisori. Lo stesso asset si usa in due modi:

- `stampAsset(ctx, id, x, y, z, yaw, opzioni)`: lo cuoce nella geometria statica della città
  (appartamenti, strade, garage), con collisori e luci;
- `assetMesh(id, opzioni)`: lo costruisce come oggetto che si muove (macchine, milizia, gente).

Convenzioni: origine a terra al centro, **davanti = +x**, larghezza lungo z, misure in metri.
Colori variabili (stoffa, legno, carrozzeria) passano come «slot»; le varianti (`variant`) cambiano la forma.
Galleria per vederli tutti: `http://localhost:5173/assets.html` (solo sviluppo).

Legenda: ✅ nella libreria · 🔁 esisteva nel codice, spostato nella libreria · ⏳ esiste ancora inline,
da spostare · 🆕 nuovo

## Soggiorno

| Asset                                             | id                  | Stato                            |
| ------------------------------------------------- | ------------------- | -------------------------------- |
| Parete attrezzata con vetrinetta e servizio buono | `parete-attrezzata` | 🔁                               |
| Divano con braccioli e copridivano                | `divano`            | 🔁                               |
| Poltrona                                          | `poltrona`          | 🔁                               |
| Tavolino basso con centrino                       | `tavolino`          | 🔁                               |
| Mobiletto della TV                                | `mobile-tv`         | 🔁                               |
| Tappeto a terra (3 colori)                        | `tappeto`           | 🔁                               |
| Tappeto da parete                                 | `tappeto-parete`    | 🆕 (oggi è un posto del bottino) |
| Lampadario a gocce                                | `lampadario`        | 🆕 (già negli appartamenti)      |
| Lampada a stelo                                   | `lampada-stelo`     | 🆕                               |
| Tavolo da pranzo                                  | `tavolo-pranzo`     | 🆕                               |
| Sedia di legno                                    | `sedia`             | 🆕                               |
| Pianoforte verticale                              | `pianoforte`        | 🆕                               |
| Orologio a pendolo                                | `orologio-pendolo`  | 🆕                               |
| Pianta in vaso (ficus)                            | `pianta`            | 🆕 (già negli appartamenti)      |
| Libreria                                          | `libreria`          | 🆕                               |

## Cucina

| Asset                                 | id                 | Stato |
| ------------------------------------- | ------------------ | ----- |
| Frigo bombato                         | `frigo`            | 🔁    |
| Fornello a gas                        | `fornello`         | 🔁    |
| Bombola del gas                       | `bombola`          | 🆕    |
| Tavolo di cucina con gambe di metallo | `tavolo-cucina`    | 🔁    |
| Sgabello                              | `sgabello`         | 🔁    |
| Barattolo di conserva                 | `barattolo`        | 🔁    |
| Lavello con mobile                    | `lavello`          | 🆕    |
| Pensile                               | `pensile`          | 🆕    |
| Lampada da soffitto accesa            | `lampada-soffitto` | 🔁    |
| Bollitore                             | `bollitore`        | 🆕    |

## Camera

| Asset                                         | id                | Stato |
| --------------------------------------------- | ----------------- | ----- |
| Letto matrimoniale (variante: qualcuno dorme) | `letto`           | 🔁    |
| Letto singolo                                 | `letto-singolo`   | 🆕    |
| Comodino con abat-jour                        | `comodino`        | 🔁    |
| Armadio a due ante                            | `armadio`         | 🔁    |
| Cassettiera con specchio                      | `cassettiera`     | 🔁    |
| Macchina da cucire a pedale                   | `macchina-cucire` | 🔁    |
| Scrivania                                     | `scrivania`       | 🆕    |
| Valigia                                       | `valigia`         | 🆕    |

## Bagno (non esisteva)

| Asset                   | id            | Stato |
| ----------------------- | ------------- | ----- |
| Vasca                   | `vasca`       | 🆕    |
| Lavandino               | `lavandino`   | 🆕    |
| Water con cassetta alta | `water`       | 🆕    |
| Lavatrice a bidone      | `lavatrice`   | 🆕    |
| Scaldabagno             | `scaldabagno` | 🆕    |

## Ingresso e scale

| Asset                     | id               | Stato |
| ------------------------- | ---------------- | ----- |
| Attaccapanni con cappotto | `attaccapanni`   | 🔁    |
| Scarpiera                 | `scarpiera`      | 🆕    |
| Cassette della posta      | `cassette-posta` | 🆕    |
| Contatori della luce      | `contatori`      | 🆕    |
| Passeggino                | `passeggino`     | 🆕    |

## Garage e base della banda

| Asset                                                   | id                | Stato                                     |
| ------------------------------------------------------- | ----------------- | ----------------------------------------- |
| Banco da lavoro con morsa | `banco-lavoro` | 🆕 |
| Scaffale di metallo                                     | `scaffale`        | 🆕                                        |
| Divano sfondato                                         | `divano-sfondato` | 🆕                                        |
| Pila di gomme                                           | `gomme`           | 🆕                                        |
| Tanica                                                  | `tanica`          | 🆕                                        |
| Materasso                                               | `materasso`       | 🆕                                        |
| Radio                                                   | `radio`           | 🆕                                        |
| Banco del garage con pannello attrezzi (deposito) | `banco-garage` | 🔁 |
| Lavagna grande con lampada | `lavagna` | 🔁 |
| Bancone del ricettatore | `bancone-negozio` | 🔁 |
| Merce accatastata | `merce` | 🔁 |
| Scaffalatura con scatole | `scaffalatura` | 🔁 (prima era un blocco pieno) |
| Tavolino con le carte | `tavolo-carte` | 🔁 |
| Calendario e gagliardetto | `calendario` | 🔁 |
| Macchie d'olio | `macchie-olio` | 🔁 |

## Strada e cortile

| Asset                                                        | id                | Stato              |
| ------------------------------------------------------------ | ----------------- | ------------------ |
| Albero (tondo o pioppo)                                      | `albero`          | 🔁                 |
| Cespuglio                                                    | `cespuglio`       | 🆕                 |
| Panchina                                                     | `panchina`        | 🆕                 |
| Cassonetto                                                   | `cassonetto`      | 🆕                 |
| Lampione                                                     | `lampione`        | 🆕                 |
| Cabina del telefono                                          | `cabina-telefono` | 🆕                 |
| Copertone dipinto con fiori                                  | `copertone-fiori` | 🆕                 |
| Cassetta di frutta (angurie, pomodori…)                      | `cassetta-frutta` | 🆕                 |
| Banco del mercato con tendone                                | `banco-mercato`   | 🆕                 |
| Siepe | `siepe` | 🔁 |
| Lampione del viale (acceso, rotto) | `lampione` | 🔁 |
| Pali dei fili del filobus | `portale-filobus` | 🔁 |
| Chiosco | `chiosco` | 🔁 |
| Fermata del filobus | `fermata-filobus` | 🔁 |
| Gabbia delle angurie, cisterna del kvas | `gabbia-angurie`, `cisterna-kvas` | 🔁 (la cisterna ora è sdraiata) |
| Altalena, castello con scivolo, sabbiera | `altalena`, `castello-scivolo`, `sabbiera` | 🔁 |
| Tavolo del domino, battitappeti, fili dei panni | `tavolo-domino`, `battitappeti`, `stendipanni` | 🔁 |
| Orto (girasoli, pomodori, steccato) | `orto`, `girasole`, `pianta-pomodori` | 🔁 |
| Ringhiera, campana col gesso, sacco, tv rotta | `ringhiera`, `campana`, `sacco-spazzatura`, `tv-rotta` | 🔁 |

## Palazzo

| Asset | id | Stato |
| --- | --- | --- |
| Balcone (vuoto, veranda, panni) | `balcone` | 🔁 |
| Portone con pensilina | `portone` | 🔁 |
| Saracinesca del box | `saracinesca` | 🔁 |
| Antenna | `antenna` | 🔁 |
| Lampadina nuda | `lampadina` | 🔁 |
| Porta d'appartamento (legno, imbottita, blindata) | `porta-appartamento` | 🔁 |

Muri, finestre, viali, marciapiedi e strisce restano generazione della città (`world/city.ts`, `world/stairwell.ts`).

## Veicoli

| Asset                                          | id                    | Stato             |
| ---------------------------------------------- | --------------------- | ----------------- |
| Berlina squadrata anni 70 (parcheggiata, in strada, della banda; tag fari, stop, luci) | `berlina` | 🔁 rifatta da zero |
| Ruota con coppa cromata | `ruota` | 🔁 rifatta |
| Volante                                        | `volante`             | 🔁                |
| Fuoristrada della milizia                      | `fuoristrada-milizia` | 🔁                |
| Filobus (n = corsia, per le aste ai fili) | `filobus` | 🔁 |
| Bicicletta                                     | `bicicletta`          | 🆕                |

## Persone e animali

Guardano verso -z (`front: '-z'`), origine ai piedi.

| Asset | id | Stato |
| --- | --- | --- |
| Persona (nonna, nonno, uomo, donna, bimbo; n = altezza del sedile; tag gamba-s/d, braccio-s/d per chi cammina) | `persona` | 🔁 |
| Pupazzo della banda (intero, senza testa, svenuto a pezzi per il ragdoll; tag busto, testa, mani, piedi per le molle) | `pupazzo` | 🔁 |
| Braccio in prima persona | `braccio` | 🔁 |
| Milite (tag busto, testa, mani, piedi per le molle) | `milite` | 🔁 |
| Zio Tolea sullo sgabello | `zio-tolea` | 🔁 |
| Cane (coda che scodinzola), gatto, piccione | `cane`, `gatto`, `piccione` | 🔁 |

## Bottino

Un asset per oggetto, `bottino-<tipo>` (catalogo `catalog/bottino.ts`); tappeto e pelliccia hanno anche `in-posto`. 🔁

Resta fuori dalla libreria solo la mappa sulla lavagna (`game/mapModel.ts`): è un disegno dei dati, non un modello.
