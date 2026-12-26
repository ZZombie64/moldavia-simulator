# Il colpo alla banca di Navi

Costruito il 23 dicembre 2026 dal progetto pensato con Phil. **[deciso]** l'ha detto Phil, **[proposta]** è da
confermare. I numeri sono da tarare in gioco. Quello che segue è il progetto: dove il gioco è diverso vale questa sezione.

**Dal 24 dicembre 2026 la parte in silenzio, la pianta della banca e i passi del colpo sono in `docs/colpo-silenzioso.md`**,
che vince su quanto scritto qui (niente più tre piante fisse, i sacchi non nascondono più da soli).

## Com'è venuto

- **Setup, più strade per ognuno** [deciso: Phil, 24 dicembre, «troppo lineari e guidati»; quali strade e i numeri:
  proposta]. Ne basta una, in qualsiasi ordine:

  | Setup        | Una strada                                                   | L'altra                                                          |
  | ------------ | ------------------------------------------------------------ | ---------------------------------------------------------------- |
  | Armi         | il furgone, circa due notti su cinque                        | la cassa dei contrabbandieri: nel colpo metà munizioni di scorta |
  | Auto di fuga | di forza: veloce, ma suona l'antifurto                       | con le pinze addosso: 6 secondi in più, in silenzio              |
  | Trapano      | quello nuovo, in un cantiere                                 | quello vecchio, in un altro: 35% più lento, s'inceppa prima      |
  | Sopralluogo  | cinque foto di giorno                                        | di notte, le piante sul tavolo del consiglio in municipio        |
  | Silenziatori | un termosifone al tornitore, pronti un'altra notte           | 800 lei, subito                                                  |
  | Mirini       | come i silenziatori, al posto loro                           | 800 lei, subito                                                  |
  | Sacchi       | uno scatolone, dietro la farmacia o dietro la chiesa di Navi | —                                                                |
  | Moto         | solo in cinque: parcheggiata in città, si accende coi fili   | —                                                                |

  La cassa c'è sempre quando il furgone non gira: le armi si possono cercare ogni notte. Van e auto si consegnano davanti
  al garage, il resto si porta alla base.

- **Voci, non istruzioni** [proposta]: la lavagna dice le strade e le voci di stanotte («l'ha lasciata qua, o forse là»: un
  posto è vero, l'altro no; dei due trapani non si sa quale sia quello buono). Non ci sono più i passi né il segnale sul
  punto: il segnale compare solo su quello che si è già visto da vicino (20 m) o lasciato a terra. Il furgone si segna
  entro 60 m, prima si sa solo per dove è passato. **Mai alla cieca** resta: una voce c'è sempre.
- **Sacchi per cadaveri** [deciso: preparazione, al massimo due a testa durante il colpo]. Nel colpo si tiene E su una guardia stesa: finisce nel sacco e le altre non la notano
  più [proposta]. Facoltativi; dopo un colpo riuscito vanno ripresi.
- **Visuale da fuori** (V) anche sui mezzi da rubare: moto, furgone e auto della fuga. Chi sta seduto viene rimpicciolito
  quanto basta per stare sotto il tetto, cappello compreso (`sitOn` in `characters/sit.ts`).
- **Furgone:** l'interno sta a parte dal guscio (`blender/van-armi/interni.py`); volante e lancetta si muovono.
- **Arredo della banca:** i modelli in `blender/banca/arredi.py`, le posizioni in `client/src/heist/arredo.ts`. Sta tutto
  lungo le pareti e lontano dalle porte. In mezzo alle stanze ci sono solo ripari (panche, scaffali, banchi, tavoli): le
  guardie li aggirano. Quando sentono o vedono qualcosa lo dicono, con la frase scritta in basso.
- **L'oro nell'auto conta solo se l'auto torna** davanti al garage. Se l'auto finisce nel lago, il bottino si ritrova sulla
  riva del quartiere e si porta a mano.
- **Il ponte** si alza solo dalla campata di Navi, che così fa da rampa. Si salta fin verso i 17 secondi dall'ordine; dopo
  si riabbassa dalla garitta, e non si rialza più.
- **Dopo il colpo si rifà tutto** [deciso per il trapano]: riuscito, si azzerano tutti i setup e la banca cambia; fallito, si
  perdono armi, auto e trapano [proposta].
- **Oro** [deciso: da soli meno, guadagni bassi, samovar 2.000]: 4 pile da due carichi a persona, 200 lei a carico
  [deciso: Phil, 25 dicembre; prima 300]. In tutto 3.600 lei da soli, 5.200 in due, 6.800 in tre, 8.400 in quattro, 10.000 in cinque, più quello che c'è
  nelle cassette di sicurezza. Si portano 3 carichi a testa, il Forte 5.
- **Si paga chi torna** [deciso: Phil, 25 dicembre; numeri: proposta]: si può fare avanti e indietro quanto si vuole, ma
  ogni giocatore che rientra in garage fa pagare al massimo 8 carichi, più uno delle cassette (`heistPay`). In due rimasti di
  cinque si prende quello che si prende in due: 3.200 lei d'oro e non 8.000. Il samovar vale sempre 2.000. Per confronto,
  dal ricettatore una casa ricca svuotata rende in media 700 lei, una villetta 1.160, una casa normale 260.
- **Due porte da trapanare** [deciso]: la porta corazzata del corridoio, poi il caveau. Il trapano si prende dal baule, si
  monta, si smonta e si riporta in spalla. Battere il codice prima dell'allarme fa rientrare metà dei perni del caveau: il
  trapano ci mette il 40% del tempo [proposta].
- **La stanza delle cassette** [deciso: Phil, 24 dicembre; il disegno è proposta]: pareti piene di cassette numerate, le sei
  da forzare sono d'ottone col sigillo rosso, una cancellata col varco aperto, il tavolo di consultazione. Le sbarre fermano
  chi cammina, non gli sguardi né i colpi.
- **L'oro delle cassette di sicurezza è un extra** [deciso: Phil, 24 dicembre]: non occupa posto nel borsone e non toglie
  lingotti al caveau, si aggiunge al resto.
- **Il samovar si trascina** [deciso] come la roba pesante, dalla teca al baule, e passa le porte con chi lo tiene.
- **Assalto a ondate** [deciso] (`server/src/assalto.ts`): squadre con ruoli (chi spara, chi avanza, chi aggira), ripari,
  lacrimogeni e chi va a fermare il trapano. Quanti sono dipende da ondata e giocatori (`waveSize`).
- **Vi sommergono** [deciso: Phil, 25 dicembre; numeri: proposta]: la prima ondata è di 14 da soli e 38 in cinque, dentro
  insieme da 7 a 19. A ogni spinta entrano fino a quattro squadre, ognuna da un lato diverso.
- **Entrano da più parti** [deciso: Phil, 25 dicembre; il disegno: proposta]: le due porte, le **grate del soffitto** (ci si
  calano) e i **muri che fanno saltare**. Due secondi prima la grata trema o il muro sputa polvere. Scudi e tank dal soffitto
  non scendono. Con l'allarme si sbloccano le uscite di sicurezza: caveau e porta corazzata si raggiungono da più lati.
- **Si vedono entrare** [deciso: Phil, 25 dicembre]: dalle porte e dai muri saltati arrivano di corsa da fuori, uno dietro
  l'altro; dalle grate scendono con la corda (`ROPE_MS`). Mentre entrano non sparano, ma si possono colpire.
- **Si sentono entrare** [deciso: Phil, 25 dicembre]: grida, radio, colpo in canna, guanti sulla corda, stivali, macerie, la roba
  addosso a chi corre; un verso di chi è preso e di chi cade (`sfx.rope`, `boots`, `rubble`, `kit`, `grunt`).
- **Il doppio di vita e di danno** [deciso: Phil, 25 dicembre]: vale per tutte le guardie, in banca e in strada (`HP`,
  `BANK_DMG`, `STREET_HP`, `STREET_HURT`); all'auto fanno il danno di prima. La visiera del tank regge 24 colpi (erano 14).
  **Supera il «una volta su due» qui sotto**: nelle partite simulate il gruppo medio arriva all'oro di rado.
- **Meno male a colpo, ma vi vengono addosso** [deciso: Phil, 25 dicembre]: dentro la banca il danno scende di un quarto
  (`BANK_DMG`), la mira sale del 20% (`SHARP`) e la cadenza pure (`PACE`, in `assalto.ts`). A ogni cambio di posto si fanno
  sotto, preferiscono la stanza dove siete, da feriti si nascondono solo il tempo di ricaricare. Resta indietro solo il
  vecchio dei monitor. In strada è tutto come prima.
- **Chi insegue regge più colpi** [deciso: Phil, 25 dicembre]: i militi delle volanti hanno la vita di quelli in piazza,
  quattro colpi di pistola. Prima il primo colpo li stendeva sempre.
- **La porta del caveau aperta ripara** [deciso: Phil, 25 dicembre]: sta ad angolo retto e ferma passi, colpi e sguardi, vostri
  e loro (`vaultLeaf` in `shared/src/heistPlan.ts`).
- **Quattro piante nuove** (navata, anello, elle, fascia), fatte per difendersi da più lati, con una sala larga e i ripari.
- **Vita e danno non crescono con la banda** [deciso: Phil, 25 dicembre]: ogni guardia e ogni milite, in banca e in strada, ha
  sempre la vita e il danno (`BANK_DMG`, `FOE_DMG`) di quando si gioca da soli. In più persone ne arrivano di più e più in
  fretta. **Supera la parte su vita e danno qui sotto.**
- **Uguale per tutti, da uno a cinque** [deciso: Phil, 25 dicembre; prima era il 75%]: un gruppo medio arriva all'oro **una
  volta su due**, in quanti si è. I militi hanno più vita per ogni persona oltre la prima; il danno dei loro colpi in banca
  (`BANK_DMG`, allora 0,33 · 0,48 · 0,58 · 0,62 · 0,60) era tarato con partite simulate (`npx tsx scripts/partite.ts`). Conta chi è
  ancora in gioco. Le munizioni di scorta in auto crescono con voi (2 più 2 a testa).
- **Chi cade non blocca il passaggio** [deciso]; i militi stesi spariscono dopo 14 s, e ne restano al massimo 12 [proposta].
- **L'auto della fuga** ha il portellone che si apre: trapano, munizioni e medicazioni si prendono da lì, l'oro si carica lì.
- **Munizioni** [deciso: Phil, 24 dicembre]: 120 colpi per la pistola e 250 per la mitraglietta (prima 90 e 210).
- **Il vetro degli sportelli** [deciso: Phil, 24 dicembre]: è trasparente, i colpi passano nei due sensi e la lastra presa
  va in pezzi, sette lastre in tutto. Resta rotta per tutti. Una lastra che si rompe si sente a 9 m, anche col
  silenziatore; dal buco non si passa: il bancone resta chiuso [proposta].
- **Il sopralluogo ha la lista** [deciso: Phil, 24 dicembre]: di giorno, vicino alla banca o se lo si segue, lo schermo dice
  quali foto ci sono, quali mancano e dove cercarle. L'uscita sul retro si fotografa anche da fuori, da dietro la banca.
- **Medicazioni e munizioni segnate** [deciso: Phil, 24 dicembre]: a sopralluogo finito, foto o piante, nel colpo si vede dove sono
  quelle rimaste in banca.
- **Ogni medicazione in banca vale due usi** [deciso: Phil, 25 dicembre]: resta al suo posto finché non sono finiti, e la scritta
  dice quanti ne restano. Quelle nel baule dell'auto restano da un uso l'una.
- **Telecamere segnate** [deciso: Phil, 25 dicembre]: fotografata una telecamera, o prese le piante, nel colpo si vede sempre
  dove sono quelle accese, anche attraverso i muri. Spariscono se si rompono, se si spengono o quando scatta l'allarme.
- **La grafica del colpo** [ordine di Phil, 24 dicembre: fatta apposta; com'è: proposta] (`client/src/heist/hud.ts`): a sinistra
  a che punto si è, gli obiettivi, i facoltativi a parte e le scorte; in alto in mezzo se si è ancora in silenzio, con le
  risposte al cercapersone e il sospetto, oppure l'ondata, e il trapano; in basso a sinistra vita, borsone, silenziatore e
  sacchi; a destra i compagni. I segnali hanno un disegno e la distanza; fuori vista diventano frecce.
- **La musica** [deciso: Phil, 24 dicembre]: in silenzio suona «Wet Concrete Steps»; quando scatta l'allarme entra il rave,
  per ora nella versione «da stadio»: melodia subito, pianoforte e cori, un giro di 102 secondi (`suoni/colpo_stadio.py`).
- **Rumore:** nel colpo conta solo l'allarme della banca, il quartiere dorme.

Non fatti, rispetto al progetto: clienti e direttore di
giorno, suggerimenti per radio, obiettivi sulla pianta (M), telo sulla lavagna, danni
dell'auto rubata che restano nel colpo, passamontagna.

## In breve

- **Come i colpi di GTA 5** [deciso]: prima i setup, poi il colpo. I setup si fanno nelle notti normali.
- **Il colpo è una missione** [deciso]: si sceglie prima che cominci la notte, quando si ha tutto. Il tempo è fermo, gli
  appartamenti sono chiusi, il gioco dice dove andare. È più lineare e guidato di una notte normale.
- **Comincia silenzioso, può diventare rumoroso** [deciso]. Rumoroso è più difficile: è la punizione per aver sbagliato.
- **Fallisce solo se tutti sono morti o arrestati** [deciso]. Se ne esce anche uno solo, è riuscito con quello che porta.
- **Mai alla cieca** [deciso]: la lavagna spiega come ottenere ogni cosa, e nel colpo gli obiettivi sono sempre a schermo.
- **Mai bloccati** [deciso]: ogni ostacolo si supera anche senza il ruolo giusto, solo peggio.

## La lavagna del colpo

- È una **seconda lavagna** nel garage, separata da quella delle notti [deciso].
- Una bacheca di sughero con la foto della banca, la pianta, biglietti e filo rosso [proposta]. A ogni setup finito
  compaiono la foto e il timbro «FATTO».
- Se stanotte gira il van, un biglietto dice in che zona l'hanno visto [proposta].
- Da qui si scelgono i **ruoli** e si fa partire il colpo, solo con tutta la banda pronta.
- Prima di sbloccarsi è coperta da un telo. Si sblocca dal grado «Pezzi da novanta», lo stesso del ponte, con una
  telefonata di Prigozhin [proposta].

### Le schede dei setup [deciso che ci siano; com'è fatta: proposta]

(Il progetto di partenza: dal 24 dicembre le schede danno strade e voci, vedi «Com'è venuto».)

Guardando un setup sulla lavagna si apre la sua scheda, con: **a cosa serve**, **dove si trova**, **come si prende** passo
per passo, **un consiglio** e **a che punto siete**. Quello che si può fare stanotte è evidenziato.

| Setup            | Dove                                                           | Come                                                       | Consiglio                                                      |
| ---------------- | -------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------- |
| **Van armi**     | «Stanotte gira in zona…», o «Stanotte non c'è, riprova domani» | Fermarlo, far scendere l'autista, guidarlo al nascondiglio | Mettetevi di traverso: se sparate, l'autista chiama la milizia |
| **Auto di fuga** | La zona dov'è parcheggiata stanotte                            | Forzarla, accenderla, portarla al nascondiglio             | Le botte che prende adesso le ha anche nel colpo               |
| **Trapano**      | Il cantiere giusto, segnato sulla mappa                        | Entrare, trovarlo, caricarlo in macchina                   | Pesa: portate l'auto vicino                                    |
| **Sopralluogo**  | La banca di Navi, di giorno                                    | Entrare da clienti e fotografare le cose della lista       | Non state fermi davanti alle guardie                           |
| **Silenziatori** | Il tornitore, fuori dalla fabbrica di Navi                     | Portargli i pezzi, tornare la notte dopo                   | Facoltativi, ma senza ogni sparo fa scattare l'allarme         |
| **Mirini**       | Lo stesso tornitore                                            | Si scelgono sulla lavagna al posto dei silenziatori        | Facoltativi: armi al 20% in più, ma ogni sparo si sente        |

- Dalla scheda si **segue** un setup: durante la notte il segnale appare sulla mappa e il passo da fare in un angolo dello
  schermo. Si può smettere di seguirlo quando si vuole.

### Le spese facoltative [decise da Phil, 25 dicembre; numeri: proposta]

Sulla lavagna del colpo, di giorno e coi soldi della cassa. Nessuna è obbligatoria e valgono per un colpo solo, riuscito o
no; se in banca non ci si è mai entrati restano pagate. Niente debiti né rate.

- **Lamiere** (600 lei, o un samovar di notte; si prendono da Ponchutov): l'auto della fuga prende il 25% di danni in meno.
- **Basista** (600 lei): la missione segna solo le cassette di sicurezza con dentro l'oro.
- **Giubbotti** (250, una volta per tutta la banda [deciso: Phil, 25 dicembre; prima 300 a testa]): 50 di vita in più a testa.
- **Riserva come si deve** (800): se l'auto della fuga è andata, ne aspetta una uguale e intera.

## I setup

| Setup            | Serve per forza?         | Come si fa                                                                                                |
| ---------------- | ------------------------ | --------------------------------------------------------------------------------------------------------- |
| **Van armi**     | sì                       | Gira per strada a caso, **non tutte le notti** [deciso]. Si ferma, si prende e si porta al nascondiglio   |
| **Auto di fuga** | sì                       | Un'auto veloce da rubare [deciso] e portare al garage                                                     |
| **Trapano**      | sì                       | Da rubare [deciso] in un cantiere, ogni volta in un posto diverso                                         |
| **Sopralluogo**  | no, ma si cerca di più   | Di giorno, da clienti: si fotografano caveau, telecamere, guardie, quadro dell'allarme e uscita sul retro |
| **Silenziatori** | no, ma lo stealth è duro | Si portano i pezzi a un tornitore e si ritirano la notte dopo [setup deciso, come si fa: proposta]        |

- I setup si fanno in qualsiasi ordine e restano fatti da una notte all'altra. L'auto della banda non si usa nel colpo.
- **Il van** [proposta]: passa circa una notte su tre. Se si spara o si sperona, l'autista scappa e chiama la milizia; se
  si ferma piano (di traverso, al semaforo, con l'arma puntata) scende e basta. Se sfugge, ripassa un'altra notte.
- **Il tornitore** sta fuori dal cancello della fabbrica di Navi, perché dentro la fabbrica non si entra ancora
  [proposta].

### L'auto di fuga

- **Simile a una Citroën BX** [deciso]: berlina a due volumi degli anni 80, tutta spigoli, muso basso e a cuneo, fari
  rettangolari, vetri grandi, montante dietro largo, ruote dietro mezze coperte, fascioni di plastica scura.
- **Niente marchio né nome vero** [proposta]: il gioco è pubblico, come per la berlina della banda.
- **Dopo il colpo** [deciso, 24 dicembre]: riuscito il primo, si compra da Ponchutov e si usa al posto della berlina
  (`docs/auto/README.md`, sezione 8).
- **Le sospensioni ad aria** [proposta]: chi guida la alza (K) e la abbassa (J). L'idea di partenza: da ferma sta bassa, all'accensione si alza piano. In strada è morbidissima, tiene
  bene a forte velocità e assorbe il salto del ponte.
- **Il modello** (rifatto il 23 dicembre, proporzioni e interni di nuovo il 24): `blender/auto-fuga/carrozzeria.py`, con cerchi e volante a una razza suoi. Fuori
  le proporzioni vengono da foto di una BX della prima serie: passo 2,65 (asse dietro a −1,27, solo per quest'auto),
  lunotto quasi coricato, ruota dietro mezza coperta, paraurti in tinta. Tiene asse davanti, posti, mozzo del volante, specchietti e nomi dei pezzi mossi (leva, pedali, lancette, vetri) della berlina.

## La banca

- **Fuori è stata rifatta** [deciso: Phil, 24 dicembre; prima restava l'edificio che c'era]: portico a quattro colonne coi
  leoni, inferriate, e dietro la porta di servizio che prima non si vedeva (`banca-navi`, `blender/banca-navi/banca_navi.py`).
- **Dentro è un interno separato sotto la mappa** [deciso]. Si passa dalle porte con uno stacco breve. Le finestre sono
  smerigliate, perché da lì la città non si vede [proposta].
- **Non è sempre uguale** [deciso]. Cambia dopo un colpo riuscito e resta ferma finché non lo si fa [proposta]:
  - tre piante, con il caveau in cantina, dietro gli uffici o in fondo al corridoio;
  - da 4 a 6 guardie, operatore compreso, con posti e giri diversi [una in meno: Phil, 25 dicembre];
  - posto delle telecamere, del quadro dell'allarme e del biglietto col codice;
  - quali porte sono blindate e chi ha la chiave;
  - uscita sul retro libera, chiusa o sorvegliata.
- Quello che si è **fotografato** è segnato nel punto esatto. Quello che non si è fotografato ha comunque un obiettivo e
  la zona dove cercarlo: si perde tempo, ma si sa sempre cosa fare [proposta].

Stanze: atrio con gli sportelli, uffici, direzione, stanza delle guardie coi monitor, corridoio di servizio, cassette di
sicurezza, anticamera e caveau, retro.

### Il caveau

- **Lingotti d'oro** [deciso]: pesano. Chi è più carico va più piano, quindi si sceglie fra un altro giro e scappare.
- **Il samovar d'oro** [deciso]: uno solo, in una teca al centro. Vale più di tutto il resto, ma si porta a due mani e
  senza sparare [proposta]. Dopo il colpo si vende o si mette in mostra nel garage [proposta].

## La missione, passo per passo

1. **Garage:** ruoli scelti, si caricano armi, trapano e silenziatori nell'auto rubata.
2. **Viaggio:** si va a Navi. Per questa volta il ponte è giù, senza pagare.
3. **Entrata:** dal retro o dal davanti.
4. **Dentro:** telecamere, guardie, allarme, chiave o codice.
5. **Caveau:** si apre col codice, o col trapano.
6. **Bottino:** lingotti e samovar fino all'auto.
7. **Fuga:** tutta in auto [deciso], da Navi al garage passando il ponte.
8. **Conto:** cosa si è portato via, chi ce l'ha fatta, il ritaglio di giornale sulla lavagna.

### Gli obiettivi a schermo [deciso che ci siano; come: proposta]

- **In alto a sinistra**, sempre visibile: l'obiettivo di adesso, grande, e sotto i passi che mancano con la spunta.
- **Un segnale nel mondo**, con la distanza, sul punto dove andare. Se due cose si possono fare insieme, sono due segnali.
- **Il piano B è scritto:** «Apri il caveau: trova il codice in direzione, **oppure** usa il trapano». Se cade chi ha il
  ruolo giusto, l'obiettivo si riscrive da solo con l'altra strada.
- **Chi fa cosa:** accanto al passo c'è il ruolo che lo fa meglio, e il nome di chi lo sta già facendo.
- **Se cambia qualcosa si vede:** scatta l'allarme, scritta grande «VI HANNO SCOPERTI» e obiettivi nuovi.
- **Da vicino** compare il tasto e quanto ci vuole: «E: trapana (90 s)».
- **Se state fermi troppo** sullo stesso passo arriva un suggerimento per radio.
- **Tasto per rileggere:** la pianta (M) mostra tutti gli obiettivi, e quelli facoltativi segnati come tali.

Esempio:

> **ENTRATE NEL CAVEAU**
> ☑ Spegnete le telecamere (Hacker)
> ☐ Trovate il codice in direzione, oppure usate il trapano
> ☐ Prendete l'oro
> ☐ _Facoltativo:_ il samovar d'oro

### Silenzioso e rumoroso

|             | Silenzioso                              | Rumoroso                                           |
| ----------- | --------------------------------------- | -------------------------------------------------- |
| **Guardie** | fanno il giro, si evitano o si stendono | sparano, ne arrivano altre                         |
| **Caveau**  | codice e chiave, veloce                 | la serratura si blocca: solo trapano, da difendere |
| **Milizia** | non sa niente                           | arriva a ondate sempre più dure                    |
| **Fuga**    | si esce tranquilli, vi scoprono dopo    | posti di blocco, inseguimento e ponte che si alza  |

- **Fa scattare l'allarme:** guardia che chiama, telecamera, sparo sentito, corpo trovato, filo sbagliato.
- **Si può rimediare** [proposta]: chi vi vede ci mette 2–3 secondi a chiamare. Se lo si ferma, resta tutto silenzioso.

### La moto del quinto [deciso: Phil, 24 dicembre; i numeri: proposta]

L'auto della fuga ha quattro posti. In cinque serve un setup in più: rubare la **moto col sidecar**. In quattro o meno non
serve e nel colpo non c'è.

- **Il furto:** ogni notte è in uno di quattro posti della città. Si accende coi fili (6 secondi, 3 lo scassinatore) e si
  porta davanti al garage. Senza, in cinque il colpo non parte e la lavagna dice perché.
- **Nel colpo** aspetta fuori dal garage. La guida uno qualsiasi, da solo; la barchetta è per l'oro: fino a 6 carichi, che si
  vedono dentro. Si carica da vicino e da fermi.
- **La fuga:** sfonda i blocchi leggeri, salta il ponte alzato, buca sui chiodi per conto suo. Chi cade nel lago torna a riva
  con la moto. Chi viene steso in sella cade, la moto resta lì e la può riprendere chiunque.
- **L'oro della moto conta solo se la moto torna.** Finché chi la guidava è in gioco gli altri lo aspettano; se è fuori, il
  colpo finisce senza quell'oro.
- **Guida:** 0–70 km/h in circa 6 secondi, punta circa 100. Con SPAZIO scivola di dietro; contro un muro striscia. Dal
  25 dicembre moto, furgone e auto da rubare hanno la stessa base di guida: «La guida rifatta» in `docs/design.md`.

- **Dopo** [deciso da Phil, 26 dicembre]: se il colpo riesce con la moto preparata, Ponchutov ne vende una alla banda per 5.000
  lei (`HeistPrep.moto`, `GANG_MOTO`).

### La fuga [deciso: tutta in auto; il resto: proposta]

- **Lo stealth** [da migliorare: Phil, 24 dicembre; come: proposta]:
  - **I passi si sentono:** correndo in mezza banca (9 m), camminando solo lì accanto (2,6 m), accovacciati mai. Attraverso un
    muro meno della metà; le suole comprate aiutano. Le guardie alle spalle non vedono, sentono.
  - **Si vede chi ha notato cosa:** un «?» sopra la guardia con la barra che si riempie, un «!» rosso con la chiamata che
    avanza. Finché non è piena si può fermare.
  - **Una guardia che perde di vista** va dove vi ha visti, e per 40 secondi resta sul chi vive. Il giovane si accorge prima,
    il vecchio dopo; con la torcia accesa si è visti da un po' più lontano.
  - **Entrando non c'è nessuno ad aspettarvi** [deciso: Phil, 25 dicembre; i numeri: proposta]: le guardie partono da stanze che
    dalle due porte non si vedono, quando si può, e cominciano il giro da 5 a 15 secondi dopo. Per 3 secondi chi entra si
    nota molto più piano.
  - **Vedono poco lontano e ci mettono tanto** [deciso: Phil, 25 dicembre; i numeri: proposta]: le guardie fino a 6,5 m, 3,5 se si
    è accovacciati (erano 12,5 e 7), e 4 secondi di base per riconoscere qualcuno (erano 1,4); corpi, sacchi, trapano e
    telecamere rotte li notano a 5,5 m (erano 9). Le telecamere arrivano a 5,5 m (erano 10) e ci mettono 3,5 secondi (era 1,1),
    4 per un corpo.
  - **Il fischio** (C): la guardia più vicina entro 11 m viene a vedere.
  - **La presa da dietro** la tiene ferma finché si tiene E; se la si lascia a metà, grida.
  - **Un corpo:** chi lo vede corre a guardare, e chiama solo quando è lì.
  - **Le telecamere** hanno un ventaglio di luce per terra che mostra dove guardano: diventa rosso se vi vedono.
- **Silenziosi:** il ponte è giù e la milizia non sa niente. Si torna guidando normale, senza dare nell'occhio.
- **Rumorosi:** volanti dietro e posti di blocco per Navi. Il guardiano del ponte riceve l'ordine di alzarlo, e il ponte
  comincia a salire mentre arrivate: **si salta con l'auto**.
- **Se non si salta,** nessuno resta bloccato: uno scende e lo riabbassa dai comandi della garitta, mentre gli altri lo
  coprono. Chi cade nel lago torna a riva dal lato di Navi, e lì trova un'altra auto, peggiore.
- **Dall'altra parte** si seminano le ultime volanti e si entra in garage. Con la milizia addosso la saracinesca non si apre.

### Il rumoroso rifatto [ordine di Phil, 24 dicembre; il disegno e i numeri: proposta]

**L'assalto** dura di più e ha un ritmo: `calma` (7 s, si ricarica) → `arrivo` (5 s: sirene, ordini, luci dalle porte) →
`assalto` (90 s la prima, fino a 150; entrano a squadre finché dura, con un tetto di quanti stanno dentro) → `ritirata`
(7 s: chi resta indietreggia sparando e se ne va). Le pause sono corte apposta [deciso: Phil, 25 dicembre].

**Come combattono:** si coprono a vicenda (uno spara, uno avanza), ricaricano, chiamano, si ritirano se feriti, fanno
irruzione da più lati insieme. Ognuno si riconosce da come si muove.

| Chi   | Da quando                   | Come si affronta                                                                                                                                                                                                      |
| ----- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scudo | 2ª ondata                   | davanti i colpi si fermano sullo scudo, che si crepa e dopo circa 34 colpi di pistola si spacca: resta stordito 1,3 s. Di lato, da dietro o mentre spara è scoperto. I compagni gli stanno in coda                    |
| Tank  | 3ª ondata (2ª in due o più) | uno per volta (due in quattro o più, dalla terza). Lento, non si ripara mai, fa girare le canne prima di sparare. Sul corpo un quinto del danno; ventiquattro colpi in testa e salta la visiera, poi in testa fa male |

**La fuga in loud** (prima: 60 metri di strada e tre volanti che non sparano). Fasi in `shared/src/heistEscape.ts`:

1. **Piazza:** militi dietro le volanti davanti alla banca. Si carica l'auto sotto il fuoco, o si esce dal retro, più coperti.
2. **Caccia:** la strada del ponte è chiusa da un blocco pesante. Si gira per Navi (molo, case, collina) con le volanti che
   sparano e speronano, fra blocchi leggeri da sfondare, finché Prigozhin fa spostare il blocco: si accorcia passando dai
   punti segnati. Chi non guida spara dai finestrini.
3. **Ponte:** il blocco si apre e il ponte sale: si salta, o si riabbassa dalla garitta come prima.
4. **Quartiere:** le ultime volanti da seminare. Con la milizia addosso la saracinesca non si apre.

**Più dura dal 25 dicembre** [deciso da Phil; numeri: proposta]: volanti addosso da 3 (da soli) a 6, più militi in piazza, nel
quartiere da 2 a 4. Per seminarle servono almeno 30 s e 10 s senza che vi vedano. Se la macchina si ferma la chiudono,
scendono e sparano: fermarsi, o finire su un fianco, non ripara più.

L'auto ha una sua vita: fuma, rallenta, e a zero si ferma. Mai bloccati: c'è sempre un'auto di riserva, peggiore. Le botte
tolgono al massimo l'8% l'una, e i rimbalzi della stessa botta contano una volta. Le strisce chiodate hanno due torce rosse
agli estremi. Quando l'auto è di qua con chi la guida si passa al quartiere: chi resta a Navi non tiene chiuso il garage.

### Vita e armi

- **La barra della vita c'è solo nel colpo, e solo lì sono tutti armati** [deciso]. Le notti normali non cambiano.
- **Tutte le armi sono 9mm** [deciso]: pistola per tutti, mitraglietta per l'Armato. Un solo tipo di munizioni, che si
  raccoglie anche dalle guardie [proposta]. I nomi sono inventati.
- **Silenziatore** [proposta]: solo sulle pistole, si sente lo sparo solo nella stessa stanza, dura circa 8 colpi.
  Quello «fatto in casa» di Prigozhin è un'altra cosa e cambia nome.
- **Mirini** [deciso: Phil, 26 dicembre]: o quelli o i silenziatori. Punto rosso sulla pistola di tutti, olografico sulla
  mitraglietta, e 20% di danno in più con tutte e due, anche su scudo, corazza e per strada. Quale dei due lavori chiedere al
  tornitore si sceglie di giorno sulla lavagna; finché ci lavora non si cambia. Chi ha già l'uno può farsi fare l'altro:
  quello vecchio resta sulle armi fino al ritiro [come si sceglie e prezzo: proposta].
- **Vita** [deciso: Phil, 25 dicembre]: 120, l'armato 150. Al riparo risale fino a 50; una medicazione la riempie. A zero si va a terra, e un compagno
  ha 30 secondi per rialzarti. Da soli ci si rialza una volta.
- **Mirare** [da migliorare: Phil, 24 dicembre; come: proposta]: clic destro tenuto (LT col controller, se davanti non c'è
  niente da prendere). L'arma va alle tacche, la visuale si stringe, si cammina più piano e non si corre.
- **I colpi si aprono** [proposta]: poco da fermi, di più camminando, correndo e a raffica; meno accovacciati, quasi niente
  mirando. Le quattro tacche del mirino mostrano quanto. Il rinculo rientra da solo quando si smette.
- **In testa** [proposta]: due volte e mezzo il danno (una volta e mezzo all'assalto, che ha l'elmetto), con segno e suono
  diversi. Lo decide il server.
- **Le armi rifatte per gli accessori** [chiesto da Phil, 26 dicembre]: canna filettata su tutt'e due, carrello della pistola
  fresato dove va il punto rosso, slitta sulla mitraglietta, con le mire di ferro che si coricano sotto la lente. Chi ha i
  mirini ha anche un **freno di bocca, solo estetico**; coi silenziatori c'è il silenziatore. Modelli: `blender/banca/armi.py`.
- **La ricarica si vede a tappe** [chiesto da Phil, 26 dicembre; com'è: proposta] (`client/src/characters/reload9.ts`): alla
  pistola il caricatore scivola fuori e la mano batte dentro quello pieno; alla mitraglietta lo si sgancia ruotandolo, lo si
  butta e si aggancia l'altro; se era vuota si tira il carrello o la leva. I tempi non cambiano. Si vede anche sui compagni.
- **Ricarica** [proposta]: i colpi contano quando il caricatore è entrato, e se si mette via l'arma a metà va rifatta. Con
  colpi ancora dentro è più corta; l'Armato è il più svelto.
- **Chi muore** guarda dai compagni [proposta].

## I ruoli del colpo

Si scelgono prima di partire [deciso], uno per persona, solo per questa missione. Entrano tutti, anche l'Autista [deciso].

| Ruolo            | Cosa fa meglio                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------- |
| **Autista**      | se guida lui, l'auto va più forte e tiene meglio [deciso]                                               |
| **Hacker**       | telecamere, allarme, porte elettriche, codice del caveau: taglia fili e apre centraline, è il 1996      |
| **Scassinatore** | serrature, cassette di sicurezza, trapano [proposta: Phil non l'ha nominato]                            |
| **Armato**       | la mitraglietta, più colpi, più vita, ricarica veloce: serve quando va male [deciso il ruolo]           |
| **Forte**        | sfonda cancelli e porte, blocca i passaggi coi mobili, porta più lingotti e il samovar senza rallentare |

### Il piano B, per non restare bloccati [deciso che ci sia; come: proposta]

| Ostacolo     | Col ruolo                    | Senza ruolo                                                |
| ------------ | ---------------------------- | ---------------------------------------------------------- |
| Telecamere   | l'Hacker le spegne           | si evitano o si spara alla telecamera (rumore)             |
| Allarme      | l'Hacker lo stacca           | si tagliano i fili: lento, e se si sbaglia suona           |
| Codice       | l'Hacker lo ricava           | si trova il biglietto in direzione, o si trapana           |
| Trapano      | lo Scassinatore, veloce      | il doppio del tempo, si inceppa spesso                     |
| Serrature    | lo Scassinatore, in silenzio | la chiave, o uno sparo alla serratura (rumore)             |
| Cancelli     | il Forte da solo             | due persone insieme, o uno col piede di porco, molto lento |
| Samovar      | il Forte cammina normale     | gli altri vanno piano                                      |
| Auto di fuga | l'Autista                    | guida chiunque                                             |

- Ogni ostacolo ha almeno una soluzione che può fare **chiunque, da solo**.
- Chi cade lascia a terra trapano, chiavi e bottino. Se finiscono dove non si arriva, ricompaiono lì vicino.
- Se l'auto si distrugge se ne trova un'altra, peggiore, lungo la strada.

## Se va male, e dopo

- **Fallito** [proposta]: si perdono armi e auto. Trapano, silenziatori o mirini e sopralluogo restano, e la banca è la stessa.
- **Riuscito** [proposta]: armi, auto e silenziatori o mirini spariscono. La banca chiude per qualche giorno e riapre cambiata.

## Lista degli asset

**C'è:** si usa com'è. **Da adattare:** esiste, ma va cambiato. **Nuovo:** da fare in Blender, senza finestra, nello
stile plastilina di `docs/assets.md`. Priorità: **1** serve per giocare, **2** serve per finirlo bene, **3** abbellimento.

### Banca: struttura

| Asset                                                              | Stato                  | Pr. |
| ------------------------------------------------------------------ | ---------------------- | --- |
| Esterno della banca                                                | Rifatto (`banca-navi`) | –   |
| Muri, pavimenti di marmo, colonne, soffitti per le tre piante      | Nuovo                  | 1   |
| Porta del caveau: tonda, d'acciaio, volante e perni che si muovono | Nuovo                  | 1   |
| Interno del caveau: scaffali d'acciaio e grata                     | Nuovo                  | 1   |
| Porta blindata, chiusa e sfondata                                  | Nuovo                  | 1   |
| Cancello a sbarre interno, chiuso e sfondato                       | Nuovo                  | 1   |
| Porta normale degli uffici                                         | C'è (`porta-interna`)  | –   |
| Parete di cassette di sicurezza, con cassette che si aprono        | Nuovo                  | 2   |
| Finestra smerigliata con inferriata                                | Nuovo                  | 2   |

### Banca: arredo e oggetti da usare

| Asset                                                    | Stato                                                                         | Pr. |
| -------------------------------------------------------- | ----------------------------------------------------------------------------- | --- |
| Bancone degli sportelli col vetro                        | Nuovo                                                                         | 1   |
| Telecamera che gira, intera, spenta e rotta              | Nuovo                                                                         | 1   |
| Quadro dell'allarme coi fili da tagliare                 | Nuovo                                                                         | 1   |
| Sirena dell'allarme col lampeggiante                     | Nuovo                                                                         | 1   |
| Tastierino del codice                                    | Nuovo                                                                         | 1   |
| Mazzo di chiavi e biglietto col codice                   | Nuovo                                                                         | 1   |
| Parete di monitor delle guardie                          | Da adattare (`pc-anni90`)                                                     | 2   |
| Scrivanie, sedie, schedari, telefoni                     | C'è (`scrivania-ufficio`, `sedia-ufficio`, `schedario`, `telefono-scrivania`) | –   |
| Cassaforte della direzione                               | C'è (`cassaforte`)                                                            | –   |
| Paletti col cordone, banco dei moduli                    | Nuovo                                                                         | 3   |
| Insegna interna, tabellone dei cambi, orologio da parete | Nuovo                                                                         | 3   |
| Luci                                                     | C'è (`neon`, `plafoniera`)                                                    | –   |

### Bottino

| Asset                                             | Stato                                      | Pr. |
| ------------------------------------------------- | ------------------------------------------ | --- |
| Lingotto d'oro, singolo                           | Nuovo                                      | 1   |
| Pila di lingotti sul bancale, che cala            | Nuovo                                      | 1   |
| Samovar d'oro                                     | Da adattare (`bottino-samovar`), più ricco | 1   |
| Teca di vetro, intera e rotta                     | Nuovo                                      | 1   |
| Borsone per i lingotti, vuoto e pieno             | Nuovo                                      | 1   |
| Mobiletto da esposizione per il samovar in garage | Nuovo                                      | 3   |

### Armi e attrezzi

| Asset                                                | Stato                                                  | Pr. |
| ---------------------------------------------------- | ------------------------------------------------------ | --- |
| Pistola 9mm, in mano e a terra                       | Nuovo                                                  | 1   |
| Mitraglietta 9mm, in mano e a terra                  | Nuovo                                                  | 1   |
| Silenziatore per la pistola                          | Nuovo                                                  | 1   |
| Mirino a punto rosso e mirino olografico             | Fatti (`blender/banca/mirini.py`)                      | 2   |
| Freni di bocca, pistola e mitraglietta               | Fatti (`blender/banca/armi.py`)                        | 2   |
| Caricatori delle due armi e scatola di munizioni 9mm | Nuovo                                                  | 1   |
| Trapano da caveau col treppiede e la punta che gira  | Nuovo                                                  | 1   |
| Tronchesi e tester dell'Hacker                       | Nuovo                                                  | 2   |
| Medicazione                                          | Nuovo                                                  | 2   |
| Macchina fotografica del sopralluogo                 | Da adattare (`bottino-macchinaFoto`)                   | 2   |
| Lampo, bossoli, fori, sangue                         | C'è (`lampo-sparo`, `bossolo`, `foro-colpo`, `sangue`) | –   |

### Veicoli

| Asset                                                                | Stato                                                          | Pr. |
| -------------------------------------------------------------------- | -------------------------------------------------------------- | --- |
| Van delle armi, guidabile, portelloni che si aprono e interno        | Nuovo                                                          | 1   |
| Casse e rastrelliera dentro il van                                   | Da adattare (`cassa-munizioni`, `rastrelliera-fucili`)         | 2   |
| Auto di fuga simile a una Citroën BX, guidabile, con interno e danni | Nuovo                                                          | 1   |
| Volanti e posti di blocco                                            | C'è (`fuoristrada-milizia`, `transenna-milizia`, `new-jersey`) | –   |

### Persone

| Asset                                                           | Stato                          | Pr. |
| --------------------------------------------------------------- | ------------------------------ | --- |
| Guardia della banca, modello tutto suo [deciso], con 3 varianti | Nuovo                          | 1   |
| Milite delle ultime ondate, con giubbotto ed elmetto            | Da adattare (`milite`)         | 2   |
| Autista del van                                                 | Nuovo                          | 1   |
| Direttore della banca                                           | Nuovo                          | 2   |
| Impiegati e clienti, di giorno                                  | Da adattare (`impiegato-navi`) | 2   |
| Tornitore                                                       | Nuovo                          | 2   |
| Passamontagna e guanti per la banda                             | Nuovo                          | 2   |

**La guardia della banca** [modello nuovo: deciso; aspetto: proposta]: divisa blu scuro con la cravatta, berretto rigido,
cinturone con fondina, radio e mazzo di chiavi, stemma della banca sulla manica. Tre varianti, per riconoscerle da
lontano: il **vecchio** con la pancia e i baffi (lento, ma ha le chiavi), il **giovane** magro (veloce, si accorge prima),
il **capo** con la giacca e i gradi (dà l'allarme per primo). Lo stesso modello vale quando cammina, spara, è a terra o in
ragdoll, come per gli altri personaggi.

### Garage e luoghi dei setup

| Asset                                                 | Stato                                        | Pr. |
| ----------------------------------------------------- | -------------------------------------------- | --- |
| Lavagna del colpo: sughero, cornice, lampada          | Nuovo                                        | 1   |
| Telo che la copre                                     | Nuovo                                        | 3   |
| Foto, biglietti, timbro «FATTO», ritaglio di giornale | Nuovo (disegni)                              | 1   |
| Nascondiglio per van e auto                           | Da adattare (`box-lamiera`, `garage-aperto`) | 1   |
| Cantiere del trapano                                  | C'è (`baracca-cantiere`, `betoniera`)        | –   |
| Tornio e banco del tornitore                          | Nuovo                                        | 2   |

### Animazioni

Mirare e ricaricare le due armi; andare a terra, strisciare e rialzare un compagno; mettere il trapano; tagliare i fili;
forzare un cancello; portare il samovar; guardie che cercano, chiamano e si riparano; mani alzate (c'è già).

### Suoni e musica

| Suono                                                         | Pr. |
| ------------------------------------------------------------- | --- |
| Pistola 9mm con e senza silenziatore, mitraglietta, ricariche | 1   |
| Trapano: gira, si sforza, si inceppa                          | 1   |
| Porta del caveau: volante, perni, apertura                    | 1   |
| Allarme della banca                                           | 1   |
| Telecamera che gira, tastierino, scintille, fili tagliati     | 2   |
| Cancello sfondato, vetro della teca, lingotti che battono     | 2   |
| Motori di van e auto di fuga, sospensioni che si alzano       | 1   |
| Radio delle guardie e della milizia                           | 2   |
| Musica del colpo, versione silenziosa [deciso]                | 1   |
| Musica del colpo, versione rumorosa, tipo rave [deciso]       | 1   |
| Finale del colpo riuscito e del colpo fallito                 | 3   |

**La musica del colpo** [due versioni, silenziosa e rumorosa tipo rave: deciso; come: proposta]: è **lo stesso pezzo**
in due versioni, con la stessa melodia, così il passaggio si sente come un'esplosione e non come un cambio di canzone.

- **Silenziosa:** basso che pulsa piano, piatti leggeri, qualche nota di fisarmonica lontana. Lascia sentire i passi.
- **Rumorosa:** rave anni 90 dell'est, cassa dritta sui 150 battiti, synth acido, pianoforte rave, la stessa melodia di
  fisarmonica campionata e tagliata.
- **Il passaggio:** scatta l'allarme, la musica si ferma un attimo, si sente solo la sirena, poi parte la cassa.
- **I bassi del rave** [più forti: Phil, 24 dicembre]: cassa più lunga e una nota sotto al basso, un'ottava più giù.
- La versione rumorosa continua nella fuga in auto. Se si seminano tutti torna quella silenziosa.
- Pezzo **originale**, fatto da noi: il gioco è pubblico. Ha il suo volume nelle impostazioni.

### Schermo

Barra della vita e munizioni; riquadro degli obiettivi con le spunte e segnali nel mondo; schede dei setup sulla lavagna;
riquadro del setup seguito; barra del trapano e del rialzare; pianta della banca coi
punti fotografati; scelta dei ruoli; schermata finale. Tutto in italiano e inglese.

## Da sistemare nel codice

- Una fase nuova oltre a giorno e notte, tenuta dal server: obiettivi, morti, bottino.
- Il recupero di chi cade sotto la mappa non deve prendere chi è nella banca.
- Chi entra a missione cominciata, e chi si scollega con in mano qualcosa che serve.
- Oggi si guida solo la macchina della banda e il motorino: van e auto di fuga sono lavoro nuovo.
- Il ponte che si alza mentre ci si passa sopra: rampa vera per il salto, e comandi della garitta da usare.
- Salvare setup fatti e disposizione della banca.

## Ordine di lavoro [proposta]

1. Interno della banca (una pianta), porte, caveau, ingresso e uscita.
2. Missione: fase, obiettivi a schermo, ruoli, vita, armi, fallimento.
3. Guardie, telecamere, allarme, silenzioso e rumoroso, piani B.
4. Fuga: auto, posti di blocco, ponte da saltare, milizia.
5. Lavagna del colpo e setup, uno alla volta.
6. Le altre due piante, suoni, musica, rifiniture.

## Aperto

- Cosa si perde se fallisce.
- Quanto valgono lingotti e samovar.
- Scassinatore come quinto ruolo, o un altro?
