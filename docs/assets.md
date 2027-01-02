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

Strati sottili: i `decal` usano `clayDecal` (piatti, spinti di pochi millimetri verso la camera), così
poster, tappeti e segnaletica non fanno più z-fighting con il muro o la strada sotto.

Dalle piante nuove (13 dicembre) stanno negli appartamenti anche il bagno completo, `letto-singolo`,
`tavolo-pranzo` e, nelle case più malmesse, la roba da garage: `banco-lavoro`, `scaffale`, `gomme`, `tanica`,
`materasso`, `divano-sfondato`.

Legenda: ✅ nella libreria · 🔁 esisteva nel codice, spostato nella libreria · ⏳ esiste ancora inline,
da spostare · 🆕 nuovo

## Modelli fatti in Blender

Ogni modello si può fare in Blender o in codice [deciso da Phil]. Quelli di Blender entrano nella libreria come gli altri:
`stampAsset`, `assetMesh` e la galleria non vedono la differenza.

**Roba di casa rifatta in Blender, povera e rattoppata** (ordine di Phil, 24 dicembre; stesse misure, colori e posti di
prima). `blender/casa/salotto.py`: `divano`, `poltrona`, `letto`, `letto-singolo`, `sedia`, `tavolo-pranzo`, `tavolino`,
`libreria` (quattro disposizioni, a caso), `parete-attrezzata`, `pianoforte`, `macchina-cucire`, `radiogrammofono`.
`blender/casa/ingresso.py`: `porta-appartamento`, `porta-interna`, `cassette-posta`, `contatori`, `lampadario`,
`lampada-soffitto`, `lampada-stelo`, `lampadina`, `lavandino`, `lavatrice`, `scaldabagno`, `stufa-ceramica`, `acquario`,
`tappeto`, `tappeto-parete`. Gli attrezzi comuni stanno in `blender/casa/povero.py`; si rifanno con
`blender -b --factory-startup --python blender/casa/rifai.py -- <salotto|ingresso> [id ...]`.

**Dal file al gioco, in tre passi:**

1. In Blender: File → Export → glTF 2.0, formato **glTF Binary (.glb)**, impostazioni normali. Il file va in
   `blender/<id>/<id>.glb`, accanto al suo `.blend`.
2. Una riga nel catalogo, per esempio in `client/src/assets/catalog/citta/esterni.ts`:

   ```ts
   { id: 'cestino', name: 'Cestino dei rifiuti', cat: 'strada', build: (k) => k.model('cestino') },
   ```

3. `npm run dev` e `/assets.html`: il modello è nella fila della sua categoria. Se si riesporta, basta ricaricare.

Per **rifare un modello che c'è già** si cambia solo il suo `build`. Si possono aggiungere pezzi in codice: per un lampione,
`k.model('lampione')` e poi la sua `k.light(…)`, perché le luci vere non si prendono dal file.

**Varianti:** un file per variante, `steccato-storto.glb`, e nel catalogo `variants: ['intero', 'storto']`. Se il file di una
variante manca si usa `steccato.glb`.

**Come si modella:**

- **Misure:** metri, origine a terra al centro. Davanti verso **+X**, alto verso +Z. Le persone fanno eccezione: vedi il
  pupazzo.
- **Colori sui vertici** o, per un pezzo tutto di un colore, il colore base del materiale. Le texture non si vedono: la
  plastilina la mette il gioco.
- **Forme tozze e un po' storte.** Le superfici grandi vanno suddivise un poco, perché il rumore della plastilina muove i
  vertici. Indicativamente [proposta]: 300 triangoli la roba piccola, 1500 i pezzi medi, 5000 gli edifici.

**Nomi degli oggetti.** Uno senza prefisso è plastilina normale. Il prefisso vale anche per gli oggetti imparentati sotto:

| Nome             | Cosa diventa                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| `col_corpo`      | scatola per gli urti, invisibile: un cubo, anche girato. **Senza, ci si passa attraverso**           |
| `luce_lampada`   | si vede acceso, ma non illumina intorno                                                              |
| `vetro_finestra` | vetro: trasparente sugli oggetti mobili, scuro su quelli fissi                                       |
| `piatto_macchia` | strato sottile appoggiato sopra altro: sporco, toppe, manifesti                                      |
| `colore_vernice` | prende il colore `vernice` scritto in `slots` nel catalogo; dal file tiene solo il chiaro e lo scuro |
| `pezzo_anta`     | si muove o si toglie da solo (`tags.anta`); l'origine dell'oggetto è il perno                        |
| `punto_banco`    | un oggetto vuoto: un punto con nome, per chi deve mettersi o appoggiare lì                           |

A un `col_…` girato non si applica la rotazione, altrimenti la scatola torna dritta.

Già fatti in Blender, dentro casa: `frigo`, `fornello`, `lavello`, `vasca`, `water`, `armadio` (14 dicembre).

Mobili da frugare, in Blender con le varianti `chiuso` e `aperto` (il comodino: `spento`, `acceso`, `spento-aperto`, `acceso-aperto`): `comodino`, `scrivania`, `valigia`, `toeletta`, `cassapanca`, `cassettiera`, `secretaire`, `credenza`, `mobile-tv`, `scarpiera`. Negli appartamenti non si cuociono: li disegna `items/drawers.ts`.

Come funziona: `client/src/assets/blender.ts` carica tutti i `.glb` all'avvio, `models.ts` li legge. Il pupazzo ha le ossa e il
suo caricatore, `pupazzo.ts`.

Nel gioco pubblicato i `.glb` non viaggiano uno per uno: `client/modelli.ts` (un plugin di Vite) li mette in 12 pacchetti
compressi (`modelli-N.pak`, 19 MB invece di 161: meshoptimizer, e numeri arrotondati di
un ottavo di millimetro; `server/test/modelli.test.ts` controlla che le forme restino uguali, `TUTTI=1` per guardarle
tutte), e `assets/modelFiles.ts` li apre. In sviluppo restano file sciolti e, se ne
cambia uno, la pagina si ricarica da sola. Non c'è niente da fare a mano: basta che il `.glb` stia in `blender/<cartella>/`.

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
| Lampadario di finto ottone, senza un paralume     | `lampadario`        | 🆕 (già negli appartamenti)      |
| Lampada a stelo                                   | `lampada-stelo`     | 🆕                               |
| Tavolo da pranzo                                  | `tavolo-pranzo`     | 🆕                               |
| Sedia di legno                                    | `sedia`             | 🆕                               |
| Pianoforte verticale                              | `pianoforte`        | 🆕                               |
| Orologio a pendolo                                | `orologio-pendolo`  | 🆕                               |
| Pianta in vaso (ficus)                            | `pianta`            | 🆕 (già negli appartamenti)      |
| Libreria                                          | `libreria`          | 🆕                               |

## Cucina

| Asset                                                                 | id                 | Stato |
| --------------------------------------------------------------------- | ------------------ | ----- |
| Frigo bombato                                                         | `frigo`            | 🔁    |
| Fornello a gas                                                        | `fornello`         | 🔁    |
| Bombola del gas                                                       | `bombola`          | 🆕    |
| Tavolo di cucina con gambe di metallo                                 | `tavolo-cucina`    | 🔁    |
| Sgabello                                                              | `sgabello`         | 🔁    |
| Barattolo di conserva                                                 | `barattolo`        | 🔁    |
| Lavello con mobile                                                    | `lavello`          | 🆕    |
| Pensile (chiuso, aperto: si fruga; Blender, `blender/casa/mobili.py`) | `pensile`          | 🆕    |
| Lampada da soffitto accesa                                            | `lampada-soffitto` | 🔁    |
| Bollitore                                                             | `bollitore`        | 🆕    |

## Camera

| Asset                                         | id                | Stato |
| --------------------------------------------- | ----------------- | ----- |
| Letto matrimoniale (variante: qualcuno dorme) | `letto`           | 🔁    |
| Letto singolo                                 | `letto-singolo`   | 🆕    |
| Comodino con abat-jour                        | `comodino`        | 🔁    |
| Armadio a due ante                            | `armadio`         | 🔁    |
| Porta interna chiusa (il bagno)               | `porta-interna`   | 🆕    |
| Pila di roba dell'accumulatore (alta / bassa) | `pila-roba`       | 🆕    |
| Cassettiera con specchio                      | `cassettiera`     | 🔁    |
| Macchina da cucire a pedale                   | `macchina-cucire` | 🔁    |
| Scrivania                                     | `scrivania`       | 🆕    |
| Valigia                                       | `valigia`         | 🆕    |

## Arredi sorteggiati (`catalog/casa/arredi.ts`, li piazza `world/apartments/furnish.ts`)

Tutti 🆕: `credenza`, `stufa-ceramica`, `radiogrammofono`, `secretaire`, `dondolo`, `acquario` (intero, rotto: si
spacca, lo disegna a parte `items/aquariums.ts`), `tavolo-tondo`, `ventilatore`,
`vaso-grande`, `damigiane`, `dispensa`, `cassetta-patate`, `cucina-economica`, `toeletta`, `cassapanca`, `paravento`,
`stendino`, `asse-stiro`, `panca-cucina`, `scaffale-conserve`, `tavolino-telefono`, `cesto-panni`, `etajere` (questi cinque in Blender, `blender/casa/mobili.py`), `culla` (un bambino, dodici aspetti in `k.n`: nove di solito, da 9 a 11 quello nero, raro; -1 vuota: la disegna a parte `items/cribs.ts`), `neonato` (il
bambino della culla fuori dalla culla, a pezzi per il ragdoll), `sedia-vestiti`, `mappamondo`, `scatoloni`, `portaombrelli`.

I dieci mobili nuovi, 🆕 in Blender (`blender/casa/mobili2.py`): `divano-letto`, `letto-castello`, `box-bambino`,
`scaffale-attrezzi` e, chiusi e aperti (si frugano), `scrivania-bambino`, `specchiera-ingresso`, `mobile-bar`,
`congelatore`, `banco-sgabuzzino`, `base-cucina`.

## Appesi ai muri (`catalog/casa/appesi.ts`)

Tutti 🆕: `quadro` (tre soggetti), `foto-famiglia`, `mensola-ricordi`, `specchio-parete`, `cucu`, `piatti-dipinti`,
`mensola-spezie` (Blender, chiusa e aperta: si fruga), `armadietto-bagno` (Blender), `icona-parete`, `calendario-casa`, `bici-appesa`, `telefono-muro` (intero, rotto) e `legatura`
(lo scotch attorno a chi è legato).

## Stanze a tema (`catalog/casa/tema.ts`, `blender/tema/tema.py`)

Tutti 🆕, dove vanno lo dice `world/apartments/temi.ts`: `banco-mosto`, `cassa-bottiglie` (distilleria, con
l'`alambicco`), `banco-piantine`, `vasca-pomodori` (orto), `banco-oscura`, `filo-foto` (camera oscura), `panca-pesi`,
`spalliera`, `manubri` (palestra), `banco-radio`, `mappa-antenne` (radioamatore), `gabbia-piccioni`, `sacchi-mangime`
(piccionaia), `batteria-musica`, `amplificatore`, `cartoni-uova` (sala prove).

## Posti chiusi e trappole cattive (`catalog/casa/colpi.ts`)

| Asset                                            | id           | Stato |
| ------------------------------------------------ | ------------ | ----- |
| Cassaforte col quadrante (chiusa, aperta)        | `cassaforte` | 🆕    |
| Baule della nonna col lucchetto (chiuso, aperto) | `baule`      | 🆕    |
| Vetrina (chiusa, aperta)                         | `vetrina`    | 🆕    |
| Tubi di rame (attaccati, smontati)               | `tubi`       | 🆕    |
| Mina (armata col LED, esplosa, disarmata)        | `mina`       | 🆕    |
| Tagliola per orsi (aperta, scattata)             | `tagliola`   | 🆕    |

## Le villette (`catalog/casa/villette.ts`)

Per i tre colpi delle villette (`docs/design.md`, «Le villette»). In Blender: `blender/villette/case.py` e `nuove.py` (le case), `annessi.py` (rimesse, muro, ponteggio),
`cantine.py`, `arredi.py`, `casa.py`, `soffitta.py`, `cortile.py`, `festa.py` e `blender/persona/gente_villette.py`. Solo i modelli: nel gioco le monta Davide.

| Asset                                                                          | id                                                                                  | Stato                                                                                          |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Casetta: veranda a vetri, scala a due rampe e soffitta, Blender                | `casetta`                                                                           | ✅ nel gioco                                                                                   |
| Casa con la soffitta abitata, scala e abbaino, Blender                         | `casa-soffitta`                                                                     | ✅ nel gioco                                                                                   |
| Serra dell'orto, di vetri vecchi e plastica, Blender                           | `serra`                                                                             | ✅ nel gioco                                                                                   |
| Casa di paese col portico di legno (la prispa), Blender                        | `casa-portico`                                                                      | ✅ alla 137 e a Navi V1                                                                        |
| Casa del funzionario, di mattoni rossi, Blender                                | `casa-funzionario`                                                                  | ✅ 141 e Navi V4                                                                               |
| Casa del vignaiolo, Blender                                                    | `casa-vignaiolo`                                                                    | ✅ 139 e Navi V2                                                                               |
| Casa da finire, Blender                                                        | `casa-cantiere`                                                                     | ✅ 138                                                                                         |
| Casa del meccanico, Blender                                                    | `casa-meccanico`                                                                    | ✅ 136                                                                                         |
| Officina di Ponchutov e auto nel muro sul retro, Blender                       | `officina-ponchutov`, `auto-schiantata`                                             | ✅ davanti al 136 (`world/city/ponchutov.ts`)                                                  |
| Ponchutov, il meccanico, Blender                                               | `ponchutov`                                                                         | ✅ gira per l'officina (`npc/ponchutov.ts`)                                                    |
| Lamiere saldate sull'auto della fuga, Blender                                  | `lamiere-fuga`                                                                      | ✅ nel colpo, se pagate (`vehicles/car/shell.ts`)                                              |
| Furgone della banda aggiustato, Blender (anche `-kit`, `-ruota`, `-volante`)   | `furgone-banda`                                                                     | ✅ modello; misure in `VAN_BODY` (`catalog/veicoli/furgone.ts`)                                |
| Garage e cantina di terra, Blender                                             | `garage-villa`, `beci`                                                              | ✅ rimesse delle case nuove (`game/annexes.ts`)                                                |
| Porte delle rimesse (garage, beci), Blender                                    | `anta-annesso`                                                                      | ✅ si scassinano                                                                               |
| Muro di cinta e cancello di ferro (chiuso, aperto), Blender                    | `muro-cinta`, `cancello-ferro`                                                      | ✅ dal funzionario                                                                             |
| Scala appoggiata, gazebo, Blender                                              | `scala-appoggiata`, `gazebo`                                                        | ✅ dal funzionario                                                                             |
| Ponteggio di tubi, Blender                                                     | `ponteggio`                                                                         | ✅ alla casa da finire                                                                         |
| Bottino: batteria, vino buono, motore, generatore, Blender                     | `bottino-batteria`, `bottino-vinoBuono`, `bottino-motoreAuto`, `bottino-generatore` | ✅ attorno alle case nuove                                                                     |
| Cantina di pietra e terra battuta, Blender                                     | `cantina-terra`                                                                     | ✅ sotto la casa, a parte dalla casa                                                           |
| Cantina del vino, con la volta di mattoni e le nicchie, Blender                | `cantina-volta`                                                                     | ✅ idem                                                                                        |
| Cantina a due stanze per la distilleria, Blender                               | `cantina-distilleria`                                                               | ✅ idem                                                                                        |
| Botte di vino sulla sella (grande, piccola), Blender                           | `botte`                                                                             | ✅ nelle cantine                                                                               |
| Torchio per l'uva, Blender                                                     | `torchio`                                                                           | ✅ cantina a volta                                                                             |
| Alambicco di rame col fornello e il barile, Blender                            | `alambicco`                                                                         | ✅ distilleria                                                                                 |
| Scaffale delle bottiglie di vino, Blender                                      | `portabottiglie`                                                                    | ✅ cantina a volta, distilleria                                                                |
| Trecce di granturco, aglio e peperoni appese, Blender                          | `trecce-appese`                                                                     | ✅ cucine, soffitte, cantina di terra                                                          |
| La dote: cassa coi tappeti piegati e i cuscini, Blender                        | `dote`                                                                              | ✅ stanza della stufa (non nelle case povere)                                                  |
| Telaio per i tappeti, con la panca, Blender                                    | `telaio`                                                                            | ✅ soffitta della casetta                                                                      |
| Passatoia tessuta a mano, Blender                                              | `tappeto-corsia`                                                                    | ✅ corridoi e stanze                                                                           |
| Latrina di assi col cuore, Blender                                             | `latrina`                                                                           | ✅ in tutti i cortili                                                                          |
| Catasta di legna sotto la tettoia, col ceppo, Blender                          | `catasta-legna`                                                                     | ✅ in tutti i cortili                                                                          |
| Aiuola coi fiori, bordata di mattoni, Blender                                  | `aiuola-fiori`                                                                      | ✅ davanti a tutte le case                                                                     |
| Forno di terra cruda del cortile, Blender                                      | `forno-cortile`                                                                     | ✅ casa col portico                                                                            |
| Bidone dell'acqua piovana, con l'annaffiatoio, Blender                         | `bidone-pioggia`                                                                    | ✅ casetta                                                                                     |
| Botola della cantina (chiusa, aperta), Blender                                 | `botola`                                                                            | ✅ nel gioco                                                                                   |
| Finestrella della cantina a filo dell'erba (chiusa, aperta), Blender           | `finestrella-cantina`                                                               | ✅ nel gioco                                                                                   |
| Stufa di mattoni col cassetto della cenere (chiusa, aperta coi soldi), Blender | `stufa-mattoni`                                                                     | ✅ nel gioco                                                                                   |
| Televisore del nonno (programma, fruscio, spento), Blender                     | `televisore-villetta`                                                               | ✅ nel gioco                                                                                   |
| Lettino dei bambini, Blender                                                   | `lettino`                                                                           | ✅ nel gioco                                                                                   |
| Damigiana (piena, vuota), Blender                                              | `damigiana`                                                                         | ✅ nel gioco                                                                                   |
| Scaffale della cantina: conserve, salami, cipolle, Blender                     | `scaffale-cantina`                                                                  | ✅ nel gioco                                                                                   |
| Steccato di assi (dritto, rotto), Blender                                      | `steccato-villetta`                                                                 | ✅ Blender, in gioco                                                                           |
| Cancello carraio col lucchetto (chiuso, aperto), Blender                       | `cancello-villetta`                                                                 | ✅ davanti alle villette (`game/villaGates.ts`)                                                |
| Capanno degli attrezzi con la branda (chiuso, aperto), Blender                 | `capanno`                                                                           | ✅ nel gioco                                                                                   |
| Pollaio col recinto di rete, Blender                                           | `pollaio`                                                                           | ✅ nel gioco                                                                                   |
| Gallina (bianca, rossa, nera), Blender                                         | `gallina`                                                                           | ✅ Blender, in gioco                                                                           |
| Cuccia con la catena, Blender                                                  | `cuccia`                                                                            | ✅ nel gioco                                                                                   |
| Cane da guardia (fermo, abbaia), Blender                                       | `cane-cortile`                                                                      | ⏸ non usato: in cortile c'è il `cane` degli appartamenti (Phil, 17 dicembre)                   |
| Motocoltivatore, Blender                                                       | `motocoltivatore`                                                                   | ✅ bottino in cortile (`bottino-motocoltivatore`, `villa.ts` yardSpots)                        |
| Moto col sidecar, Blender                                                      | `moto-sidecar`                                                                      | ✅ in un cortile e nel colpo in cinque (`blender/moto-sidecar/moto.py`, `vehicles/sidecar.ts`) |
| Tendone della festa (lampadine accese, spente), Blender                        | `tendone`                                                                           | ✅ nel gioco                                                                                   |
| Tavolata del matrimonio (apparecchiata, finita), Blender                       | `tavolata`                                                                          | ✅ nel gioco                                                                                   |
| Strumenti della banda (fisarmonica, tromba, tamburo), Blender                  | `strumenti-banda`                                                                   | ✅ Blender, in gioco                                                                           |
| Cuscino ricamato con le buste (pieno, vuoto), Blender                          | `cuscino-regalo`                                                                    | ✅ nel gioco                                                                                   |
| Maiale arrosto sul vassoio, Blender                                            | `maiale-arrosto`                                                                    | ✅ nel gioco                                                                                   |
| Padre in canottiera, Blender                                                   | `padre-villetta`                                                                    | ✅ nel gioco                                                                                   |
| Madre col fazzoletto e il grembiule, Blender                                   | `madre-villetta`                                                                    | ✅ nel gioco                                                                                   |
| Il figlio grande, Blender                                                      | `figlio-grande`                                                                     | ✅ nel gioco                                                                                   |
| Sposa e sposo, Blender                                                         | `sposa`, `sposo`                                                                    | ✅ nel gioco                                                                                   |
| Padrino e madrina col prosop, Blender                                          | `padrino`, `madrina`                                                                | ✅ nel gioco                                                                                   |
| Invitati (uomo, donna, vecchio), Blender                                       | `invitato`                                                                          | ✅ nel gioco                                                                                   |
| Musicisti (fisarmonica, tromba, tamburo), Blender                              | `musicista`                                                                         | ✅ nel gioco                                                                                   |
| Toppa ricucita nel materasso della nonna (chiuso, aperto), in codice           | `materasso-nonna`                                                                   | ✅ nel gioco                                                                                   |
| Scatola di latta dei bottoni (chiuso, aperto), in codice                       | `scatola-bottoni`                                                                   | ✅ nel gioco                                                                                   |
| Icona che copre il buco nel muro (chiuso, aperto), in codice                   | `icona-nascondiglio`                                                                | ✅ nel gioco                                                                                   |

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

**Rifatti in Blender** (17 dicembre, chiesto da Phil: «rifai tutto il garage bene con lo stesso stile»), con
`blender/garage/garage.py` e `fredkit.py`: `banco-garage`, `lavagna`, `bancone-negozio`, `merce`, `scaffalatura`,
`tavolo-carte`, `calendario`, `armadio-garage`, `carrello-attrezzi`, `compressore`, `cavi-parete`, `mucchio-rottami`, i pezzi
che si muovono (`ponte-auto`, `comando-ponte`, `serranda-garage`, `pulsantiera`, `interruttore`, `neon`, `lampadina-filo`)
e lo Zio Tolea (`zio-tolea`: stessa faccia, vestiti nuovi). Stessi id, ingombri, scatole d'urto, etichette e perni di
prima. Poi anche manifesti, intonaco e ragnatela, e lo sporco a pezzi (`sporco-chiazza`, `sporco-gomma`, `cartaccia`,
`sporco-colatura`, `sporco-macchia`): `sporco-pavimento`, `sporco-muro` e `strisce-officina` restano in codice e li
spargono col seme di ogni posto (`k.include` con `scale`). Sul bancone c'è **Persian**, il gatto persiano bianco dello
Zio Tolea (`gatto-persiano`, tag `testa` e `coda`; lo muove `garage/persian.ts`). Restano in codice la bacheca dei trofei
(si disegna dalle medaglie vinte) e la roba che sta anche in città e nelle case (gomme, tanica, divano, radio,
materasso, cassetta, tappeti).

| Asset                                                                                                                                                              | id                                                                               | Stato                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | ------------------------------ |
| Banco da lavoro con morsa                                                                                                                                          | `banco-lavoro`                                                                   | 🆕                             |
| Scaffale di metallo                                                                                                                                                | `scaffale`                                                                       | 🆕                             |
| Divano sfondato                                                                                                                                                    | `divano-sfondato`                                                                | 🆕                             |
| Pila di gomme                                                                                                                                                      | `gomme`                                                                          | 🆕                             |
| Tanica                                                                                                                                                             | `tanica`                                                                         | 🆕                             |
| Materasso                                                                                                                                                          | `materasso`                                                                      | 🆕                             |
| Radio                                                                                                                                                              | `radio`                                                                          | 🆕                             |
| Banco del garage con pannello attrezzi (deposito)                                                                                                                  | `banco-garage`                                                                   | 🔁                             |
| Lavagna grande con lampada                                                                                                                                         | `lavagna`                                                                        | 🔁                             |
| Bancone del ricettatore                                                                                                                                            | `bancone-negozio`                                                                | 🔁                             |
| Merce accatastata                                                                                                                                                  | `merce`                                                                          | 🔁                             |
| Scaffalatura con scatole                                                                                                                                           | `scaffalatura`                                                                   | 🔁 (prima era un blocco pieno) |
| La stash: bancali nel box (`1`), scaffale a due (`2`) e tre piani (`3`)                                                                                            | `scaffale-stash`                                                                 | 🆕                             |
| Tavolino con le carte                                                                                                                                              | `tavolo-carte`                                                                   | 🔁                             |
| Calendario e gagliardetto                                                                                                                                          | `calendario`                                                                     | 🔁                             |
| Ponte sollevatore a forbice (tag piano, forbice-a, forbice-b)                                                                                                      | `ponte-auto`                                                                     | 🆕                             |
| Colonnina dei comandi del ponte                                                                                                                                    | `comando-ponte`                                                                  | 🆕                             |
| Strisce gialle e nere per terra                                                                                                                                    | `strisce-officina`                                                               | 🆕                             |
| Carrello degli attrezzi                                                                                                                                            | `carrello-attrezzi`                                                              | 🆕                             |
| Compressore con pistola da verniciare                                                                                                                              | `compressore`                                                                    | 🆕                             |
| Saracinesca                                                                                                                                                        | `serranda-garage`                                                                | 🆕                             |
| Pulsantiera della saracinesca, interruttore della luce                                                                                                             | `pulsantiera`, `interruttore`                                                    | 🆕                             |
| Plafoniera col neon, lampadina appesa (tag acceso, spento)                                                                                                         | `neon`, `lampadina-filo`                                                         | 🆕                             |
| Cavi alla parete, intonaco caduto                                                                                                                                  | `cavi-parete`, `intonaco-scrostato`                                              | 🆕                             |
| Manifesti (varianti macchina, sole, mare, lotta)                                                                                                                   | `manifesto-garage`                                                               | 🆕                             |
| Sporco per terra (varianti chiazze, strisciate, cartacce)                                                                                                          | `sporco-pavimento`                                                               | 🆕                             |
| Sporco sui muri (varianti colature, muffa)                                                                                                                         | `sporco-muro`                                                                    | 🆕                             |
| Ragnatela, mucchio di rottami                                                                                                                                      | `ragnatela`, `mucchio-rottami`                                                   | 🆕                             |
| Macchie d'olio                                                                                                                                                     | `macchie-olio`                                                                   | 🔁                             |
| Armadio dei vestiti (anta aperta con giacche, colbacco, coppola e scarpe; specchio sull'anta chiusa)                                                               | `armadio-garage`                                                                 | 🆕                             |
| Rivoltella dell'Armato (in mano, canna -z; Blender, `blender/arsenale/`; tag tamburo, cane, grilletto; `catalog/oggetti/armi.ts`)                                  | `pistola`                                                                        | 🔁                             |
| Lampo dello sparo / vampa della doppietta / il grumo di tutto il fumo del gioco (`render/smoke.ts`)                                                                | `lampo-sparo`                                                                    | 🔁                             |
| Profumini dello specchietto, uno per variante (Blender, `blender/profumini/profumini.py`; `shared/src/fresheners.ts`; come dondolano: `vehicles/car/freshener.ts`) | `profumino`                                                                      | 🆕                             |
| Bacheca dei trofei della banda: sughero con una medaglia per achievement preso, di bronzo, argento o oro (`n`: un bit ciascuno)                                    | `bacheca-trofei`                                                                 | 🆕                             |
| Abbellimenti del garage: televisore gigante, insegna al neon «ГАРАЖ», lucine di Natale (`catalog/citta/lusso.ts`, `garage/luxury.ts`)                              | `televisore-grande`, `insegna-neon`, `lucine-natale`                             | 🆕                             |
| Abbellimenti che si muovono (`garage/decor/`): acquario col condominio sul fondo, pesci, bollicine e mangime, applique, cognac                                     | `acquario-garage`, `pesce-acquario`, `bollicina`, `luce-quadro`, `cognac-garage` | 🆕                             |
| Poster rovinato della Căpitana Zamă: puntina e nastro; il foglio lo disegna `garage/decor/poster.ts`                                                               | `poster-capitana`                                                                | 🆕                             |
| Ventilatore, cucù e pendola coi pezzi staccati (Blender, `blender/casa/lusso.py`)                                                                                  | `ventilatore-garage`, `cucu-garage`, `pendolo-garage`                            | 🆕                             |
| Biliardo usurato e giocato (Blender, `blender/biliardo/biliardo.py`): tavolo, palla (`n`: il numero), stecca, lampada, mira (`garage/billiards.ts`)                | `biliardo`, `palla-biliardo`, `stecca`, `lampada-biliardo`, `mira-biliardo`      | 🔁                             |
| Foglia secca o cartaccia che gira nel vento (un disegno solo a istanze, `render/litter.ts`)                                                                        | `foglia-vento`                                                                   | 🆕                             |
| Cocci di una botta in macchina: fari, frecce, stop, scaglie di vernice in tre forme, e la coppa (istanze, `vehicles/wreck.ts`; `blender/cocci-mezzi/`)             | `coccio-mezzo`                                                                   | 🆕                             |
| Bossolo e cartuccia, fori (intonaco: pistola e doppietta; legno; ferro), schegge, gocce d’acqua, scia                                                              | `bossolo`, `foro-colpo`, `scheggia`, `scia-colpo`                                | 🆕                             |
| Attrezzi da cintura, per l'inventario (varianti pinze, piede, chiave, salame, scotch, tagliavetro, stetoscopio; `catalog/oggetti/attrezzi.ts`)                     | `attrezzo`                                                                       | 🆕                             |
| Cintura stesa, vista dall'alto (n = posti)                                                                                                                         | `cintura-attrezzi`                                                               | 🆕                             |
| Doppietta a canne mozze (in mano, canne verso -z; tag canne che si aprono, cani; `catalog/oggetti/armi.ts`)                                                        | `doppietta`                                                                      | 🔁                             |
| Arsenale del garage aperto (Blender, `blender/arsenale/`): fucile d'assalto, scaffale con armi, rastrelliera, cassa (chiusa, aperta)                               | `fucile-militare`, `scaffale-armi`                                               | 🆕                             |
| Pistola a piombini, la scacciacani (Blender, `blender/cucina/cucina.py`): brunita, guance di bachelite, CO2 nel calcio                                             | `pistola-piombini`                                                               | 🆕                             |
|                                                                                                                                                                    | `rastrelliera-fucili`, `cassa-munizioni`                                         | 🆕                             |
| Prigozhin, il venditore d'armi: pelato, felpa marrone, ciabatte (Blender, `blender/persona/prigozhin.py`)                                                          | `venditore-armi`                                                                 | 🆕                             |
| Bandiera russa di stoffa appesa al muro (origine al muro, in basso al centro), Blender                                                                             | `bandiera-russa`                                                                 | 🆕                             |
| Il garage aperto dentro: pavimento, zoccolo e calce scrostata, trave, cornice del portone (Blender)                                                                | `garage-aperto`                                                                  | 🆕 Blender                     |

## Strada e cortile

| Asset                                                                                | id                                                             | Stato                            |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------- | -------------------------------- |
| Albero (tondo, pioppo, tiglio, betulla, salice, spoglio; a caso), Blender            | `albero`                                                       | ✅ rifatti il 23/12 (`verde.py`) |
| Cespuglio (tondo, spelacchiato, lillà, rosa canina; a caso), Blender                 | `cespuglio`                                                    | 🔁 Blender                       |
| Erba alta (tre ciuffi), canne del fosso (due ciuffi), Blender                        | `erba-alta`, `canne`                                           | 🆕 Blender                       |
| Steccato da 2 m (intero, storto, assi mancanti), Blender                             | `steccato`                                                     | 🆕 Blender                       |
| Cancello (pedonale, carraio, scardinato; tag `anta`), Blender                        | `cancello`                                                     | 🆕 Blender                       |
| Muro di cemento a pannelli (intero, scritto, rotto), Blender                         | `muro-cemento`                                                 | 🆕 Blender                       |
| Ponticello sul fosso (strada, passerella), Blender                                   | `ponticello`                                                   | 🆕 Blender                       |
| Tubi del riscaldamento (dritto, angolo, arco, rotto), Blender                        | `tubi-calore`                                                  | 🆕 Blender                       |
| Cordolo da 2 m (sano, rotto, interrato), Blender                                     | `cordolo`                                                      | ✅ Blender, in gioco             |
| Insegna del negozio col disegno (nove), Blender                                      | `insegna-negozio`                                              | 🆕 Blender                       |
| Serranda giù (sana, ammaccata, scritta), Blender                                     | `serranda-negozio`                                             | 🆕 Blender                       |
| Vetrina del negozio (piena, vuota, rotta), Blender                                   | `vetrina-negozio`                                              | 🆕 Blender                       |
| Panchina (sana, asse mancante, cemento, ribaltata), Blender                          | `panchina`                                                     | 🔁 Blender                       |
| Cassonetto (chiuso, aperto, bruciato, senza ruota; tag `coperchio`), Blender         | `cassonetto`                                                   | 🔁 Blender                       |
| Cestino (cemento, ferro col `secchio`, bruciato, traboccante), Blender               | `cestino`                                                      | 🆕 Blender                       |
| Lampione                                                                             | `lampione`                                                     | 🆕                               |
| Cabina del telefono (sana, senza cornetta, vetri rotti), Blender                     | `cabina-telefono`                                              | 🆕 Blender                       |
| Copertone dipinto con fiori                                                          | `copertone-fiori`                                              | 🆕                               |
| Cassetta di frutta (angurie, pomodori…)                                              | `cassetta-frutta`                                              | 🆕                               |
| Banco del mercato con tendone                                                        | `banco-mercato`                                                | 🆕                               |
| Siepe (potata, coi buchi; a caso, foglie col colore `foglie`), Blender               | `siepe`                                                        | 🔁 Blender                       |
| Lampione del viale (acceso, rotto, storto), Blender                                  | `lampione`                                                     | 🔁 Blender                       |
| Lampione da cortile (palla, cappello, spento, senza testa), Blender                  | `lampione-cortile`                                             | 🆕 Blender                       |
| Pali dei fili del filobus, Blender                                                   | `portale-filobus`                                              | 🔁 Blender                       |
| Chiosco (aperto, chiuso con le ante), Blender                                        | `chiosco`                                                      | 🔁 Blender                       |
| Fermata del filobus (mosaico, vetri rotti), Blender                                  | `fermata-filobus`                                              | 🔁 Blender                       |
| Piazzola dei cassonetti (muretto, rete), Blender                                     | `piazzola-rifiuti`                                             | 🆕 Blender, in città             |
| Mucchio di immondizia (sacchi, cartoni, misto), Blender                              | `mucchio-rifiuti`                                              | 🆕 Blender, in città             |
| Edicola (aperta, chiusa), Blender                                                    | `edicola`                                                      | 🆕 Blender, in città             |
| Colonna dei manifesti, Blender                                                       | `colonna-manifesti`                                            | 🆕 Blender, in città             |
| Semaforo (giallo acceso, spento e girato), Blender                                   | `semaforo`                                                     | 🆕 Blender, in città             |
| Scala crollata: rampa spaccata coi ferri e le macerie, Blender                       | `rampa-crollata`                                               | ✅ palazzi 18, 8, 15             |
| Scala crollata: barricata di rottami (intera, sfondata), Blender                     | `barricata-rottami`                                            | ✅ palazzi 18, 8, 15             |
| Scala crollata: cartello «ПРОХОДА НЕТ / Nu este trecere», Blender                    | `cartello-pericolo`                                            | ✅ palazzi 18, 8, 15             |
| Palazzo 19: scala a chiocciola (un piano), Blender                                   | `scala-chiocciola`                                             | 🆕 Blender, nel palazzo 19       |
| Palazzo 19: gabbia dell’ascensore, portale, soglia e guide (un piano), Blender       | `ascensore-vano`                                               | ✅ rifatto il 30 dicembre        |
| Palazzo 19: porta del piano a libro, vetro retinato, tasto e spie, Blender           | `ascensore-porta`                                              | ✅ rifatta il 30 dicembre        |
| Palazzo col ballatoio: una campata, la chiusura in fondo, il pilastro, Blender       | `ballatoio`, `ballatoio-testa`, `ballatoio-pilastro`           | ✅ rifatto il 30 dicembre        |
| Palazzo col ballatoio: muro di una campata, portale, tettoia, Blender                | `ballatoio-facciata`, `ballatoio-portale`, `ballatoio-tettoia` | ✅ palazzi 16, 14, 17            |
| Palazzo col ballatoio: torre della scala (terra, piano, cima), Blender               | `scala-esterna`                                                | ✅ rifatta il 30 dicembre        |
| Palazzo col ballatoio: facciata (piano, testata, tetto, tetto-testata), Blender      | `facciata-ballatoio`                                           | 🆕 non usata (vedi design.md)    |
| Palazzo 19: cabina con specchio, corrimano, pulsantiera, soffietto, Blender          | `ascensore-cabina`                                             | ✅ rifatta il 30 dicembre        |
| Palazzo 19: contrappeso dell’ascensore coi suoi cavi, Blender                        | `ascensore-contrappeso`                                        | ✅ nel palazzo 19                |
| Scala con la portinaia: guardiola a vetri (luce accesa, spenta), Blender             | `guardiola-portinaia`                                          | ✅ palazzi 10, 7, 2              |
| I vetri trasparenti della guardiola, da soli (`game/booths.ts`)                      | `guardiola-vetri`                                              | ✅ come sopra                    |
| Scala col pozzo: rampe, affaccio, cima, fondo, Blender                               | `scala-pozzo`                                                  | ✅ palazzi 9, 1, 5               |
| Scala passante: rampa, terra, ringhiera, cima, Blender                               | `scala-passante`                                               | ✅ palazzi 4, 3, 6               |
| Uscita sul retro della passante (aperta, chiusa), Blender                            | `uscita-retro`                                                 | ✅ palazzi 4, 3, 6               |
| Gabbia delle angurie, cisterna del kvas                                              | `gabbia-angurie`, `cisterna-kvas`                              | 🔁 (la cisterna ora è sdraiata)  |
| Altalena, castello con scivolo, sabbiera                                             | `altalena`, `castello-scivolo`, `sabbiera`                     | 🔁                               |
| Tavolo del domino, battitappeti, fili dei panni                                      | `tavolo-domino`, `battitappeti`, `stendipanni`                 | 🔁                               |
| Orto (girasoli, pomodori, steccato)                                                  | `orto`, `girasole`, `pianta-pomodori`                          | 🔁                               |
| Ringhiera, campana col gesso, sacco, tv rotta                                        | `ringhiera`, `campana`, `sacco-spazzatura`, `tv-rotta`         | 🔁                               |
| Piccionaia sui pali, pozzo col tetto, pergola con l'uva (`catalog/citta/cortili.ts`) | `piccionaia`, `pozzo`, `pergola`                               | 🆕                               |
| Cabina elettrica, box auto di lamiera (slot `lamiera`)                               | `cabina-elettrica`, `box-lamiera`                              | 🆕                               |
| Porta da calcio, canestro                                                            | `porta-calcio`, `canestro`                                     | 🆕                               |

## Negozi (`catalog/negozi/negozi.ts`)

Lo Sputnik, il minimarket sul viale (`world/city/market.ts`): guscio e pezzi sono fatti in Blender (`blender/<id>/`,
script in `blender/sputnik/sputnik.py`); la merce di scaffali e banchi (`scorta`) la dispone il codice. In più `frigo`,
`cassetta-frutta`, `gabbia-angurie`, `bicicletta`, `cassonetto` e `filipp-rotonov` (il cassiere). Scritte in cirillico.

| Asset                                                                                                                                                                                                                              | id                    | Stato |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ----- |
| Lo Sputnik: guscio di lamiera (fuori), dentro, chiuso di notte                                                                                                                                                                     | `sputnik`             | 🆕    |
| Insegna dello Sputnik: tabella rossa sopra la porta, «СПУТНИК» in bianco                                                                                                                                                           | `insegna-sputnik`     | 🆕    |
| Quello che si compra, sul bancone e in mano: alette, ala, acqua, acquamelone, fetta, vino, biscotti, biscotto, salame (Blender, `blender/spesa/spesa.py`; come si mangia: `characters/snack.ts`; sul bancone: `market/counter.ts`) | `spesa`               | 🆕    |
| Merce di scaffali e banchi frigo, 12 varianti (stesso script; il colore è lo slot `tinta`)                                                                                                                                         | `scorta`              | 🆕    |
| Vetrina col cartellone dipinto (carne, prodotti, gelati)                                                                                                                                                                           | `vetrina-sputnik`     | 🆕    |
| Porta del negozio: anta azzurra spalancata, pannelli bianchi, sopraluce                                                                                                                                                            | `porta-sputnik`       | 🆕    |
| Ringhiera di tubo rosso a zig-zag (variante: lunghezza in metri)                                                                                                                                                                   | `ringhiera-rossa`     | 🆕    |
| Banco frigo col vetro curvo e lo zoccolo rosso                                                                                                                                                                                     | `banco-frigo`         | 🆕    |
| Scaffale a muro rosso pieno di merce (alto, basso)                                                                                                                                                                                 | `scaffale-alimentari` | 🆕    |
| Bancone bianco della cassa, con bilancia e registratore                                                                                                                                                                            | `cassa-bilancia`      | 🆕    |
| Plafoniera quadrata accesa                                                                                                                                                                                                         | `plafoniera`          | 🆕    |
| Aiuola bordata di sassi imbiancati, con due vasi                                                                                                                                                                                   | `aiuola-sassi`        | 🆕    |

### Il negozio di vestiti (`catalog/negozi/vestiti.ts`)

«Видишь туфли — видишь деньги» sul viale: l'alimentari di prima riaperto con quattro soldi (ordine di Phil, 24 dicembre: troppo
elegante, rifatto povero). Lo monta `world/city/clothesShop.ts`; gli script sono in `blender/negozio-vestiti/`:
`negozio_vestiti.py` (guscio), `moda.py` (mobili, vestiti, scarpe), `insegna.py` (insegna e logo). Il codice sceglie solo le
stoffe (`colore_v0`…, con `rnd`) e fa sfarfallare il tubo `guasto` (`clothesFlicker`, dall'orologio del server).
Il vetro delle vetrine non si disegna: cotto nella città diventa nero e coprirebbe i manichini; lo chiude il collisore.

| Asset                                                                                                                   | id                  | Stato |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------- | ----- |
| Il negozio intero: guscio, interno, porta e neon (fuori, dentro, aperto, chiuso, guasto), la tenda del camerino (tenda) | `negozio-vestiti`   | 🔁    |
| Insegna di tre lamiere dipinte a mano, le due righe in cirillico e il logo                                              | `insegna-vestiti`   | 🔁    |
| Logo: scarpa a punta su una moneta d'oro, con la banconota dietro, dipinto sul fondo di una botte                       | `logo-vestiti`      | 🔁    |
| Vetrata di ferro con la grata: vetro crepato col nastro o sostituito dal compensato (crepa, toppa)                      | `vetrata-vestiti`   | 🔁    |
| Stender di tubi dell'acqua con nove capi al fil di ferro (lunghe, corte)                                                | `stender-vestiti`   | 🔁    |
| Manichini spaiati: senza testa e senza un braccio, busto da sarta, faccia a pennarello, testa di un altro               | `manichino`         | 🔁    |
| Scaffale di assi e mattoni con le scarpe, qualcuna spaiata (uomo, donna)                                                | `scaffale-scarpe`   | 🔁    |
| Specchio di un armadio sfasciato, macchiato e crepato                                                                   | `specchio-negozio`  | 🔁    |
| Banco: due banchi di scuola sui mattoni, tela cerata, pallottoliere                                                     | `banco-vestiti`     | 🔁    |
| Franciscu Conturv, il commesso (Blender, `blender/persona/persone.py`)                                                  | `franciscu-conturv` | ✅    |

## Palazzo

| Asset                                                                                                           | id                    | Stato |
| --------------------------------------------------------------------------------------------------------------- | --------------------- | ----- |
| Mosaico sul fianco cieco, 8×10 m (varianti `sole`, `onde`, `vite`)                                              | `mosaico`             | 🆕    |
| Balcone (vuoto, roba, veranda, veranda-legno, panni; Blender, `blender/citta/palazzo.py`)                       | `balcone`             | 🔁    |
| Balcone in cui si esce davvero: ringhiera coi pannelli, anta, barattoli o bacinella, panni (aperto, chiuso)     | `balcone-agibile`     | 🆕    |
| Sigilli della milizia: nastri in croce e foglio col timbro                                                      | `sigilli`             | 🆕    |
| Stemma moldavo dipinto sulla facciata della banda, coi due faretti (Blender, `blender/palazzo-11/stemma.py`)    | `stemma-moldavo`      | 🆕    |
| Palazzo 11: muri, fianchi e tetto (cortile, viale, fianchi, tetto; Blender, `blender/palazzo-11/palazzo_11.py`) | `palazzo-11`          | 🆕    |
| Palazzo 11: telaio di una finestra, nove varianti (Blender; il vetro lo fa `base.ts`)                           | `palazzo-11-finestra` | 🆕    |
| Palazzo 11: balcone chiuso a modo suo, otto varianti (Blender)                                                  | `palazzo-11-balcone`  | 🆕    |
| Palazzo 11: portone con la tettoia storta e il citofono rotto (Blender)                                         | `palazzo-11-portone`  | 🆕    |
| Palazzo 11: il numero su una lamiera (Blender)                                                                  | `palazzo-11-targa`    | 🆕    |
| Palazzo 11: il numero sul tetto, coi neon recuperati (Blender)                                                  | `palazzo-11-insegna`  | 🆕    |
| Portone con pensilina, gradini, citofono e avvisi (Blender)                                                     | `portone`             | 🔁    |
| Saracinesca del box                                                                                             | `saracinesca`         | 🔁    |
| Antenna (Blender)                                                                                               | `antenna`             | 🔁    |
| Cornice della finestra: cornice, tende, vasi, cartone, grata (Blender; il vetro lo fa `building.ts`)            | `finestra-palazzo`    | 🆕    |
| Grondaia, un pezzo per piano: tratto, fondo, cima (Blender)                                                     | `pluviale`            | 🆕    |
| Tubo giallo del gas, un metro: tratto, salita col contatore (Blender)                                           | `tubo-gas`            | 🆕    |
| Lampadina nuda                                                                                                  | `lampadina`           | 🔁    |
| Porta d'appartamento (legno, imbottita, blindata)                                                               | `porta-appartamento`  | 🔁    |
| Targa col numero del palazzo (n = numero)                                                                       | `numero-palazzo`      | 🆕    |
| Insegna accesa sul tetto col numero (n = numero)                                                                | `insegna-tetto`       | 🆕    |
| Numero dell'interno sopra la porta (n = numero)                                                                 | `numero-interno`      | 🆕    |

Le cifre a blocchetti (anche quelle del quadro della macchina) stanno in `client/src/assets/digits.ts`.

Muri, finestre, viali, marciapiedi e strisce restano generazione della città (`world/city/city.ts`, `world/city/stairwell.ts`).

## Veicoli

| Asset                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | id                                                                                       | Stato                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------- |
| Berlina squadrata anni 70 (parcheggiata, in strada, della banda): in `catalog/veicoli/berlina.ts`. Passaruota tondi, paraurti cromati, quattro fari tondi, interni completi; tag `leva` (cambio), `pedale-frizione/freno/gas`, `ago-giri`, `ago-vel`, `marcia-R/N/1..4` (fondo scala in `DIAL`, posto del volante in `STEERING`; nomi in `SEDAN_PARTS`), `vetro-0..3`, `manovella-N`, `radio-luce`, `baule`, `cofano` (della banda: si apre, sotto il vano motore e l'anchor `motore`), `fari`, `stop`, `luci` | `berlina`                                                                                | 🔁 rifatta da zero (12 dicembre) |
| Ruggine, ammaccature, portiera rossa e fanale col nastro della berlina della banda, sopra la carrozzeria pulita (tag `cofano` e `baule` coi perni della berlina)                                                                                                                                                                                                                                                                                                                                               | `berlina-scassata`                                                                       | 🆕 14 dicembre                   |
| Materasso legato sul tetto con le cinghie (si toglie in officina)                                                                                                                                                                                                                                                                                                                                                                                                                                              | `materasso-tetto`                                                                        | 🆕 14 dicembre                   |
| Motore della berlina, nel vano (varianti `serie` sporco, `rifatto`, `elaborato`, `grosso` coi due carburatori)                                                                                                                                                                                                                                                                                                                                                                                                 | `motore`                                                                                 | 🆕 14 dicembre                   |
| Molla della sospensione (alta 1, si scala)                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `molla`                                                                                  | 🆕                               |
| Braccetto della sospensione (lungo 1 su +z)                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `braccetto`                                                                              | 🆕                               |
| Ruota: gomma con tasselli, cerchio di lamiera coi fori, coppa cromata; il lato +z guarda fuori                                                                                                                                                                                                                                                                                                                                                                                                                 | `ruota`                                                                                  | 🔁 rifatta da zero               |
| Volante: corona, due razze cromate forate, clacson, tampone, segno rosso in alto; gira attorno a x                                                                                                                                                                                                                                                                                                                                                                                                             | `volante`                                                                                | 🔁 rifatto (12 dicembre)         |
| Marmitta della berlina, dall'anchor `scarico` verso il dietro (varianti `serie`, `bucata` col nastro, `sportiva`, `doppia`)                                                                                                                                                                                                                                                                                                                                                                                    | `marmitta`                                                                               | 🆕 14 dicembre                   |
| Pezzi della scocca della berlina, in tinta: `spoiler` (tag `baule`), `minigonne`, `paraurti` sportivo e `paraurti-dietro` (al posto di quelli cromati), `presa` d'aria (tag `cofano`)                                                                                                                                                                                                                                                                                                                          | `pezzo-scocca`                                                                           | 🆕 14 dicembre                   |
| Motorino di Fred, scooter anni 90 rosso sbiadito, in Blender (`blender/citta/motorino.py`): dietro il portapacchi con l'asse di legno (`MOPED.rack`), davanti la cassetta del latte; tag `sterzo` e `ruota-post`; misure in `MOPED`                                                                                                                                                                                                                                                                            | `motorino`                                                                               | 🔁 rifatto 22 dicembre           |
| Motore 70cc da corsa con marmitta a espansione (marca inventata), in Blender (`blender/citta/motorino.py`): montato sul motorino al posto di quello di serie (tag `motore`, `MOPED.engine`) e in mostra da Prigozhin                                                                                                                                                                                                                                                                                           | `motore-70`                                                                              | 🆕 22 dicembre                   |
| Tratto di elastico lungo 1 per legare la roba sul portapacchi: i giri li fa `vehicles/moped.ts`                                                                                                                                                                                                                                                                                                                                                                                                                | `cinghia-motorino`                                                                       | 🆕 22 dicembre                   |
| **Della banda, fatti in Blender** (`blender/<id>/`, file di lavoro unico `blender/berlina/berlina.blend`): berlina variante `banda` (`berlina-banda.glb`), `berlina-scassata`, `materasso-tetto`, `motore`, `marmitta`, `pezzo-scocca`. Le auto del quartiere, ruote, molle, braccetto e volante restano in codice                                                                                                                                                                                             | —                                                                                        | 🆕 14 dicembre, Blender          |
| Il sotto dei mezzi (pianale, cambio, ponte, serbatoio, scarico): script `blender/sotto-mezzi/sotto.py`; ogni mezzo lo mette da sé insieme alla scocca                                                                                                                                                                                                                                                                                                                                                          | `sotto-mezzi` (berlina, fuga, furgone, van-armi, pullmino, fuoristrada, filobus, strada) | 🆕 31 dicembre, Blender          |
| Fuoristrada della milizia: muso piatto, parafanghi staccati, cabina alta, ruota di scorta dietro, barra coi lampeggianti (tag `lampA` / `lampB`)                                                                                                                                                                                                                                                                                                                                                               | `fuoristrada-milizia`                                                                    | 🔁 rifatto da zero               |
| Filobus crema e blu, tre porte a destra, dentro coi sedili (Blender, `blender/citta/filobus.py`; n = corsia, le aste ai fili le fa il codice)                                                                                                                                                                                                                                                                                                                                                                  | `filobus`                                                                                | 🔁                               |
| Bicicletta                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `bicicletta`                                                                             | 🆕                               |

## Navi, la città sull'acqua (`catalog/citta/navi.ts`)

Tutti in Blender (17 dicembre, fred): le navi in `blender/navi/flotta.py` (rifatte da zero il 30 dicembre, cogli attrezzi di `cantiere.py`), scaletta e rete in `navi.py`, il molo e le barche in `blender/navi/molo.py`,
la roba di bordo in `blender/navi/roba.py`, le persone in `blender/persona/gente_navi.py`. Navi e barche hanno
l'origine al pelo dell'acqua e la prua a +x. Dal 18 dicembre il porto, il ponte levatoio e le barche sono nel gioco
(`client/src/world/navi/`), e di notte ci si ruba (`docs/porto.md`): tutte e cinque le navi e la torre.

| Asset                                                                                                                                                                                                                               | id                                                                                                 | Stato                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------- |
| Chiatta 26 × 7 «Prut 14»: stiva divisa da una paratia, mezza sotto il telone, scala a poppa e scaletta a prua, casse per nascondersi; casetta a poppa (pezzo `porta`; pezzo `roba` = gli interni, che le chiatte di sfondo saltano) | `chiatta`                                                                                          | ✅ rifatto da zero il 30 dicembre |
| Rimorchiatore 14 × 5 «Ursul»: cabina con due porte, timoneria a vetri di sopra, fumaiolo, gancio da traino                                                                                                                          | `rimorchiatore`                                                                                    | ✅ rifatto da zero il 30 dicembre |
| Battello dei passeggeri 28 × 6,5 «Floarea»: salone con biglietteria, panche e bar, porta a poppa e a prua; ponte di sopra con la timoneria                                                                                          | `battello`                                                                                         | ✅ rifatto da zero il 30 dicembre |
| Nave da crociera 50 × 10 «Steaua Nistrului»: corridoio con 14 cabine tutte diverse, ufficio del commissario, cambusa con la porta sul lago; salone ristorante, plancia, scialuppe                                                   | `nave-crociera`                                                                                    | ✅ rifatto da zero il 30 dicembre |
| Passerella dal bordo della nave al molo (varianti `nave`, `rimorchiatore`, `chiatta`, `battello`, `pontone`)                                                                                                                        | `passerella-molo`                                                                                  | ✅ rifatto da zero il 30 dicembre |
| Pontone 12 × 8 con la baracca di lamiera ondulata (pezzo `porta`), le reti, i fuoribordo e la barca capovolta                                                                                                                       | `pontone`                                                                                          | ✅ rifatto da zero il 30 dicembre |
| Scaletta di ferro e rete da carico appese al fianco, per risalire dall'acqua                                                                                                                                                        | `scaletta-bordo`, `rete-bordo`                                                                     | ✅ a Navi                         |
| Passerella fra le navi (pezzo `passerella`; varianti `giu`, `alzata`) e argano a mano (pezzo `manovella`)                                                                                                                           | `passerella`, `argano`                                                                             | ✅ a Navi                         |
| Ponte levatoio di ferro, campata di 18 (pezzo `ponte`; varianti `giu`, `su`), e la garitta del guardiano (pezzi `porta`, `leva`)                                                                                                    | `ponte-levatoio`, `garitta-ponte`                                                                  | ✅ a Navi                         |
| Torre del capitano del porto: ufficio col posto della cassaforte, scala fuori, faro che gira (pezzo `faro`; varianti `acceso`, `spento`)                                                                                            | `torre-capitano`                                                                                   | ✅ a Navi                         |
| Magazzino di mattoni del molo con la serranda (pezzo `serranda`) e la porticina (varianti `chiuso`, `aperto`)                                                                                                                       | `magazzino-molo`                                                                                   | ✅ a Navi                         |
| Pontile di legno sui pali, la barca a remi (pezzi `remo_s`, `remo_d`) e la barca col fuoribordo                                                                                                                                     | `pontile`, `barca-remi`, `barca-motore`                                                            | ✅ a Navi                         |
| Lancia della guardia del porto col faro sul tetto (pezzo `faro`; varianti `faro-acceso`, `faro-spento`)                                                                                                                             | `lancia-guardia`                                                                                   | ✅ a Navi                         |
| Sirena di bordo a manovella (pezzo `manovella`) e un pezzo d'acqua del fiume 20 × 20 che si ripete                                                                                                                                  | `sirena`, `acqua-fiume`                                                                            | ✅ a Navi                         |
| Roba di bordo da rubare: oblò, campana, bussola, ruota del timone, motore fuoribordo sul cavalletto                                                                                                                                 | `oblo`, `campana-bordo`, `bussola`, `timone`, `motore-fuoribordo`                                  | ✅ a Navi                         |
| Contrabbando: cassa di sigarette e cassa di vodka (varianti `chiusa`, `aperta`), casse sotto il telone (`coperto`, `scoperto`), caviale (`vasetto`, `latta`), storione affumicato                                                   | `cassa-sigarette`, `cassa-vodka`, `telone-contrabbando`, `caviale`, `storione`                     | ✅ a Navi                         |
| Ancora, salvagente, rete da pesca                                                                                                                                                                                                   | `ancora`, `salvagente`, `rete-pesca`                                                               | ✅ a Navi                         |
| Persone: barcaiolo, pescatore, vecchio marinaio, capitano del porto, guardia del porto, guardiano del ponte (guardano -z)                                                                                                           | `barcaiolo`, `pescatore`, `vecchio-marinaio`, `capitano-porto`, `guardia-porto`, `guardiano-ponte` | ✅ a Navi                         |

## Navi nel gioco: i pezzi fatti in codice (`catalog/navi/porto.ts`)

Davide, 18 dicembre: quello che mancava per montare Navi sul lago (`client/src/world/navi/`). Origine a filo della
strada.

| Asset                                                                                              | id              | Stato                |
| -------------------------------------------------------------------------------------------------- | --------------- | -------------------- |
| Campata di cemento del ponte sul lago, 23,5 × 17, con la ringhiera e la pila che scende nell'acqua | `ponte-campata` | Blender, 26 dicembre |
| Banchina di pietra del porto, un pezzo da 10 m: muro nell'acqua, bordo di pietre, copertoni appesi | `banchina`      | Blender, 26 dicembre |
| Bitta di ghisa del molo                                                                            | `bitta`         | Blender, 26 dicembre |
| Cartello blu all'ingresso col nome della città, «NAVI»                                             | `cartello-navi` | Blender, 26 dicembre |

## Navi, l'ufficio NAVI (`catalog/navi/ufficio.ts`)

La sede della squadra di videogiocatori a Navi (`world/navi/ufficio.ts`), fatta in codice. Logo e manifesti sono
nostri: niente marchi, colori o caratteri di squadre o giochi veri.

| Cosa                                                                                                                       | id                              | Stato                |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | -------------------- |
| Insegna dell'ufficio: tabella blu scuro col bordo arancio, l'ancora e NAVI a lettere accese                                | `insegna-ufficio-navi`          | Blender, 26 dicembre |
| Computer degli anni 90: torre beige col dischetto, il CD e la spia del turbo                                               | `pc-anni90`                     | Blender, 26 dicembre |
| Postazione degli anni 90: scrivania grigia, monitor a tubo col desktop acceso, tastiera beige, mouse a pallina, posacenere | `postazione-computer`           | Blender, 26 dicembre |
| Sedia da ufficio di stoffa con le rotelle (slot `stoffa`)                                                                  | `sedia-ufficio`                 | Blender, 26 dicembre |
| Manifesto da sparatutto tattico (mirino, bomba, squadra, pianta, classifica)                                               | `manifesto-tattico`             | Blender, 26 dicembre |
| Scrivania dell'ufficio col monitor a tubo, fogli, telefono, raccoglitori                                                   | `scrivania-ufficio`             | Blender, 26 dicembre |
| Schedario di metallo a quattro cassetti                                                                                    | `schedario`                     | Blender, 26 dicembre |
| Distributore di bibite col frontale acceso                                                                                 | `distributore-bibite`           | Blender, 26 dicembre |
| Bancone della sala break: lavello con le tazze, macchinetta del caffè, microonde                                           | `bancone-break`                 | Blender, 26 dicembre |
| Cartoni della pizza (pila, aperto)                                                                                         | `cartoni-pizza`                 | Blender, 26 dicembre |
| Lattine e cartacce sparse per terra                                                                                        | `lattine-sparse`                | Blender, 26 dicembre |
| Groviglio di cavi e ciabatte per terra                                                                                     | `groviglio-cavi`                | Blender, 26 dicembre |
| Armadio dei server con le lucine                                                                                           | `armadio-server`                | Blender, 26 dicembre |
| Lavagna bianca con la tattica scarabocchiata                                                                               | `lavagna-tattica`               | Blender, 26 dicembre |
| Mensola con le coppe dei tornei                                                                                            | `mensola-coppe`                 | Blender, 26 dicembre |
| Impiegato con le cuffie e il microfono, coi baffi o senza (`blender/gente/`; n = altezza del sedile, −1 in piedi)          | `impiegato-navi`                | 🆕 19 dicembre       |
| Guardia dell'ufficio in divisa blu, berretto con la visiera, distintivo e fondina                                          | `guardia-navi`                  | 🆕 19 dicembre       |
| Bancone della reception: pannello blu con l'ancora, ripiano alto, monitor, telefono, campanello, registro                  | `bancone-reception`             | Blender, 26 dicembre |
| Telefono da scrivania beige coi tasti e il filo a ricciolo                                                                 | `telefono-scrivania`            | Blender, 26 dicembre |
| Anta della porta a vetri dell'ingresso, telaio scuro e maniglione (si apre e si chiude da `npc/office.ts`)                 | `porta-vetri`                   | Blender, 26 dicembre |
| Bottino dell'ufficio NAVI: banco di RAM verde coi chip, server da armadio con le lucine                                    | `bottino-ram`, `bottino-server` | 🆕 19 dicembre       |

## Navi, i confini (`catalog/navi/confini.ts`)

Davide, 18 dicembre: i pezzi che chiudono i bordi della città, perché chi gioca non salga sulle colline intorno.

| Asset                                                                        | id                  | Stato                |
| ---------------------------------------------------------------------------- | ------------------- | -------------------- |
| Transenna della milizia a strisce bianche e rosse, 2,4 m                     | `transenna-milizia` | Blender, 26 dicembre |
| Barriera di cemento tipo jersey, 3 m, sbeccata                               | `new-jersey`        | Blender, 26 dicembre |
| Sbarra abbassata del posto di blocco, 6,5 m, col contrappeso e il cavalletto | `sbarra-blocco`     | Blender, 26 dicembre |
| Garitta della milizia, 2,4 × 2,4, finestre su tre lati e lampeggiante spento | `garitta-milizia`   | Blender, 26 dicembre |
| Recinzione di rete col filo spinato, un pezzo da 4 m (palo a z = -2)         | `recinzione-rete`   | Blender, 26 dicembre |
| Container da nave 6,1 × 2,44 × 2,6: `rosso`, `blu`, `verde`, `ruggine`       | `container`         | Blender, 26 dicembre |
| Cartello rotondo dell'alt, «STOP»                                            | `cartello-alt`      | Blender, 26 dicembre |
| Cumulo di terra e macerie di cantiere, 5 × 4, alto 1,6                       | `cumulo-macerie`    | Blender, 26 dicembre |

## La città principale, rifatta (22 dicembre)

Phil: arredo come a Navi e in Blender i modelli che erano scatole in codice. Script in `blender/citta/`, posti in
`client/src/world/city/quartiere-ovest.ts` e `quartiere-est.ts` (i rettangoli `KEPT_…` tengono lontani alberi e cespugli).

**Rifatti con lo stesso id:** `altalena` (tag `dondolo`: catene e sedile, li muove `npc/life.ts`), `castello-scivolo`,
`sabbiera`, `tavolo-domino`, `battitappeti`, `stendipanni`, `campana`, `copertone-fiori`, `orto`, `girasole`,
`pianta-pomodori`, `ringhiera` (`cortili_giochi.py`) · `banco-mercato`, `gabbia-angurie`, `cisterna-kvas`,
`cassetta-frutta`, `sacco-spazzatura`, `tv-rotta`, `saracinesca`, `divano-sfondato`, `gomme`, `tanica`
(`mercato_strada.py`) · `piccionaia`, `pozzo`, `pergola`, `cabina-elettrica`, `box-lamiera`, `porta-calcio`, `canestro`
(`strutture.py`) · `bicicletta`, `fuoristrada-milizia` (`veicoli_citta.py`).

| Modello nuovo                                                                    | Id                                                                     | Catalogo                  |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------- |
| Panno steso (lenzuolo, camicia, pantaloni, canottiera)                           | `panno-steso`                                                          | `citta/citta.ts`          |
| Bilancia a colonna, carretto a mano, cassette vuote, vestiti stesi a terra       | `bilancia-colonna`, `carretto-mano`, `cassette-vuote`, `vestiti-terra` | `citta/mercato.ts`        |
| Tettoia delle nonne davanti ai portoni                                           | `tettoia-nonne`                                                        | `citta/quartiereOvest.ts` |
| Aiuola di copertoni, cigno di copertone, orso di cemento con la fisarmonica      | `aiuola-copertoni`, `cigno-copertone`, `orso-cemento`                  | `citta/quartiereOvest.ts` |
| Tavolo da ping-pong di cemento, sbarre, voliera, griglia nel bidone              | `tavolo-pingpong`, `sbarre-ginnastica`, `voliera`, `griglia-bidone`    | `citta/quartiereOvest.ts` |
| Macchina sotto il telo (colore `telo`)                                           | `auto-telo`                                                            | `citta/quartiereOvest.ts` |
| Busto del poeta, pennoni con le bandiere                                         | `busto-poeta`, `pennoni`                                               | `citta/quartiereEst.ts`   |
| Cantiere: gru, baracca, materiali (`tubi`, `bobina`)                             | `gru-cantiere`, `baracca-cantiere`, `materiali-cantiere`               | `citta/quartiereEst.ts`   |
| Autobus diventato baracca, macchina senza ruote sui mattoni                      | `autobus-baracca`, `macchina-mattoni`                                  | `citta/quartiereEst.ts`   |
| Tribunetta e attrezzi ginnici della scuola                                       | `tribunetta`, `attrezzi-ginnici`                                       | `citta/quartiereEst.ts`   |
| Campana di bronzo di Navi (prima c'era per sbaglio `campana`, il gioco di gesso) | `campana-bronzo`                                                       | `navi/arredo.ts`          |

**Rifatti anche:** `siepe` e `cespuglio` (`verde.py`; si vedono pure a Navi). **Verde e suolo** (`citta/verde.ts`, li mette
`world/city/suolo.ts`): `pioppo-viale`, `noce`, `ciuffo-erba`, `fiori-campo`, `foglie-secche`, `cartacce`, `tombino`. Dal 23 dicembre lì ci sono anche i sei alberi dei prati (`albero`); l'erba bassa attorno a chi
gioca non è un modello: la fa `world/city/prato.ts`, 28 m a qualità alta, 16 a media, niente a bassa.

**Pezzi degli edifici che non sono palazzi** (`citta/edifici.ts`, script `edifici.py`, li monta `world/city/small.ts`):
`finestra-telaio`, `porta-edificio`, `tettoia-lamiera`, `condizionatore`, `tenda-negozio`, `scala-pioli`, `locandine`,
`colonna-cultura`, `frontone-cultura`, `scalinata-cultura`, `portone-cultura`, `ingresso-scuola`, `attico-scuola`,
`sfiato-tetto`, `scritta-tetto`, `ciminiera`, `mucchio-carbone`, `murale-asilo`, `tetto-sfondato`, `ferri-cantiere`,
`cassero-pilastro`, `betoniera`, `pila-cantiere`, `muro-grezzo`.

## Navi, l'arredo (`catalog/navi/arredo.ts`)

Phil, 22 dicembre: diciotto modelli in Blender (`blender/navi/arredo.py`) per riempire Navi. Li mette
`client/src/world/navi/arredo.ts`. Davanti +x, origine a terra.

| Modello                                                                           | Id                                 | Stato          |
| --------------------------------------------------------------------------------- | ---------------------------------- | -------------- |
| Monumento all'operaio del vino, sul piedistallo a gradini                         | `monumento-operaio`                | 🆕 22 dicembre |
| Fontana a due coppe col grappolo in cima                                          | `fontana-navi`                     | 🆕 22 dicembre |
| Lampione di ghisa a tre globi, acceso                                             | `lampione-piazza`                  | 🆕 22 dicembre |
| Chiosco del vino dentro una botte, col banco e la tenda                           | `chiosco-botte`                    | 🆕 22 dicembre |
| Tavolino con l'ombrellone e tre sgabelli                                          | `tavolino-ombrellone`              | 🆕 22 dicembre |
| Aiuola di rose (4 × 1,6) e fioriera di cemento a coppa                            | `aiuola-rose`, `fioriera-cemento`  | 🆕 22 dicembre |
| Balaustra del lungolago, tre metri lungo z                                        | `balaustra`                        | 🆕 22 dicembre |
| Stele all'ingresso col nome della città e il 1957                                 | `stele-navi`                       | 🆕 22 dicembre |
| Gru a portale, il braccio verso +x; ci si passa sotto                             | `gru-porto`                        | 🆕 22 dicembre |
| Merce sulla banchina (varianti `casse`, `botti`, `sacchi`, `bancali`)             | `merce-porto`                      | 🆕 22 dicembre |
| Reti da pesca stese fra tre pali, col cesto                                       | `reti-stese`                       | 🆕 22 dicembre |
| Razzo dei giardinetti con lo scivolo (verso −x) e giostra girevole                | `razzo-giochi`, `giostra-girevole` | 🆕 22 dicembre |
| Rastrelliera con quattro biciclette                                               | `biciclette`                       | 🆕 22 dicembre |
| Bacheca coi manifesti, col tettuccio                                              | `bacheca-manifesti`                | 🆕 22 dicembre |
| Staccionata bassa, due metri (varianti `dritta`, `cancelletto`; colore `vernice`) | `staccionata-bassa`                | 🆕 22 dicembre |
| Pullmino del combinat, bianco con la fascia color vino                            | `pullmino-fabbrica`                | 🆕 22 dicembre |

## Navi, gli edifici della cartina (`catalog/navi/citta.ts`)

Phil, 21 dicembre: gli edifici di `docs/mappa/navi/README.md` e i pezzi della collina, fatti in codice. Solo da fuori.

| Asset                                                                        | id                                                                                   | Stato                                     |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------- |
| Municipio, tre piani: colonne, gradinata, orologio, bandiera                 | `municipio-navi`                                                                     | 🆕 21 dicembre                            |
| Banca: portico a quattro colonne, leoni, inferriate; dietro porta e serranda | `banca-navi` (Blender)                                                               | 🆕 rifatta il 24 dicembre                 |
| Mercato coperto: tettoia aperta, dodici banchi coi teloni, bilancia          | `mercato-navi`                                                                       | 🆕 21 dicembre                            |
| Banco del mercato: telone di notte, sei merci di giorno                      | `banco-piata`                                                                        | 🆕 23 dicembre                            |
| Ante delle porte di municipio, chiesa e baracca della cassa                  | `anta-navi`                                                                          | 🆕 23 dicembre                            |
| Iconostasi, candelabro, leggio, altare, banco delle candele                  | `iconostasi`, `candelabro-chiesa`, `leggio-chiesa`, `altare-chiesa`, `banco-candele` | 🆕 23 dicembre, `blender/navi/interni.py` |
| Scrivania e ritratto del sindaco                                             | `scrivania-sindaco`, `ritratto-sindaco`                                              | 🆕 23 dicembre, `blender/navi/interni.py` |
| Bottino: candeliere d'argento, calice, timbri, cassetta dei soldi            | `bottino-candeliere`, `bottino-calice`, `bottino-timbri`, `bottino-cassettaSoldi`    | 🆕 23 dicembre, `blender/navi/interni.py` |
| Stazione della milizia: insegna accesa, antenna, inferriate                  | `milizia-navi`                                                                       | 🆕 21 dicembre                            |
| Posta, un piano, con la buca delle lettere                                   | `posta-navi`                                                                         | 🆕 21 dicembre                            |
| Mensa della fabbrica: vetrate e comignoli                                    | `mensa-navi`                                                                         | 🆕 21 dicembre                            |
| Circolo della fabbrica: portico, mosaico, stella                             | `circolo-navi`                                                                       | 🆕 21 dicembre                            |
| Scuola, tre piani, con la campanella                                         | `scuola-navi`                                                                        | 🆕 21 dicembre                            |
| Distributore: pensilina, due pompe, gabbiotto                                | `benzina-navi`                                                                       | 🆕 21 dicembre                            |
| Torre dell'acqua, alta 24, serbatoio a fungo e scaletta (non ci si sale)     | `torre-acqua`                                                                        | 🆕 21 dicembre                            |
| Chiesa ortodossa: tetto azzurro, campanile e cupole a cipolla                | `chiesa-navi`                                                                        | 🆕 21 dicembre                            |
| Scivolo del cantiere delle barche: rotaie e argano, scende verso +x          | `scivolo-barche`                                                                     | 🆕 21 dicembre                            |
| Barca a secco sui cavalletti                                                 | `barca-secco`                                                                        | 🆕 21 dicembre                            |
| Capanno degli attrezzi del cantiere                                          | `capanno-barche`                                                                     | 🆕 21 dicembre                            |
| Filare di vite, 4 m lungo z                                                  | `filare-vite`                                                                        | 🆕 21 dicembre                            |
| Muretto a secco, 3 m lungo z                                                 | `muretto-secco`                                                                      | 🆕 21 dicembre                            |
| Lampione basso di campagna, su palo di legno                                 | `lampione-campagna`                                                                  | 🆕 21 dicembre                            |
| Tettoia col torchio dell'uva e le cassette                                   | `torchio-tettoia`                                                                    | 🆕 21 dicembre                            |

## Persone e animali

La gente ha un modello solo a testa, con le ossa dentro (`blender/gente/`, tranne Zio Tolea, la milizia e il pupazzo):
le pose le dà `client/src/assets/gente.ts`. `assetMesh` torna le ossa come `tags` (busto, testa, palpebre, braccio,
avambraccio, gamba, stinco, scarpa -s/d), una dentro l'altra; una rotazione positiva attorno a x porta avanti gambe e
braccia. Per sdraiare qualcuno `lieDown`, per alzargli un braccio `raiseArm`, per mettergli qualcosa in mano `inHand`.

Guardano verso -z (`front: '-z'`), origine ai piedi.

| Asset                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | id                                                                                                                         | Stato                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Persona, un modello solo con le ossa (`blender/gente/`): nonna, nonno, uomo, donna, bimbo, operaio, studente, fazzoletto, prete, postina, tuta, semi (n = altezza del sedile, −1 in piedi, −2 a terra)                                                                                                                                                                                                                                                                  | `persona`                                                                                                                  | 🔁 rifatto (16 dicembre) |
| Filipp Rotonov, il cassiere dello Sputnik: capelli lunghi mossi, cappotto nero lungo, jeans grigi, scarpe blu, grembiule unto (`blender/filipp-rotonov/filipp.py`)                                                                                                                                                                                                                                                                                                      | `filipp-rotonov`                                                                                                           | 🔁                       |
| Pupazzo della banda, fatto in Blender (`blender/pupazzo/pupazzo-base.glb`, lo carica `assets/pupazzo.ts`; varianti intero, senza-testa, svenuto, seduto; tag busto, testa, braccio, avambraccio, gamba, stinco, scarpa -s/d). Mani e maniche in prima persona sono ritagliate da lì                                                                                                                                                                                     | `pupazzoMesh`, `pupazzoArm`                                                                                                | 🔁                       |
| Abitante di notte: nonna in camicia, nonno in pigiama, ubriaco in canottiera; lo stesso a letto, sul divano, in giro, legato e a terra (`blender/gente/`)                                                                                                                                                                                                                                                                                                               | `abitante`                                                                                                                 | 🔁 rifatto (13 dicembre) |
| Coperta di chi dorme a letto (stretta: un posto solo), o il cuscino e la bottiglia del divano                                                                                                                                                                                                                                                                                                                                                                           | `coperta`                                                                                                                  | 🔁 rifatto (13 dicembre) |
| Borsa della spesa, bicchiere di vino, canna da pesca (in mano ai passanti)                                                                                                                                                                                                                                                                                                                                                                                              | `borsa-spesa`, `bicchiere-vino`, `canna-da-pesca`                                                                          | 🆕                       |
| Scopa del nonno, bottiglia vuota dell'ubriaco                                                                                                                                                                                                                                                                                                                                                                                                                           | `scopa`, `bottiglia-vuota`                                                                                                 | 🆕                       |
| Trappole, tutte in Blender (`blender/trappole/trappole.py`): bottiglie dietro la porta (in piedi / cadute), barattoli sul filo (teso / scattato), asse che scricchiola, trappola per topi (armata / scattata), cocci di vetro, filo scoperto nella pozzanghera (attivo / bruciato)                                                                                                                                                                                      | `trappola-bottiglie`, `trappola-barattoli`, `asse-che-scricchiola`, `trappola-topi`, `trappola-vetri`, `trappola-corrente` | 🔁                       |
| Trappole nuove: secchio (teso / pozza / caduto / in testa), colla (fresca / pestata), biglie (sparse / rotolate), zerbino col campanello (attaccato / staccato), pappagallo (gabbia / coperta; tag `pappagallo`)                                                                                                                                                                                                                                                        | `trappola-secchio`, `trappola-colla`, `trappola-biglie`, `trappola-campanello`, `trappola-pappagallo`                      | 🆕                       |
| Cappelli del pupazzo (berretto, colbacco, cappellino, feltro, bandana a pois e con la bandiera (stampate coi colori dei vertici), basco, pescatore — calotte appoggiate sulla testa; n = cappello). Gli altri accessori sono pezzi del pupazzo in Blender (`Acc_*`, `blender/pupazzo/vestiti/accessori.py`; il cappello di giornale `Acc_Giornale` e la toppa `Stampa_Toppa`, `Acc_Coppola`, `Acc_Festa`, `Acc_Fazzoletto` in `premi.py`; `Giacca_Nonna` in `grado.py`) | `pupazzo-accessori`                                                                                                        | 🔁                       |
| Milite con la divisa del 1996 e la torcia (Blender, `blender/persona/milite.py`; gamba-s/d, braccio-s/d)                                                                                                                                                                                                                                                                                                                                                                | `milite`                                                                                                                   | 🔁                       |
| La portinaia della scala (`blender/gente/`; n = altezza del sedile, −1 in piedi)                                                                                                                                                                                                                                                                                                                                                                                        | `portinaia`                                                                                                                | ✅                       |
| Zio Tolea sullo sgabello                                                                                                                                                                                                                                                                                                                                                                                                                                                | `zio-tolea`                                                                                                                | 🔁                       |
| Sangue: goccia, schizzo, pozza                                                                                                                                                                                                                                                                                                                                                                                                                                          | `sangue`                                                                                                                   | 🆕                       |
| Sigaretta                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `sigaretta`                                                                                                                | 🆕                       |
| Cane (coda che scodinzola; a pezzi staccati per il ragdoll, come le persone), gatto, piccione                                                                                                                                                                                                                                                                                                                                                                           | `cane`, `gatto`, `piccione`                                                                                                | 🔁                       |

## Bottino

Collana di perle e tubo di rame si trovano solo nei posti chiusi.

Un asset per oggetto, `bottino-<tipo>` (catalogo `catalog/oggetti/bottino.ts`); tappeto e pelliccia hanno anche `in-posto`. 🔁
Pelliccia della nonna, samovar, walkman (con le cuffie e il filo) e termosifone di ghisa sono fatti in Blender
(`blender/bottino-<tipo>/`); ora anche tutto il resto del bottino da rubare (script `blender/bottino/bottino.py`, stesse
misure e stesso davanti dei vecchi in codice). Anche le armi, dal 24 dicembre. Il termosifone sta sotto le finestre, sopra `attacchi-termosifone` (i tubi nel muro).
Le armi dei civili armati, `bottino-pistolaVecchia` (compatta sovietica sul tipo della PMM, senza scritte) e
`bottino-fucileCaccia` (doppietta): Blender, `blender/bottino/armi_civili.py`, canna verso +x, punto `bocca`. In mano le
mette `npc/civilGun.ts` (presa, mira, luccichio); a terra quando gli cadono.
Bottiglia di vodka, `bottino-vodka`: alta come il cognac (29 cm), vetro chiaro, tappo rosso, etichetta bianca senza
marchi. Il vetro è plastilina chiara e non lo strato `glass`, che stampato in casa verrebbe scuro. 🆕
Cinque oggetti nuovi, in Blender (`blender/bottino/bottino2.py`, davanti +z come gli altri): macchina da scrivere verde
col foglio scritto a metà (`bottino-macchinaScrivere`), ferro da stiro rosso col filo (`bottino-ferroStiro`, punta
verso +x), mangianastri doppio con l'antenna (`bottino-mangianastri`), scatola di medaglie aperta col velluto
(`bottino-medaglie`), fisarmonica in piedi con la tastiera e i bottoni dei bassi (`bottino-fisarmonica`). 🆕
Macchina da scrivere e fisarmonica rimpicciolite del 20% (Phil, 17 dicembre; `blender/bottino/rimpicciolisci.py`). 🆕
Altri cinque, in Blender (`blender/bottino/bottino3.py`): binocolo militare con la cinghia (`bottino-binocolo`), violino
con l'archetto (`bottino-violino`), videogioco tascabile arancione col lupo e le uova (`bottino-videogioco`), proiettore
di filmini con le due bobine (`bottino-proiettore`), tre matrioske in fila (`bottino-matrioska`). 🆕
La roba della cucina, in Blender (`blender/cucina/cucina.py`): barattolo di caviale col coperchio blu e lo storione
(`bottino-caviale`), tritacarne elettrico color crema col tubo d'acciaio (`bottino-tritacarne`), pentola a pressione
d'alluminio coi manici neri e la valvola (`bottino-pentolaPressione`). 🆕

Radio sovietica portatile «НИСТРУ» (`bottino-radioSovietica`, `blender/bottino/bottino4.py`): impiallacciata, scala accesa
(`luce_scala`), tasti delle onde, antenna aperta. La fa suonare `client/src/audio/houseRadio.ts`. 🆕
La roba moldava, in Blender (`blender/bottino/bottino5.py`): flauto di Pan (`bottino-nai`), camicia ricamata piegata
(`bottino-camiciaRicamata`), brocca di terracotta dipinta (`bottino-brocca`); e la pelliccia della nonna rifatta, nelle case
appesa a un attaccapanni a piede (`in-posto`), piegata in mano (`in-mano`). 🆕
Gli attrezzi dimenticati nelle case usano i modelli della cintura (`attrezzo`), ingranditi 1,6 volte.

Le borse dell'inventario, aperte e viste dall'alto, in Blender (`blender/borse/borse.py`, rifatte il 1 gennaio): `borsa-aperta`
(catalogo `catalog/oggetti/borse.ts`), varianti tasca, tasca-interna, sacco, borsone, sacchetto, carrello, zaino, astuccio, ognuna in
`blender/borsa-<variante>/borsa-<variante>.glb`. Le misure interne sono in `BAGS` e in `MISURE` di `borse.py`: si cambiano
insieme. Sotto c'è la coperta militare, `coperta-borse` (`blender/coperta-borse/coperta-borse.glb`). 🆕

La stanza delle cassette di sicurezza (`blender/banca/cassette.py`): `cassette-sicurezza` (varianti `a`, `b`, `c`, `forzare`), `cassetta-banca`, `cancellata-cassette`, `tavolo-consulta`, `lampada-consulta`, `banco-registro`. 🆕

Il colpo in banca (`blender/banca/banca.py`, le armi in `blender/banca/armi.py`, catalogo `catalog/navi/banca.ts`): caveau, sportelli, allarme, oro, armi
9mm, trapano, lavagna del colpo, `sacco-cadavere`, `scatola-sacchi`, `cassone-banca`, `leva-raggi`, `emettitore-raggi`, `tessera-banca`, `cercapersone`, `armadio-elettrico`, `banco-conta`, `cassetta-banca` (chiusa e `aperta`), `trapano-vecchio` e `bottino-pianteBanca`. Van e auto della fuga in `blender/banca/mezzi.py`;
guardie della banca e tornitore in `blender/gente/gente.py`. 🆕

L'assalto (`blender/banca/assalto.py`, catalogo `catalog/navi/banca.ts`): `scudo-antisommossa` (`intero`, `crepato`,
`rotto`, `scheggia`; l'origine è l'impugnatura), `mitragliatrice-tank` (tag `canne`, punti `bocca`, `finestra`, `mano`),
`blocco-pesante` (camion di traverso, 7 m lungo z, tag `lampA` e `lampB`), `blocco-leggero` (5,6 m; `rotto` non ha
collisioni) e `striscia-chiodata` (5 m, senza collisioni). Le guardie `guardia-banca-scudo` e `guardia-banca-tank` sono in
`gente.py`. Il tank ha la faccia scoperta: una persona è una pelle sola e non può avere pezzi da nascondere, quindi la
piastra del viso è un asset suo, `visiera-tank`, da aggiungere a `tags.testa` (l'origine è già il perno). 🆕

L'esterno della banca è `banca-navi`, in Blender dal 24 dicembre (`blender/banca-navi/banca_navi.py`): bugnato, portico con
frontone e leoni, finestre ad arco con le inferriate; dietro la porta di servizio, la serranda del furgone e la scala
antincendio. Le due porte stanno dove dice `BANK_OUT` (`shared/src/heistPlan.ts`): se si spostano, in tutti e due. 🆕

Il vetro degli sportelli: la lastra intera la disegna `client/src/heist/interior.ts`, trasparente. `vetro-sportello`
(`blender/banca/banca.py`) è quello che le sta attorno: `rottoa`, `rottob` e `rottoc` (le punte rimaste nella cornice e i
cocci, tre rotture diverse), `scheggia` (il coccio che vola), `oblo` (l'anello d'ottone della lastra intera). 🆕

I vetri usano lo strato `glass`: trasparenti con `assetMesh`, scuri quando si stampano statici con `stampAsset`.

Resta fuori dalla libreria solo la mappa sulla lavagna (`game/map/board.ts`): è un disegno dei dati, non un modello.

I turni di Navi (`blender/turni/turni.py`, catalogo `catalog/casa/villette.ts` e `catalog/oggetti/bottino.ts`): `tuta-stesa` (la tuta
sul filo accanto alla finestra), `scarpe-porta` (varianti `scarponi`, `ciabatte`), `bottino-cognacNudo` (senza etichetta),
`bottino-bustaPaga`, `cassa-vino`. La bicicletta davanti al portone è `bicicletta`, col telaio di colori diversi. 🆕
