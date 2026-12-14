# Istruzioni per la mappa nuova

Per chi rifà il quartiere, e il suo Claude. Cosa vuole Phil, la pianta proposta, i modelli che servono e cosa non si deve
rompere. **[deciso]** l'ha detto Phil il 14 dicembre · **[proposta]** si può cambiare · **[aperto]** chiedere a Phil.

## In breve [deciso]

1. La mappa di oggi è **troppo quadrata e simmetrica** e ha **pochi dettagli**. Quella nuova non deve ripetersi.
2. Si **allarga un po'**.
3. Ci vogliono **edifici da usare**: negozi e altra roba che arriverà.
4. **Stradine piccole e malmesse** portano ai portoni.
5. **Niente deve sembrare lindo.**

## Cosa non va adesso

![Dall'alto: quattro riquadri uguali](adesso-dall-alto.jpg)

![Il viale: dritto fino in fondo](adesso-viale.jpg) ![Un cortile: prato vuoto](adesso-cortile.jpg)

- Tre viali per verso, tutti dritti, a −140, 0 e 140: si vede la fine della mappa da qualunque punto.
- Lo stesso cortile copiato quattro volte, con le stesse giostre nello stesso posto.
- Dai portoni si cammina sull'erba: non c'è una strada che ci arrivi.
- I palazzi da soli vanno bene. È quello che c'è **fra** i palazzi che manca.

## La pianta nuova [proposta]

![Pianta nuova](pianta-nuova.svg)

Tutte le posizioni stanno in [`pianta.json`](pianta.json). Per spostare qualcosa si cambia lì e si lancia
`node scripts/pianta-citta.mjs`: ridisegna la pianta e dice se un palazzo finisce su una strada, se un portone resta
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

Si fanno in codice, in `client/src/assets/catalog/citta/`, con `clayMaterial`. Blender è deciso solo per i personaggi.
Prima di farne uno si guarda [`docs/assets.md`](../assets.md): panchine, lampioni, giostre, banchi, orti, box, pozzo,
pergola, piccionaia e cabina elettrica ci sono già e si riusano.

**1 · Servono per montare la pianta**

| Modello                                                                                        | Nome proposto                               |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Torre 16×16, nove o dodici piani                                                               | generata, `world/city/building.ts`          |
| Negozio basso: muri, vetrina, porta, serranda, tettoia                                         | `negozio` (varianti per larghezza)          |
| Insegne senza scritte, col disegno: pane, chiave, forbici, croce, pesce, gomma, boccale, busta | `insegna-negozio`                           |
| Casetta a un piano col tetto di lamiera (tre varianti)                                         | `casetta`                                   |
| Steccato, cancello, muretto di cemento a pannelli                                              | `steccato`, `cancello`, `muro-cemento`      |
| Ponticello sul fosso con la spalletta                                                          | `ponticello`                                |
| Tubi del riscaldamento, anche ad arco sopra la strada                                          | `tubi-calore` (dritto, angolo, arco, rotto) |

**2 · Edifici speciali**: scuola, casa della cultura con le colonne, centrale termica col camino, magazzino con le
banchine, asilo con le finestre murate, pensilina e pompe di benzina, scheletro del cantiere con la gru ferma.

**3 · Roba malmessa, tanta e piccola**

| Dove       | Cosa                                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------------------- |
| Per terra  | toppa d'asfalto, crepa con erba, buca, pozzanghera, tombino, cordolo rotto, solchi, foglie, cartacce      |
| Ai muri    | colatura, intonaco caduto, scritta, tubo del gas giallo, grondaia staccata, parabola, unità esterna       |
| Ai portoni | zerbino di cartone, sedia spaiata, buca delle lettere sfondata, rampa di legno, bacheca con annunci       |
| In giro    | palo della luce storto con i fili, carcassa d'auto sui mattoni, frigo buttato, bancali, vasca per l'acqua |
| Verde      | erba alta, canne, ceppo, albero secco, tronco imbiancato a calce, cespuglio spelacchiato                  |
| Casette    | pollaio, catasta di legna, cuccia, bidone della pioggia, spaventapasseri                                  |

La terza lista è quella che cambia di più l'aspetto. Conviene avere **poche varianti ben fatte e tante copie**.

## Cosa c'è legato alla griglia nel codice

È la parte difficile: molti file danno per scontati viali dritti e quattro cortili.

| File                                                | Cosa dà per scontato                                                                       |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `client/src/world/city/plan.ts`                     | `ROADS`, `BLOCKS`, `HALF`; i numeri dei palazzi escono da una formula su gruppi di quattro |
| `world/city/streets.ts`                             | strade come scatole dritte; fermate, siepi e lampioni lungo gli assi                       |
| `world/city/terrain.ts`                             | il piatto sotto le strade, le piazzole e la scarpata calcolati dagli assi                  |
| `world/city/courtyards.ts`                          | un solo cortile, ripetuto                                                                  |
| `world/city/building.ts`, `inBuilding` in `city.ts` | palazzi mai girati                                                                         |
| `world/nav.ts`                                      | griglia fissa a 163 m; un palazzo girato bloccherebbe tutto il rettangolo che lo contiene  |
| `npc/militia.ts`                                    | **una copia sua di `ROADS`**; dove parcheggia, da dove arriva e gli incroci in cui cerca   |
| `npc/life.ts`                                       | cortili scritti a mano (±70); auto, filobus e passanti vanno solo dritti                   |
| `game/mapModel.ts`                                  | la mappa di carta disegna i viali come strisce dritte                                      |
| `scripts/controlla-piante.ts`                       | usa `layout()` per provare le case                                                         |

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

1. **Strade come elenco di linee, con la mappa di oggi.** `plan.ts` dà strade, incroci e uscite; milizia, traffico, terreno e
   mappa di carta li chiedono a lui. Alla fine si deve vedere **tutto come prima**: così si sa che niente si è rotto.
2. **Palazzi con nome, numero e angolo** scritti nei dati, navigazione compresa. Ancora la mappa di oggi.
3. **La pianta nuova**: strade curve, stradine, terreno, cortili diversi, bordo.
4. **Edifici da usare**, chiusi, coi loro punti.
5. **Roba malmessa**, una zona alla volta.
6. **Negozi veri**, quando Phil ha deciso cosa vendono.

I modelli delle tre liste si possono fare **intanto**: stanno nel catalogo e si guardano in `/assets.html`.

## Prima di dire che è fatto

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

- La pianta va bene? Cosa spostare?
- Cosa vende ogni negozio, e cosa resta allo Zio Tolea?
- Le casette si potranno svaligiare? Per ora sono chiuse.
- Quali edifici speciali si fanno per primi?
