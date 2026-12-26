# Le sei villette: sei case diverse

**[proposta di Davide, 19 dicembre]** Sei tipi di villetta, dentro e fuori, che **sostituiscono** le casette di oggi
(una casa sola, `blender/villette/casa.py`, con quattro piante che cambiano solo quali stanze stanno dove). Uno per
ognuna delle sei villette del quartiere, e gli stessi tipi per le cinque villette sulla collina di Navi
([docs/mappa/navi/README.md](../navi/README.md)). I modelli che servono sono nella todo di Filippo,
[`docs/filippo.md`](../../filippo.md).

![Le piante delle sei villette](piante-villette.svg)

Tutte tengono quello che il gioco usa già (`client/src/world/apartments/villa.ts`, `game/villas.ts`): la porta di casa
col chiavistello, la **finestrella della cantina** e la **botola**, la **stufa** coi soldi, il **televisore** del
nonno, il **telefono** nel corridoio, il **cane alla catena**, la famiglia che si sveglia a catena. Cambia dove
stanno, quanto è grande la casa e soprattutto **cosa c'è di speciale** in ognuna.

Il lotto è sempre 30 × 24 m, con il cancello sulla strada.

## 1. La casa lunga col portico

> **Fatta il 21 dicembre** (ramo `ville-nuove`): il palazzo 137, e a Navi V1. Diversa dalla pianta in tre cose:
> è 10 × 8 come le altre e non 16 × 7, non c'è la stanza buona chiusa a chiave (la dote è nella stanza della stufa), e
> la cantina è una delle tre che possono stare sotto ogni casa. Com'è venuta: `docs/design.md`, «Sei villette diverse».

- **Fuori:** la casa di paese moldava, bassa e lunga (16 × 7), intonaco bianco con lo zoccolo azzurro, il tetto di
  tegole, il **portico di legno** (la prispa) su tutto il davanti con le colonnine intagliate. In cortile il pozzo
  col secchio, la **pergola** d'uva, il fienile, il pollaio.
- **Dentro:** cucina, ingresso, la **stanza buona** e la camera, in fila; si passa da una all'altra.
- **Di speciale:** la **stanza buona** (casa mare) è chiusa a chiave e non ci dorme nessuno: tappeti alle pareti, la
  dote della figlia nella cassapanca, il servizio buono. Si scassina la sua porta, in mezzo alla casa, con la famiglia
  che dorme nelle stanze accanto.
- **Cantina:** sotto la stanza buona; la finestrella sul retro.

## 2. La casa con la soffitta

> **Fatta il 21 dicembre** (ramo `villetta-soffitta`), nella villetta del palazzo 140. Diversa dalla pianta in tre cose:
> è 10 × 8 come la casetta, i nonni dormono nella stanza della stufa come nelle altre case, e la finestrella della
> cantina è rimasta sul retro. Si sale dalla grondaia; il capanno non serve. Com'è venuta: `docs/design.md`, «Sei villette
> diverse».

- **Fuori:** due piani (11 × 10), la soffitta abitata con l'**abbaino** sul retro, il tetto ripido di lamiera, la
  **serra** di vetri rotti e plastica, l'orto, il capanno.
- **Dentro:** di sotto la cucina, il soggiorno, la camera dei nonni e la **scala** di legno che scricchiola; di sopra,
  sotto il tetto, la camera dei genitori e quella dei figli.
- **Di speciale:** si può entrare **dall'abbaino**, salendo dal tetto basso del capanno e dalla grondaia. Si arriva
  sopra la famiglia e si scende la scala che scricchiola, gradino per gradino.
- **Cantina:** sotto la cucina, la finestrella sul fianco (non sul retro).

## 3. La casa del funzionario

> **Fatta il 23 dicembre** (ramo `villette-quattro`): il palazzo 141 e Navi V4. È 10 × 8 come le altre e dentro ha le stanze di
> una delle prime tre. Com'è venuta, e cosa manca: `docs/design.md`, «Sei villette diverse».

- **Fuori:** mattoni rossi, il balcone col parapetto di cemento, il **muro di cinta alto** coi cocci di vetro in cima
  e il cancello di ferro (niente steccato), il **garage con la Volga**, il gazebo.
- **Dentro:** il salotto col servizio di cristallo e il televisore a colori, lo **studio con la cassaforte**, la
  cucina, il corridoio, la camera.
- **Di speciale:** il muro alto si scavalca solo con la scala o dal garage; la **cassaforte** a combinazione nello
  studio (la combinazione è scritta da qualche parte in casa: dietro il calendario, nell'agenda); la Volga in garage
  si porta via con le chiavi appese in cucina. Il cane è **libero** in cortile di notte, non alla catena [aperto].
- **Cantina:** sotto la cucina.

## 4. La casa del vignaiolo

> **Fatta il 23 dicembre** (ramo `villette-quattro`): il palazzo 139 e Navi V2. È 10 × 8 come le altre e dentro ha le stanze di
> una delle prime tre. Com'è venuta, e cosa manca: `docs/design.md`, «Sei villette diverse».

- **Fuori:** la casa è piccola (11 × 8) e sta in alto sul pendio; sotto, **scavata nel pendio**, una **cantina
  grande** con la porta a volta di legno che dà sulla vigna. Il torchio sotto la tettoia, i filari, le cassette
  dell'uva.
- **Dentro:** cucina, camera, stanza della stufa.
- **Di speciale:** la cantina è grande come la casa e vale più della casa: **botti**, damigiane a decine, il vino
  buono in bottiglia nelle nicchie. Si entra dalla **porta della cantina** (lucchetto grosso) senza passare dalla
  casa, ma la roba è pesante e la macchina va portata fin giù nella vigna. Il vignaiolo **dorme in cantina** le notti
  della vendemmia.
- **Cantina:** la sua; la finestrella sopra la porta a volta.

## 5. La casa da finire

> **Fatta il 23 dicembre** (ramo `villette-quattro`): il palazzo 138. È 10 × 8 come le altre e dentro ha le stanze di
> una delle prime tre. Com'è venuta, e cosa manca: `docs/design.md`, «Sei villette diverse».

- **Fuori:** il piano terra intonacato e abitato, il **primo piano grezzo**: mattoni a vista, i ferri che spuntano dai
  pilastri, niente finestre, il **ponteggio** sul davanti. In cortile i bancali di mattoni, i sacchi di cemento, la
  **betoniera**, la baracca degli attrezzi.
- **Dentro:** cucina, camera, soggiorno, e la **scala grezza** di cemento senza ringhiera che sale al cantiere.
- **Di speciale:** si entra **dall'alto**: su per il ponteggio, dentro dal primo piano aperto, giù per la scala
  grezza. Fuori c'è **roba da cantiere** da rubare (attrezzi, rame, il generatore), ma il ponteggio fa rumore e una
  tavola può cedere. Il figlio grande ci lavora di giorno, e qualche notte dorme di sopra, sul materasso fra i
  sacchi.
- **Cantina:** sotto il soggiorno.

## 6. La casa del meccanico

> **Fatta il 23 dicembre** (ramo `villette-quattro`): il palazzo 136. È 10 × 8 come le altre e dentro ha le stanze di
> una delle prime tre. Com'è venuta, e cosa manca: `docs/design.md`, «Sei villette diverse».
>
> **Cambiata il 26 dicembre** [deciso da Phil]: ci abita **Ponchutov**, l'officina è rifatta da capo
> (`world/city/ponchutov.ts`) e lì non si ruba più niente. Quello che segue è l'idea di partenza.

- **Fuori:** sulla strada l'**officina** con la saracinesca, la **fossa** e il ponte sollevatore; la casa dietro,
  nel cortile pieno di **rottami e ricambi**, una macchina da sistemare sui mattoni.
- **Dentro:** cucina, soggiorno, due camere.
- **Di speciale:** l'officina ha la sua porta sul retro, che dà sul cortile: si entra lì e da lì in casa. In
  officina si rubano **ricambi** (ruote, batterie, il motore sul cavalletto) e attrezzi buoni; la **cassa** dei soldi
  dei clienti è in cucina. Il meccanico si alza presto: alle 5 accende la luce dell'officina.
- **Cantina:** sotto il soggiorno.

## Per il codice (quando si farà)

- Oggi `VILLA_PLANS` (`shared/src/items.ts`) ha quattro piante e `villaPlan` sceglie col numero del palazzo: diventa
  un tipo per villetta, sei tipi, sempre deterministico.
- Ogni tipo ha la sua casa di fred (muri, scala, cantina) e il suo arredo in `villa.ts`; le misure di `VILLA` (oggi
  uguali per tutte) diventano del tipo.
- Le cose nuove (la stanza buona chiusa, l'abbaino, la cassaforte, la cantina col lucchetto, il ponteggio,
  l'officina) sono serrature e posti chiusi come quelli che ci sono già: si fanno con le stesse regole, decise dal
  server e uguali per tutti.
