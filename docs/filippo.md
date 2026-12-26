# La todo di Filippo

Lavoro chiesto da Davide a Filippo. Come si consegnano i modelli: `docs/assets.md`, «Modelli fatti in Blender». Stile:
plastilina sotto filtro VHS, `clayMaterial`, davanti +x, origine a terra, niente look presi da giochi esistenti. Ogni
modello va nel catalogo (`client/src/assets/catalog/`) e in `docs/assets.md`. Quando una cosa è fatta: `[x]`, il ramo
e dove sta.

## Da fare

- [ ] **Navi: i modelli della cartina [chiesto da Davide, 19 dicembre]** (la cartina e la spiegazione sono in
      `docs/mappa/navi/README.md`). Il porto, le navi, i blocchi operai e le case basse ci sono già.
  - **gli edifici, da fuori: fatti** il 21 dicembre da Phil in codice (ramo `navi-cartina`, `catalog/navi/citta.ts`).
    Restano da fare **gli interni** (banca, municipio, chiesa…):
    - il **municipio** a tre piani con la scalinata, la bandiera e l'orologio;
    - la **banca** con gli sportelli a grate, la porta blindata del caveau e il caveau con le cassette;
    - il **mercato coperto** con le bancarelle e i teloni;
    - la **stazione della milizia** di Navi;
    - la **posta**, la **mensa**, il **circolo** della fabbrica e la **scuola**;
    - la **chiesa** ortodossa piccola con la cupola di lamiera e il campanile;
    - la **torre dell'acqua** di cemento con la scaletta;
    - il **distributore di benzina** con la pompa e il gabbiotto;
    - il **cantiere delle barche** con lo scivolo, le barche a secco sui cavalletti e il capanno.
  - **dentro: fatti** municipio, mercato e chiesa il 23 dicembre (ramo `navi-aperta`, `world/navi/interni.ts`,
    `blender/navi/interni.py`) e la banca col colpo; con loro la roba nuova e i custodi qui sotto:
    - nel municipio la scrivania del sindaco, gli schedari, il ritratto, i timbri;
    - nella banca il bancone, la cassaforte grande e le cassette di sicurezza;
    - nella chiesa l'iconostasi, le icone e i candelieri.
  - **la collina: fatta** il 21 dicembre (stesso ramo):
    - i **filari di vigna** coi pali, le **cassette dell'uva** e la **tettoia del torchio**;
    - la **strada sterrata** e il **muretto a secco**;
    - i **lampioni bassi di campagna**.
  - **la roba nuova:**
    - **icone**, **candelieri d'argento**, **mazzette di banconote**, **sacchi della banca**, i **timbri** del
      municipio, la **cassa dei soldi del mercato**.
  - **le persone nuove** (`blender/persona/`): il **custode del municipio**, la **guardia della banca**, il **pope**,
    le **vecchie del mercato**.
  - **per strada:** la **bandiera** e il **pennone**, la **bacheca dei manifesti**, i **cassonetti**.

- [x] **Le sei villette nuove, dentro e fuori [chiesto da Davide, 19 dicembre]** (le piante e la spiegazione sono in
      `docs/mappa/villette/README.md`). Prendono il posto della casetta di oggi (`blender/villette/casa.py`).
      Tutte tengono gli stessi punti: porta col chiavistello, finestrella della cantina, botola, stufa, televisore,
      telefono, cuccia col cane.
  - **1. La casa lunga col portico: fatta** il 21 dicembre da Phil (ramo `ville-nuove`), modelli e gioco:
    `blender/villette/case.py`, asset `casa-portico`, 10 × 8. Restano fuori il fienile e la stanza buona chiusa:
    - la casa bassa 16 × 7, intonaco bianco con lo zoccolo azzurro, tetto di tegole;
    - il **portico di legno** con le colonnine intagliate;
    - il **pozzo** col secchio, la **pergola** d'uva, il **fienile**;
    - dentro: la porta della **stanza buona** con la serratura, i **tappeti alle pareti**, la **cassapanca della
      dote**, la **vetrina col servizio buono**.
  - **2. La casa con la soffitta: fatta** il 21 dicembre da Phil (ramo `villetta-soffitta`), modelli e gioco:
    `blender/villette/soffitta.py`, asset `casa-soffitta` e `serra`. È 10 × 8 come la casetta:
    - la casa a due piani, il tetto ripido di lamiera, l'**abbaino** (l'anta non si muove: ci si passa col tasto E);
    - la **scala di legno** dentro;
    - la **grondaia** su cui ci si arrampica;
    - la **serra** di vetri e plastica.
  - **3. La casa del funzionario: fatta** il 23 dicembre da Phil (ramo `villette-quattro`), modelli e gioco:
    - la casa di mattoni rossi col balcone;
    - il **muro di cinta alto** coi cocci di vetro e il **cancello di ferro**;
    - il **garage** con la porta basculante e la **Volga** (una berlina nera da funzionario, nostra);
    - il **gazebo**;
    - dentro: la **cassaforte a combinazione**, la **scrivania**, il **servizio di cristallo**, il **televisore a
      colori**, il **calendario** con la combinazione dietro.
  - **4. La casa del vignaiolo: fatta** il 23 dicembre da Phil (ramo `villette-quattro`), modelli e gioco:
    - la casa piccola 11 × 8 sul pendio;
    - la **cantina scavata nel pendio** con la **porta a volta** di legno e il **lucchetto grosso**;
    - dentro la cantina: le **botti** grandi e piccole, le **nicchie con le bottiglie**, il **torchio**, il
      **letto del vignaiolo**.
  - **5. La casa da finire: fatta** il 23 dicembre da Phil (ramo `villette-quattro`), modelli e gioco:
    - il piano terra intonacato e il **primo piano grezzo**, coi mattoni a vista e i ferri dai pilastri;
    - il **ponteggio** con le tavole (una che cede);
    - la **scala di cemento** senza ringhiera;
    - in cortile i **bancali di mattoni**, i **sacchi di cemento**, la **betoniera**, il **generatore** e la
      **baracca degli attrezzi**;
    - di sopra il **materasso** fra i sacchi.
  - **6. La casa del meccanico: fatta** il 23 dicembre da Phil (ramo `villette-quattro`), modelli e gioco:
    - l'**officina** (rifatta il 26 dicembre per **Ponchutov**, ramo `ponchutov`, con l'**auto piantata nel muro**);
    - in cortile i **rottami**, le **gomme**, una **macchina sui mattoni** e il **motore sul cavalletto**;
    - le **batterie**;
    - in cucina la **cassa** dei clienti.
  - **le persone nuove** (`blender/persona/`): il **funzionario** in pigiama, il **vignaiolo**, il **meccanico** in
    tuta sporca, il **figlio muratore**.
