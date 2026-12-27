# Istruzioni per l'auto della banda

Per XVII (FredXVII) e il suo Claude. Cosa vuole Phil, come è fatta l'auto oggi e cosa non si deve rompere.
**[deciso]** l'ha detto Phil il 14 dicembre · **[proposta]** si può cambiare · **[aperto]** chiedere a Phil.

## In breve [deciso]

1. **Lo stile resta quello di adesso**: la stessa berlina squadrata di plastilina. Si migliora, non si cambia macchina.
2. **All'inizio è scassata e arrugginita.**
3. **Cambiare colore la rivernicia tutta**: via la ruggine e la portiera di un altro colore, diventa bella e di un
   colore solo.
4. **Si comprano pezzi** che cambiano come va e **si vedono montati**: motore, marmitta, ruote, ammortizzatori e
   scocca (spoiler, minigonne e simili).
5. **Sul ponte si vede l'anteprima** del pezzo prima di comprarlo. Per il motore si apre il cofano.
6. **La marmitta si vede e si sente**: montandone un'altra cambia il suono.
7. **Gli interni devono restare belli come quelli di ora.**
8. **La guida cambia**: più pesante e molleggiata, con la scocca che si inclina un po'. Il modello deve reggerla.

## Le foto

Forma e proporzioni. È l'immagine di riferimento da cui è nata l'auto, generata apposta, senza marchi. È piccola: abbiamo
solo questa copia. Serve per la forma, non per il materiale, che resta plastilina.

![Riferimento: fianco, davanti, dietro, sopra e tre quarti](riferimento.jpg)

L'auto di adesso, presa dalla galleria (senza filtro VHS). Lo stile da tenere è questo.

![Adesso, davanti](adesso-davanti.jpg) ![Adesso, dietro](adesso-dietro.jpg)

Gli interni di adesso, da tenere almeno a questo livello.

![Plancia](interni-plancia.jpg) ![Posto di guida](interni-guida.jpg) ![Dal divano dietro](interni-da-dietro.jpg)
![Sedili](interni-sedili.jpg)

Per vederla dal vivo: `npm run dev`, poi `/assets.html`, «veicoli». Dentro ci si sale in partita.

## Dove si lavora

| Cosa                                          | File                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Modello e misure (`SEDAN`, `AXLE`, `WHEEL_R`) | `client/src/assets/catalog/veicoli/berlina.ts`                                              |
| Ruota, volante, molla, braccetto              | `client/src/assets/catalog/veicoli/veicoli.ts`                                              |
| Fisica, montaggio dei pezzi, strumenti        | `client/src/vehicles/car/` (`chassis`, `driving`, `looks`; i numeri in `data`)              |
| Pannello dell'officina e videocamera          | `client/src/garage/workshop.ts` (la scheda UPGRADE c'è già, vuota)                          |
| Vernice e pezzi dal server all'auto           | `client/src/garage/garage.ts`, `setGang`                                                    |
| Regole (giorno, ponte, soldi)                 | `server/src/garage.ts`, accanto a `paint`                                                   |
| Tipi, colori, stato salvato                   | `shared/src/garage.ts` (`CAR_PAINTS`, `GarageAction`), `GangState` in `shared/src/index.ts` |
| Suono del motore                              | `createEngine` in `client/src/audio/sfx.ts`                                                 |
| Rumore che sveglia il palazzo                 | `client/src/game/night/rides.ts`, «il motore si sente»                                      |

Il modello si fa **in Blender o in codice**, come preferisce chi lo fa [deciso]. Per Blender valgono le regole di
[`docs/assets.md`](../assets.md#modelli-fatti-in-blender): i pezzi che si muovono o si cambiano restano oggetti separati.

## 1. Scassata e riverniciata

Oggi la ruggine sono quattro macchie ovali, e verniciando restano sia quelle sia la portiera rossa. Servono due stati:

- **Scassata** (come la si trova): ruggine vera su passaruota, sottoporta, bordi del cofano e del baule; vernice
  opaca, ammaccature, una portiera di un altro colore, il faro storto, il paraurti un po' giù [dettagli: proposta].
- **Riverniciata**: lamiera pulita, tutta del colore scelto, portiera compresa. Niente ruggine né ammaccature, fari
  dritti. Cromature, gomme e interni tengono il loro colore.

Da sapere:

- `setPaint` in `car.ts` oggi copia solo i colori da un modello appena fatto e dà per scontato che abbia **gli stessi
  identici pezzi**. Se lo stato pulito ha meno pezzi si rompe. O si tengono due carrozzerie già pronte e se ne mostra
  una, o si rifà la scocca riattaccando tutto quello che ci sta appeso: specchietti, roba nel baule, compagni seduti.
- Il colore salvato è un numero, la posizione in `CAR_PAINTS`. I colori nuovi si aggiungono **in fondo**: cambiare
  l'ordine cambia il colore alle bande che esistono già.
- Il numero 0 («Beige di fabbrica»), o nessun numero, è l'auto di partenza. [proposta] Diventa lo stato scassato e non
  si può scegliere dal pannello; il beige pulito si aggiunge in fondo alla lista. Il server deve rifiutare lo 0.
- La variante `banda` è solo la nostra. `parcheggiata` e `in-strada` sono le auto del quartiere: devono restare uguali.
- [aperto] Il materasso sul tetto resta dopo la verniciatura? In `car.ts` ha anche una parte solida, perché ci si sale.

## 2. I pezzi

Nomi, livelli, effetti e prezzi qui sotto sono tutti [proposta]; le categorie sono [deciso].

| Categoria                                                      | Cosa si vede                                                        | Cosa cambia                                        |
| -------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------- |
| **Motore**                                                     | a cofano aperto: di serie sporco, poi rifatto, poi grosso e lucido  | coppia e giri massimi; un motore grosso pesa       |
| **Marmitta**                                                   | terminale e tubo sotto: bucata, sportiva, doppia cromata            | un po' di spinta, **il suono**, il rumore di notte |
| **Ruote**                                                      | cerchi e gomme diversi, stesso raggio                               | aderenza e frenata                                 |
| **Ammortizzatori**                                             | molle e ammortizzatori di un altro colore, assetto appena più basso | quanto si inclina, si tuffa e rimbalza             |
| **Scocca**: spoiler                                            | sul coperchio del baule                                             | tenuta in velocità                                 |
| **Scocca**: minigonne, paraurti davanti e dietro, presa d'aria | fianchi, muso, coda e cofano                                        | poco o niente: servono a farla bella               |

Tre livelli per motore, marmitta, ruote e ammortizzatori (oltre a quello di serie); i pezzi della scocca si comprano uno
per uno. Prezzi nell'ordine degli attrezzi: 300 / 700 / 1400 lei, scocca 250–600, dalla cassa della banda. Quello che si
è comprato resta, e si può rimontare gratis.

**Ogni pezzo è un modello a sé** nel catalogo, agganciato a un punto (`k.anchor`) della berlina. Così cambiare un pezzo
non rifà tutta l'auto. I pezzi della scocca prendono il colore della carrozzeria (slot `carrozzeria`), anche quando si
rivernicia dopo averli montati.

Limiti veri, presi dal codice (metri, origine a terra, davanti = +x):

- **Vano motore:** oggi il cofano è un pezzo unico fisso e sotto non c'è niente. Va fatto mobile con tag `cofano` e un
  `k.anchor('cofano', …)` sulla cerniera, come il `baule`. Fra i vani delle ruote davanti ci sono solo **0,56 m** di
  larghezza (z da −0,28 a 0,28), da x 0,82 a 2,0 e da y 0,27 a 0,83.
- **Ruote:** raggio 0,30 e passaruota 0,42. Il raggio conta nella fisica (`WHEEL_R`): cambiano cerchio e gomma, non la
  misura. `ruota` la usano anche le auto del quartiere: servono varianti nuove, quella di adesso resta.
- **Spoiler:** deve avere il tag `baule` o stare attaccato al suo gruppo, se no resta per aria quando il baule si apre.
- **Paraurti sportivi:** davanti e dietro prendono il posto delle barre cromate (tag `paraurti-davanti` e
  `paraurti-dietro` della berlina), non ci stanno sopra. Quello dietro ha il buco per la marmitta.
- **Minigonne e paraurti:** mai sotto **y 0,17**, perché inclinandosi la scocca scende e toccherebbe terra.
- **Ammortizzatori:** `molla` è alta 1 e il gioco la allunga; le varianti nuove tengono la stessa altezza e gli stessi
  attacchi.

## 3. L'officina sul ponte

- La scheda UPGRADE mostra le categorie. Passando o cliccando su un pezzo lo si vede **montato in anteprima**, con le
  barre di com'è adesso e come diventa (velocità, ripresa, tenuta, freni, rumore). Poi COMPRA o MONTA.
- L'anteprima la vede **solo chi sta al pannello**. Uscendo senza comprare torna tutto come prima. Il pezzo comprato lo
  vedono tutti.
- La videocamera va sul pezzo: muso da sopra col **cofano che si apre** per il motore, dietro e dal basso per la marmitta,
  di lato per ruote e ammortizzatori, tutta l'auto per la scocca. A e D continuano a girare attorno.
- Provando una marmitta il motore dà **una sgasata** col suono di quel pezzo.
- Cofano chiuso quando si esce dalla scheda o dal pannello.

## 4. Server e salvataggi

- I pezzi si descrivono **una volta sola** in un file nuovo, `shared/src/carParts.ts`: categoria, nome in due lingue
  (`tl`), prezzo, effetti, e una funzione `carStats(pezzi)` che dà i numeri finali.
- In `GangState` un campo **facoltativo**, per esempio `carParts?: { owned: string[]; on: … }`. I pezzi si salvano per
  nome e non per numero. Le bande già salvate non ce l'hanno: senza campo vale tutto di serie.
- Un'azione nuova in `GarageAction`. Il server controlla giorno, auto sul ponte, pezzo esistente e soldi, come fa per la
  vernice, poi chiama `gangChanged()`.
- La fisica la calcola **solo chi guida**: i numeri dei pezzi devono arrivare a tutti i client, perché al volante può
  salire chiunque, e valere subito anche quando cambia guidatore (`makeBody` rifà il corpo).
- Pezzi e suono vengono da `GangState`, quindi sono uguali per tutti. Niente `Math.random`.

## 5. Il suono

`createEngine` oggi fa due oscillatori e un filtro, regolati da `set(acceso, giri, posizione)`. Serve un modo per dirgli
marmitta e motore montati [valori: proposta]:

- bucata: rauca, irregolare, con qualche colpo di tosse;
- sportiva: più bassa e piena, borbotta quando si lascia il gas;
- doppia: profonda, con gli scoppi in rilascio.

Vale per chi è dentro e per chi sta fuori. I suoni sono sintetizzati, niente file presi in giro. Di notte la marmitta
conta anche nel rumore che sveglia il palazzo (`makeNoise` in `night.ts`): la più bella è anche la più rischiosa
[proposta].

## 6. Gli interni

Restano quelli delle foto, o migliori. Devono continuare a funzionare, con gli stessi nomi (`SEDAN_PARTS` in
`berlina.ts`):

- contagiri e tachimetro leggibili **dentro** il volante, anche di notte; la marcia accesa in mezzo;
- leva del cambio e tre pedali che si muovono; volante che gira;
- radio con la lucina, specchietti che riflettono davvero, finestrini a manovella;
- plancia di finto legno, bocchette, cassetto, sedili con le cuciture, santino (il profumino allo specchietto si sceglie: `vehicles/car/freshener.ts`);
- quattro posti (`GANG_SEATS`): i compagni seduti non devono bucare tetto né vetri.

Se un motore arriva a più giri o velocità, anche il fondo scala (`DIAL`) deve bastare.

## 7. La guida nuova e il modello

Phil la vuole **pesante e molleggiata** [deciso]: si inclina un po' in curva, si tuffa in frenata, si siede quando parte,
ondeggia una volta e si ferma. Si sente la massa, ma resta guidabile e non si ribalta da sola. Numeri [proposta]:

| Cosa                         | Adesso              | Da provare    |
| ---------------------------- | ------------------- | ------------- |
| Massa                        | 1350 kg             | 1550–1700 kg  |
| Inclinazione in curva decisa | ~6° (cambio corsia) | 7–9°, mai 10° |
| Molle (`STIFF`)              | 11                  | 8–9,5         |
| Frenata da 79 km/h           | 34 m                | 36–42 m       |
| 0–50 km/h, tutto di serie    | 5,6 s               | 6–7 s         |

Dal 25 dicembre le ruote sono in `client/src/vehicles/car/wheels.ts` («La guida rifatta» in `docs/design.md`).

Trappole nella fisica:

- `ANTIROLL` è in newton, non segue la massa: se la massa cambia va rifatto. Anche l'inerzia in `setMassProperties`.
- Più massa con lo stesso motore vuol dire un'auto lenta: si alza la coppia insieme.
- `STIFF` più basso fa sedere di più l'auto a riposo. `WHEEL_Y` si corregge da solo, ma la corsa che resta diminuisce.
- La milizia insegue fino a 17–19 m/s: con gli upgrade al massimo deve restare un inseguimento.

**I pezzi si sentono tanto** [deciso da Phil, 15 dicembre; numeri: proposta, in `shared/src/carParts.ts`]: fra di
serie e livello 3 c'è un'altra macchina. Gli ammortizzatori buoni fermano l'ondeggiare (`damp`, smorzamento delle
sospensioni in `car.ts`); quelli di serie sono stanchi e la lasciano dondolare. Lo spoiler tiene giù il dietro e non
toglie velocità. I valori di serie dei pezzi di partenza non cambiano, quindi i numeri qui sopra per l'auto di serie
restano veri. Moltiplicano (giri, chili e spinta si sommano):

| Pezzo          | 0 (di partenza)                        | 1                                            | 2                                          | 3                                            |
| -------------- | -------------------------------------- | -------------------------------------------- | ------------------------------------------ | -------------------------------------------- |
| Motore         | —                                      | coppia ×1,2                                  | coppia ×1,4, +300 giri, rumore ×1,1        | coppia ×1,66, +500 giri, rumore ×1,2, +60 kg |
| Marmitta       | bucata: coppia ×0,94, −250 giri, ×1,5  | di serie: —                                  | coppia ×1,1, +150 giri, rumore ×1,3        | coppia ×1,18, +300 giri, rumore ×1,6         |
| Ruote          | —                                      | aderenza e freni ×1,15                       | aderenza e freni ×1,3                      | aderenza e freni ×1,5                        |
| Ammortizzatori | molle ×0,75, antirollio ×0,5, damp 0,6 | molle ×1,1, antirollio ×1,3, damp 1,4, −1 cm | molle ×1,2, antirollio ×1,6, damp 2, −2 cm | molle ×1,3, antirollio ×1,9, damp 2,8, −3 cm |

Scocca: spoiler spinta 1,6 N/(m/s)² sul dietro e aria ×1,01; minigonne e paraurti davanti aria ×0,98 l'uno; paraurti dietro spinta 0,4 sul dietro [proposta]; presa d'aria
coppia ×1,02. Tutto al massimo la coppia è circa il doppio di quella di partenza (×2,0 contro ×0,94) e i giri del
limitatore arrivano a 6600.

Da provare in gioco: con la coppia quasi doppia la velocità massima può superare i 160 del tachimetro (`DIAL`); con le
gomme ×1,5 la berlina non deve ribaltarsi da sola in curva; tutto al massimo resta un inseguimento con la milizia.
Le barre del pannello (`carBars`): partenza circa 0,33 in tutto, tutto al massimo 0,96–0,98, livello 2 a metà.

Cosa deve reggere il modello:

- Le ruote salgono e scendono **da sole** rispetto alla scocca, fino a **12 cm** in su (poi `car.ts` le ferma). Con la
  carreggiata di adesso vuol dire circa 10° di inclinazione: oltre, la ruota entra nell'asfalto o nel passaruota.
- Le ruote davanti sterzano fino a 34°: niente deve toccarle, sterzate e a molla tutta chiusa.
- Minigonne, paraurti, marmitta e spoiler vanno provati con l'auto inclinata e in frenata, non solo ferma.
- L'assetto ribassato toglie corsa: **2–3 cm** al massimo.
- Le misure che la fisica legge dal modello (`SEDAN`, `AXLE`, `WHEEL_R`, `GANG_SEATS`) restano quelle. Se una deve cambiare,
  prima se ne parla.

## 8. L'auto della fuga in officina

[deciso da Phil, 24 dicembre: comprabile dopo il colpo, sostituibile alla berlina, stessa qualità, cambio manuale,
pezzi, kit sportivo, alzabile e abbassabile. Numeri, tasti e prezzi: proposta]

- **Quando:** dopo un colpo in banca riuscito (`gang.heist.wins`). Prima la scheda **auto** la mostra bloccata. Costa 3500
  lei (`GETAWAY_CAR` in `shared/src/carParts.ts`). Comprata, si usa subito; la berlina resta e si torna indietro gratis.
- **Dove sta scritto:** `gang.getaway` = `{ on, paint, parts }`. Vernice e pezzi sono **suoi**: quelli della berlina non
  passano. `carPartsOf(gang)` dà i pezzi dell'auto in uso (con `car: 'fuga'`), `keepCarParts` li rimette al loro posto.
- **Pezzi:** stessi posti, livelli e prezzi. Nomi, testi ed effetti che cambiano stanno in `ON_GETAWAY`. Parte già più
  avanti della berlina di serie, quindi ogni pezzo conta meno (`GETAWAY_GAIN`): al massimo resta appena davanti.
- **Kit:** `blender/auto-fuga-kit/` (paraurti davanti e dietro, minigonne con gli archi, alettone, presa sul cofano) e i
  cerchi `auto-fuga-ruota-{sportive,lega,corsa}`. Tutto esce da `blender/auto-fuga/carrozzeria.py`. Niente marchi.
- **Assetto:** K alza, J abbassa, solo chi guida: bassa -7 cm, normale, alta +10 cm, a 5,5 cm al secondo. Oltre 50 km/h da
  alta torna normale da sola. Viaggia in `CarState.ride`, quindi la vedono tutti; la leva fra i sedili e una spia nel
  quadro la seguono. Resta com'è quando si scende, a notte nuova torna normale.
- **Trazione anteriore** [deciso da Phil, 24 dicembre], nel colpo e in quella che si sblocca: a gas pieno in curva allarga il
  muso, a gas chiuso il dietro si alleggerisce e aiuta a girare (`FRONT` in `car.ts`; i numeri: proposta).
- **Cinque marce** [deciso da Phil, 27 dicembre; numeri: proposta]: 3,9 · 2,55 · 1,8 · 1,32 · 0,88, coppia più in alto
  (`fuga` in `client/src/vehicles/car/kinds.ts`). La quinta sta a destra in avanti, sopra la retro; il tachimetro arriva a 240. Vale anche per quella rubata del colpo: di serie 166 km/h a mano, 197 con l'Autista.
- **Nel colpo in banca** si usa sempre quella rubata: di serie e del suo rosso, anche se la banda ne ha una sua.
- **Misure:** ruote raggio 0,30 (la berlina 0,33), carreggiata ±0,715; stessi posti, volante e assale davanti.

## In che ordine

Un ramo e una pull request per riga, così si prova un pezzo alla volta. `car.ts` è di tutti: ci lavora una persona alla
volta, e chi comincia lo scrive nella [tabella di marcia](../tabella-di-marcia.md).

1. **Guida nuova** in `car.ts`: prima di tutto, così il modello nasce già sulle escursioni giuste. Chi la fa: [aperto].
2. **Scassata e riverniciata**, cofano che si apre, vano motore.
3. **Pezzi, server e salvataggi**, coi primi pezzi: ruote e marmitta, col suono.
4. **Anteprima sul ponte** con le videocamere.
5. **Motori, ammortizzatori, scocca**, poi i numeri da tarare.

## Prima di dire che è fatto

- Due schede insieme: colore, pezzi, suono e cofano del baule uguali per tutti; l'anteprima no.
- Banda vecchia senza pezzi salvati: parte e non perde soldi, colore né altro.
- Ogni pezzo montato con ogni altro: niente che si attraversa, niente che sfarfalla, baule e cofano aperti compresi.
- Guidare, sterzare tutto, frenare, buche e marciapiedi, guardando da fuori (V) e da dentro.
- Salire e scendere dal ponte con minigonne e assetto basso.
- Cambiare guidatore: i numeri dei pezzi restano.
- Testi in italiano e in inglese, `clayMaterial` ovunque, nessuna marca vera.
- `npm run typecheck`, `npm run build`, `npm run format`, `docs/assets.md` aggiornato, voce nel diario, `npm run controllo`.

## Da chiedere a Phil

- Il materasso sparisce quando si rivernicia?
- Si può tornare alla versione arrugginita?
- Prezzi e livelli vanno bene? Verniciare resta gratis?
- I pezzi si comprano in officina, o più avanti nei negozi in città (tappa 2 della tabella di marcia)?
