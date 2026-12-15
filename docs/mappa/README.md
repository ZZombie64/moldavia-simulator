# Istruzioni per la mappa nuova

Per chi rifà il quartiere, e il suo Claude. Cosa vuole Phil, la pianta proposta, i modelli che servono e cosa non si deve
rompere. **[deciso]** l'ha detto Phil il 14 dicembre · **[proposta]** si può cambiare · **[aperto]** chiedere a Phil.

Il codice: A e B li ha fatti Davide, **da C in poi lo fa Phil**. I passi spiegati uno per uno sono in [davide.md](davide.md). I modelli li fa fred: [modelli.md](modelli.md).

## In breve [deciso]

1. La mappa di oggi è **troppo quadrata e simmetrica** e ha **pochi dettagli**. Quella nuova non deve ripetersi.
2. Si **allarga un po'**.
3. Ci vogliono **edifici da usare**: negozi e altra roba che arriverà.
4. **Stradine piccole e malmesse** portano ai portoni.
5. **Niente deve sembrare lindo.**

## Cosa non andava prima

![Dall'alto: quattro riquadri uguali](adesso-dall-alto.jpg)

![Il viale: dritto fino in fondo](adesso-viale.jpg) ![Un cortile: prato vuoto](adesso-cortile.jpg)

- Tre viali per verso, tutti dritti, a −140, 0 e 140: si vede la fine della mappa da qualunque punto.
- Lo stesso cortile copiato quattro volte, con le stesse giostre nello stesso posto.
- Dai portoni si cammina sull'erba: non c'è una strada che ci arrivi.
- I palazzi da soli vanno bene. È quello che c'è **fra** i palazzi che manca.

## La pianta nuova [deciso]

![Pianta nuova](pianta-nuova.svg)

Tutte le posizioni stanno in [`pianta.json`](../../client/src/world/city/pianta.json), che il gioco legge direttamente:
per spostare qualcosa si cambia lì e si lancia `node scripts/pianta-citta.mjs`: ridisegna la pianta e dice se un palazzo finisce su una strada, se un portone resta
bloccato o senza stradina, se una strada è staccata dalle altre.

- **Misura:** da 320 a **380 m** di lato. Il bordo non è più una scarpata uguale sui quattro lati: a sud c'è il fosso con
  gli orti, a nord-est un cantiere fermo, a est le casette, a ovest i box.
- **Strade:** un viale che curva e cinque strade di larghezza diversa, con incroci a T sfalsati. Gli angoli nel disegno
  vanno **arrotondati** nel gioco. Quattro uscite, così la milizia può arrivare da più parti.
- **Il garage non si sposta.** Base, ponte, saracinesca e punto di partenza dell'auto restano alle coordinate di oggi.

| Zona                | Carattere                                                                     |
| ------------------- | ----------------------------------------------------------------------------- |
| Cortile della banda | il nostro: giostre storte, domino, box di lamiera, palazzi attorno            |
| Piazza del mercato  | banchi, chiosco, negozi, retro dei negozi con casse e cassonetti              |
| Cortile lungo       | palazzi sfalsati, orti abusivi, panni, frutteto, asilo abbandonato            |
| Le torri            | nove e dodici piani, vento, cemento rotto, casa della cultura                 |
| Casette             | un piano, steccati, galline, cani: l'unico pezzo basso del quartiere          |
| Scuola e fosso      | campo spelacchiato, canneto, sentiero basso che di notte nasconde dalle ronde |

### Edifici da usare

| Edificio                                                       | A cosa può servire [proposta]          |
| -------------------------------------------------------------- | -------------------------------------- |
| Alimentari                                                     | sigarette, birra, pile                 |
| Ferramenta, sartoria, farmacia                                 | attrezzi, vestiti, cure                |
| Grande magazzino                                               | roba grossa, un colpo di notte         |
| Ricambi auto e benzina                                         | i pezzi dell'[auto](../auto/README.md) |
| Caccia e pesca                                                 | armi                                   |
| Banco dei pegni                                                | un secondo ricettatore                 |
| Posta e cassa di risparmio                                     | cauzioni, più avanti un colpo          |
| Bar                                                            | voci e soffiate                        |
| Scuola, casa della cultura, magazzino, asilo, centrale termica | chiusi per ora, colpi o ritrovi poi    |

Cosa si compra dove è ancora [aperto]: con la mappa si fanno **gli edifici pronti**, non i negozi.

Un edificio «usabile» vuol dire:

- un interno vero, anche vuoto, alto almeno 3 m; porta larga 1,2 m, una vetrina, un'uscita sul retro;
- tre punti con nome per chi lo userà dopo: `banco`, `ingresso`, `retro`;
- finché non serve è **chiuso**: serranda giù e luci spente, e l'interno non si costruisce;
- niente muri inclinati: chi ha un interno sta dritto, si girano solo i palazzi chiusi.

## Stradine e sporcizia [deciso]

- Le **stradine** (3 m, nel disegno marroni) lasciano la strada, passano davanti ai portoni e spesso finiscono nel nulla.
  Ci si passa in macchina, piano e sobbalzando. Metà sono asfalto vecchio a pezzi, metà terra con due solchi di ruote.
- Le **scorciatoie** (tratteggiate) sono erba consumata da chi passa a piedi. La milizia in macchina non ci passa.
- Nessuna stradina ha un marciapiede intero: cordoli rotti, mancanti o interrati.

Per non farla linda:

- Una cosa su tre è storta, rattoppata o rotta: pali, panchine, steccati, cartelli.
- Le strade hanno toppe di colore diverso, crepe con l'erba, tombini affondati, pozzanghere.
- I muri hanno colature sotto i balconi, intonaco caduto, scritte coperte male, zoccoli sporchi di terra.
- Ogni balcone è chiuso a modo suo: vetri, lamiera, assi, niente.
- L'immondizia sta dove la gente la butta: cassonetti, angoli ciechi, dietro i negozi. Non sparsa a caso ovunque.
- Il prato è spelacchiato vicino a portoni e panchine e alto dove non passa nessuno.

Sporco, crepe e toppe restano uguali per tutti i giocatori: si tirano dal seme, mai da `Math.random`.

## I modelli che servono

La lista completa, con misure, varianti e priorità, è in **[modelli.md](modelli.md)**. Si fanno **in Blender o in codice**, come
preferisce chi li fa [deciso]. Quello che cambia di più l'aspetto è la roba piccola e malmessa: **poche varianti ben fatte e
tante copie**.

## Cosa c'è legato alla griglia nel codice

Le strade sono già sistemate: si scrivono in `ROADS`, dentro `plan.ts`, come linee anche storte, e milizia, traffico,
passanti, terreno e mappa di carta le leggono da `roadNet` (`world/city/roads.ts`). Incroci, uscite e curve li trova lui; i
giri delle auto di passaggio sono in `TRAFFIC`. Resta questo:

| File                                                | Cosa dà per scontato                                                                                                                         |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `client/src/world/city/plan.ts`                     | i cortili (`BLOCKS`); i numeri dei palazzi escono da una formula su gruppi di quattro                                                        |
| `world/city/streets.ts`                             | strisce, lampioni, siepi e fermate lungo la rete; asfalto e marciapiedi, curvi e con gli angoli tondi, in `world/city/pavement.ts`           |
| `world/city/terrain.ts`                             | le piazzole e i vialetti dei quattro cortili, l'incrocio grande; la scarpata uguale sui quattro lati                                         |
| `world/city/courtyards.ts`                          | un solo cortile, ripetuto                                                                                                                    |
| `world/city/building.ts`, `inBuilding` in `city.ts` | palazzi mai girati                                                                                                                           |
| `world/nav.ts`                                      | un palazzo girato bloccherebbe tutto il rettangolo che lo contiene; le macchine della milizia tagliano sull'erba invece di seguire l'asfalto |
| `npc/life.ts`                                       | in ogni cortile panchine, domino e altalena nello stesso punto                                                                               |
| `game/mapModel.ts`                                  | i palazzi mai girati                                                                                                                         |
| `scripts/controlla-piante.ts`                       | usa `layout()` per provare le case                                                                                                           |

Da tenere fermo:

- **Garage:** `GARAGE_AT`, `BASE_ZONE` e `CAR_HOME` in `shared` non cambiano: li usa anche il server.
- **Nomi degli appartamenti:** `a0-2-L` vuol dire «palazzo 0, piano 2, sinistra» e da lì escono bottino, serrature e sigilli
  salvati. I sei palazzi da svaligiare tengono i loro numeri interni: 0, 1, 8, 9, 12, 13. Nella pianta sono `a0`, `a1`…
- **I palazzi che si aprono** hanno le scale a sud e sono profondi 12 m: le case sono disegnate così. Non si girano.
- **Tre palazzi aperti a notte su sei** [deciso]: non cambia.
- **Quota del terreno:** sempre `city.heightAt(x, z)`, mai 0.
- **Uguale per tutti:** auto e passanti seguono l'orologio del server, la città esce dal seme.

## In che ordine

Un ramo e una pull request per riga. Il gioco deve funzionare dopo ognuna.

1. **Strade come elenco di linee, con la mappa di oggi.** Fatto: la città è rimasta identica.
2. **Palazzi con nome, numero e angolo** scritti nei dati, navigazione compresa. Fatto.
3. **La pianta nuova**: strade curve, stradine, terreno, cortili diversi, bordo. Fatto. Dove sta la gente (panchine,
   banchi, giostre, cani) è in `client/src/world/city/places.ts`; cosa c'è nei cortili in `courtyards.ts`.
4. **Edifici da usare**: ci sono già, chiusi (`world/city/small.ts`); mancano i loro punti.
5. **Roba malmessa**, una zona alla volta.
6. **Negozi veri**, quando Phil ha deciso cosa vendono.

I [modelli](modelli.md) si possono fare **intanto**, senza aspettare il codice delle strade.

## Prima di dire che è fatto

- Se la mappa **non** deve cambiare: `npx tsx scripts/impronta-citta.ts uscita.json` prima e dopo, e i numeri sono uguali.
- `node scripts/pianta-citta.mjs`, `npm run piante`, `npm run typecheck`, `npm run build`, `npm run controllo`.
- Due schede: stessa città, stesse auto, stessi palazzi aperti.
- Dal garage a ognuno dei sei palazzi **in macchina fino al portone**, e ritorno col baule pieno.
- Milizia: arriva, parcheggia, insegue in curva e nelle stradine, non si incastra.
- Mappa di carta e lavagna: strade curve, numeri e soffiate al posto giusto.
- Nessun punto da cui si vede la fine della mappa o si cade fuori.
- Fotogrammi al secondo e `renderer.info` prima e dopo, su un PC lento e dentro Discord. Più roba per terra costa: se
  scende, si fanno meno copie lontane.
- Testi in due lingue. Le insegne sono disegni, così non servono.

## Da chiedere a Phil

- Cosa vende ogni negozio, e cosa resta allo Zio Tolea?
- Le casette si potranno svaligiare? Per ora sono chiuse.
- Quali edifici speciali si fanno per primi?
