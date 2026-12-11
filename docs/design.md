# Documento di design (bozza)

Legenda: **[deciso]** confermato da Phil · **[proposta]** da confermare · **[aperto]** ancora da discutere.

## Concept

Co-op in prima persona per **1–5 giocatori** come Discord Activity. Siete una banda di ladri in una città
**Chișinău negli anni '90**, stilizzata e compressa [deciso]. Di notte girate, entrate negli
appartamenti, rubate, caricate quello che avete (all'inizio nemmeno un mezzo) e portate tutto alla base per rivenderlo e comprare attrezzatura. [deciso]

Tutto quello che si vede è **la cassetta della videocamera della banda**: siete voi che vi filmate. [deciso]

## Tono [deciso]

**Caotico e comico.** La tensione serve a far ridere quando qualcosa va storto: televisori che rotolano giù
dalle scale, ragdoll, fughe disastrose. Niente crime cupo.

## Pilastri [proposta]

1. **Furti in banda, a voce.** Si vince coordinandosi nella chiamata Discord.
2. **Il bottino pesa.** Si porta fisicamente, si incastra nelle tasche, si fa cadere dalle scale.
3. **Ogni notte si rischia tutto.** Più resti, più guadagni; se ti prendono perdi quello che hai addosso.

## Loop

- **Notte (8–10 min)** [proposta]: **free roaming** nel quartiere [deciso]; le soffiate sono solo suggerimenti → ci arrivi → entri → carichi → scappi
  prima dell'alba o della milizia.
- **Base / garage** [deciso: cashout e acquisti]: ricettatore (prezzi variabili) [proposta], rata al boss,
  attrezzi, vestiti, veicoli, cauzioni.
- **Settimana (5 notti)** [deciso]: debito col boss che cresce. Se non si paga, il boss vi fa arrestare tutti → game over [proposta].
- **Arresto al posto della morte** [proposta]: chi viene preso esce dalla notte e si paga la cauzione alla base.
- **Game over e reset** [deciso]: il game over scatta quando tutta la banda viene arrestata; si paga la
  **cauzione di gruppo** con i soldi della banda. Se i soldi non bastano, **reset automatico** di tutta la
  progressione: si riparte a piedi, dal garage senza attrezzi.
- **Giorno e notte** [deciso]: il giorno si vive nel mondo 3D (dalle 09:00, 8 minuti reali per 12 ore
  [proposta]); la notte comincia quando il capo fa uscire la banda dalla lavagna; all'alba si torna al
  garage, col resoconto, e riparte il giorno. Il cielo, la nebbia e le luci seguono l'ora.

## Progressione della banda [deciso: è del gruppo, non del singolo]

I progressi appartengono alla **banda** e restano fra una sessione e l'altra: chiunque entri nella
chiamata gioca con la banda e ne beneficia. Salvataggio sul server, una banda per server Discord [deciso].
Il rischio di reset (vedi sopra) è il contrappeso: più la banda è cresciuta, più c'è da perdere.

### Mezzi [deciso]

| Livello | Mezzo                                     | Cosa cambia                                                                |
| ------- | ----------------------------------------- | -------------------------------------------------------------------------- |
| 0       | a piedi + slittino o carrello della spesa | poco spazio, lento, rumoroso sul ghiaccio, comico                          |
| 1       | auto scassata                             | bagagliaio piccolo, roba legata sul tetto, chi non entra va nel bagagliaio |
| 2       | furgone                                   | molto spazio, 5 posti, si sente arrivare                                   |
| 3       | camion                                    | traslochi interi, difficile da parcheggiare e da nascondere                |

### Base [deciso]

**Si parte e si nasce nel garage** [deciso], con la saracinesca sul cortile. Dentro: la **lavagna con la
mappa del quartiere** e i punti d'interesse (garage, portoni aperti, chiosco, soffiate cerchiate in rosso,
compagni) [deciso], dove si scelgono i ruoli e si esce; il **bancone dello Zio Tolea, il ricettatore**, dove si
compra per la banda [deciso]; banco da lavoro, macchina da rottamare, divano, frigo [proposta].

Crescita futura: garage → deposito. Più spazio per tenere il bottino, officina per migliorare i mezzi,
lavagna con più soffiate.

### Contatti e quartieri [deciso]

Con la reputazione si sbloccano ricettatori migliori, soffiate migliori, un miliziano corrotto e quartieri
più ricchi (case dei "nuovi ricchi", con allarmi e guardie). Il free roaming si allarga con la progressione.

### La macchina della banda [deciso: guidabile con fisica; tutto il resto: proposta]

Una berlina scassata (portiera di un altro colore, materasso legato sul tetto) parcheggiata davanti al garage,
per ora disponibile da subito: è il livello 1 dei mezzi, anticipato. Quattro posti: chi sale per primo guida.
Fisica a raggi di Rapier: sospensioni, trazione dietro, freno a mano che fa derapare, si sbatte e ci si ribalta
(R raddrizza). La simula il client di chi guida, il server tiene i posti; per gli altri è un corpo che segue gli
snapshot, ci si sbatte contro lo stesso. Di notte motore, clacson e botte fanno rumore; i fari si accendono.
Visuale dal sedile o da dietro (V). Mancano: bagagliaio per il bottino, chi non entra va nel bagagliaio, mezzi
successivi.

Rifatta da zero ispirandosi a una berlina sovietica di fine anni 70 [deciso da Phil: "basata su una Lada";
forma e numeri: proposta]: tre volumi squadrati, cofano lungo e baule piatto, montanti sottili, quattro fari
tondi nella calandra larga, paraurti cromati con i rostri, fanali orizzontali. Nessun marchio né nome reale.
La stessa berlina è anche quella parcheggiata e quella che passa in strada. Fisica: 1050 kg, baricentro basso,
motore con la sua curva di coppia, cambio a 4 marce automatico (S da fermi mette la retromarcia), sospensioni
morbide che si siedono in frenata, barre antirollio, resistenza dell'aria e delle gomme, luci dei freni.
La milizia insegue anche in macchina (vedi Rumore e allerta).

### Mappa di carta (M) [deciso]

Con M il personaggio tira fuori una mappa di carta: si vede dove sei (freccia rossa), il garage, i compagni
col colore del ruolo, le soffiate e, con la radio al livello 2, la milizia [proposta]. Con la mappa in mano
si cammina piano e non si usa E [proposta].

### Upgrade a livelli [deciso: negozio nella base; livelli e prezzi: proposta]

Ogni attrezzo ha 3 livelli, comprati dallo Zio Tolea con la cassa della banda:

| Attrezzo                            | Prezzi (lei)     | Effetto per livello                                        |
| ----------------------------------- | ---------------- | ---------------------------------------------------------- |
| Borsone a quadri                    | 300 / 550 / 900  | borsone 6×4, poi un secondo sacco, poi un carrello         |
| Grimaldelli                         | 350 / 650 / 1100 | serrature ×0,8 / ×0,65 / ×0,5                              |
| Scarpe da ginnastica                | 250 / 450 / 800  | rumore dei passi ×0,6 / ×0,4 / ×0,25                       |
| Pile e torce                        | 120 / 260 / 500  | torcia più forte e lunga, poi più larga                    |
| Radio sulla frequenza della milizia | 400 / 700 / 1000 | milizia +10 / +20 / +30 s; dal 2 si vede sulla mappa       |
| Soffiate dal portinaio              | 200 / 500 / 900  | 3 / 5 / 8 case ricche segnate; dal 2 anche cosa c'è dentro |

Senza soffiate la lavagna ne segna comunque una. Le soffiate valgono per la notte che viene (il bottino è
già deciso dal seme).

### Sopralluogo di giorno [deciso]

Fuori dalle notti si gira liberamente e senza rischio: si guardano le finestre, si contano i balconi, si
scopre chi vive dove. Le informazioni trovate diventano soffiate per la notte. Di giorno le porte non si
scassinano: c'è gente in casa [proposta].

### Quartiere vivo [deciso: non deve sembrare vuoto; cosa c'è: proposta]

Di giorno: passanti sui marciapiedi e nei vialetti, nonne sulle panchine, pensionati al domino, bambini
alle giostre, venditori ai mercatini degli incroci, macchine in movimento (frenano e suonano il clacson se
sei in mezzo) e due filobus sui fili del viale. Sempre: cani randagi, gatti sui cassonetti, piccioni che
volano via se ti avvicini. Di notte: poca gente, qualche macchina coi fari, un paio di ubriachi che cantano.
Tutto segue l'orologio di sistema, quindi i giocatori vedono la stessa scena senza traffico di rete; è solo
da vedere, non dà allarmi. Suoni: uccelli e traffico di giorno, grilli di notte. Oggetti: mercatini con
angurie, cisterna del kvas, fermate del filobus, orti di girasoli, copertoni dipinti a fiori, ringhiere,
campana col gesso, siepi.

**Case più sparse** [deciso da Phil]: gli isolati del prototipo sono passati da 100 a 140 m (viali a ±140,
città di ~320 m) e i palazzi stanno più lontani fra loro, con cortili più grandi e più alberi. La base e il
posto della macchina si sono spostati con il loro isolato.

## Mappa: Chișinău a tier [deciso: capitale reale con tier; dettagli: proposta]

La città vera, compressa: i settori sono zone collegate da viali, sbloccate con la progressione. La
distanza è il primo cancello: a piedi con lo slittino si raggiunge solo il proprio settore.

| Tier | Zone                                                                         | Bottino tipo                                                          | Sicurezza                                                    |
| ---- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------ |
| 1    | Ciocana, Botanica (blocchi a pannelli, Porțile Orașului)                     | TV, tappeti, mangianastri, barattoli di conserve                      | vicini e cani randagi, milizia lenta (~5 min)                |
| 2    | Râșcani e Poșta Veche (case con cortile), Piața Centrală di notte, Gara      | merce dei banchi, attrezzi, bagagli, vagoni merci                     | guardiani notturni, cani da cortile, ronde rare              |
| 3    | Centru: viale Ștefan cel Mare, palazzi staliniani, teatri, Circo             | appartamenti della nomenklatura, costumi, strumenti, oggetti di scena | ronde frequenti, primi allarmi, milizia ~2 min               |
| 4    | Valea Morilor e Telecentru (ville dei nuovi ricchi), Hotel Național          | dollari, pellicce, elettronica occidentale, gioielli                  | guardie private, cani, allarmi, porte blindate               |
| 5    | Colpi unici: cantine di Cricova, Casa Guvernului, attico dell'Hotel Național | pezzi leggendari, casse di vino, la cassaforte del ministro           | reparti speciali, risposta in ~1 min, servono camion e piano |

- **Base di partenza:** garage al piano terra di un blocco a Ciocana (vedi schizzo del primo quartiere).
- **Monumenti come luoghi di scena:** Arco di Trionfo e Cattedrale (piazza centrale, ronde), statua e
  giardino di Ștefan cel Mare, mercato dei fiori aperto di notte (testimoni), scalinata di Valea Morilor
  (fughe in slittino), Eternitate, torre della TV di Telecentru.
- **Più tier = più rischio e più valore**, e gli oggetti dei tier alti si vendono solo con i contatti giusti.
- **Città grande, piena di edifici chiusi** [deciso]: la maggior parte dei palazzi è solo facciata, non
  accessibile. Si entra solo in alcuni (scala aperta, luci, soffiate), e quali sono può cambiare ogni notte [proposta].
- **Come si fa grande senza pesare** [deciso]: i palazzi chiusi sono generati a runtime da moduli (i
  blocchi sovietici erano davvero prefabbricati e in serie), disegnati in istanze, con livelli di dettaglio
  e caricamento a riquadri. Si scarica una pianta leggera della città, non la città.
- **Dimensione** [deciso]: circa 2,5 x 2,5 km, città continua; attraversarla in auto richiede 2-3 minuti.

## Meccaniche

### Ruoli: tutti fanno tutto, il ruolo dà solo bonus [deciso]

Nessuna azione è esclusiva di un ruolo. Ogni giocatore sceglie un ruolo a inizio notte (o settimana [aperto]).

| Ruolo            | Bonus                                                                                                                                                 |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Autista**      | guida più veloce e precisa, i mezzi fanno meno rumore                                                                                                 |
| **Scassinatore** | serrature più rapide e silenziose                                                                                                                     |
| **Armato**       | armi non letali e comiche (fionda, spray, taser che manda in ragdoll): rompe lampioni per fare buio, tiene a bada cani, spaventa i testimoni [deciso] |
| **Forte**        | porta più peso, sposta da solo gli oggetti da due persone                                                                                             |
| **Fred**         | scarso in tutto, con un vantaggio nascosto: la milizia lo scambia per un passante, e a volte trova per caso il pezzo migliore [deciso]                |

[deciso] Ogni ruolo può essere scelto da un solo giocatore per banda: 5 ruoli, massimo 5 giocatori.

### Inventario fisico [deciso da Phil: niente caselle precise, la roba ha la fisica]

Sostituisce l'inventario a forme qui sotto, che resta per memoria. Prendere un oggetto non lo mette via da
solo: si apre la borsa e lo si **trascina dentro col mouse**; dentro la roba cade, rotola e si appoggia
(fisica 2D, ogni oggetto ha la sua forma a blocchi, R o il tasto destro lo girano). Quello che non ci sta
e resta fuori dalle borse per più di un secondo e mezzo **rimbalza fuori**: cade a terra davanti a te
[deciso]. Le borse sono quelle del ruolo e degli upgrade, una accanto all'altra.

**La roba pesante si trascina con la fisica** [deciso]: televisori, frigoriferi, tappeti non vanno in borsa
ma restano un corpo nel mondo tirato da una molla davanti alla videocamera. Pesano (si va piano, il Forte
tiene meglio), oscillano, sbattono contro muri e porte facendo rumore, si lanciano col click e si possono
usare per **buttare a terra agenti e compagni**. Se resta incastrata e ti allontani, ti scappa di mano.
Mollata (E o G), si ferma dov'è caduta e lì la ritrovano tutti; se è dentro la base all'alba si
vende [proposta].

### Inventario a forme [superato: vedi Inventario fisico]

- Ogni capo indossato (giacca, pantaloni, zaino, borsone, cappotto…) ha **una o più griglie** di forme diverse:
  le tasche di una giacca sono piccole e separate, un borsone è una griglia grande.
- Ogni oggetto ha **una forma** (tipo tetramini) e si può ruotare per incastrarlo.
- I vestiti si possono rubare e indossare: un cappotto di pelliccia con tasche enormi è un bottino e un upgrade.
- Gli oggetti troppo grandi per le griglie (TV, frigo, tappeto arrotolato) si portano **in braccio**, uno alla
  volta, rallentando [proposta]. Peso totale → velocità e rumore [proposta].
- Tecnico: l'inventario è **deciso dal server**, per evitare oggetti duplicati fra giocatori.

### Rumore e allerta [proposta]

Forzare porte, correre, far cadere oggetti fa rumore → i vicini controllano dallo spioncino → chiamano la
milizia → timer visibile prima che arrivi. Cani che abbaiano, luci a tempo delle scale.

Com'è nel prototipo [proposta, decisa mentre Phil era via]:

- Ogni gesto aggiunge rumore all'allarme del vicinato (barra VICINI sul HUD): correre al chiuso, scassinare
  (lo Scassinatore fa molto meno rumore, il Forte che sfonda una blindata molto di più), aprire una porta,
  far cadere roba grossa. Le scarpe da ginnastica dimezzano il rumore dei passi. Dalla base non si fa rumore.
- L'allarme cala da solo (1,2 al secondo). Sopra 30 un vicino grida (battuta comica a caso); sopra 60
  qualcuno chiama la milizia: al massimo 3 chiamate per notte, almeno 60 s fra l'una e l'altra.
- Dopo 20 s arriva un fuoristrada squadrato giallo e blu con il lampeggiante, parcheggia sulla strada più
  vicina, e scende un miliziano (berretto enorme, baffi, torcia). Perlustra 35 s attorno al punto del rumore,
  insegue chi vede (14 m, 65° di cono, linea di vista vera; da vicino sente anche alle spalle), poi torna
  alla macchina. Fred passa per un passante finché non porta roba ingombrante.
- Preso = arrestato: la roba cade a terra, il pupazzo diventa un ragdoll con gli occhi a X, e si guarda
  la notte da spettatore dietro ai compagni (SPAZIO cambia compagno).
- All'alba la banda paga 120 lei di cauzione per ogni arrestato. Se sono presi tutti, la roba della base
  è sequestrata; se i soldi non bastano per le cauzioni, la banda si scioglie e si riparte da zero.
- La milizia la simula il client del capo (fisica e linea di vista vere, percorsi lungo strade, scale e
  appartamenti); il server decide chiamate e arresti. Se il capo esce, il nuovo capo eredita gli agenti.
- Se il capo è arrestato, la notte la può chiudere dalla lavagna un compagno libero.

Milizia più sveglia [deciso da Phil: la polizia deve essere più sveglia e inseguire in macchina; come: proposta]:

- Percorsi: A* con coda a priorità su tutta la città (prima i percorsi lunghi si arrendevano e l'agente andava
  dritto contro i muri), più una griglia a parte, con più margine, per chi guida.
- Radio: chi ti vede fischia e chiama i colleghi entro 45 m, che arrivano di corsa.
- Anticipa: corre dove stai andando, non dove sei; quando ti perde cerca più avanti nella tua direzione, in un
  giro che si allarga col tempo.
- Orecchio: senza vederti, sente chi corre o trascina roba entro 12 m e va a controllare.
- La roba che trascini non ti fa da scudo: si vede attraverso.
- **Inseguimento in macchina**: se scappate in macchina l'agente torna di corsa al suo fuoristrada e vi
  insegue per le strade (sirena, fino a 15 m/s), vi tampona e si ferma accanto; se la macchina della banda resta
  ferma lì per 2 secondi, arresta tutti quelli dentro. Se scendete, scende e vi insegue a piedi. Il fuoristrada è
  un corpo solido: ci si sbatte contro.

### Guida [deciso che si guida; stile arcade: proposta]

I mezzi si guadagnano con la progressione (vedi sotto). Il mezzo della banda è la "nave": tutto ciò che non
torna col mezzo (o in braccio) alla base è perso.

### Ragdoll [deciso]

Cadute dalle scale, investimenti, arresti, ruzzoloni con un frigo in braccio. Tecnico: la ragdoll è **solo
visiva e simulata da ogni client**; in rete si sincronizzano solo inizio, fine e posizione finale.

Com'è adesso [proposta]: si va a terra per 3 secondi (la videocamera guarda il proprio pupazzo, poi ci si
rialza dov'è finito il busto) quando si viene **investiti dalla macchina della banda**, **colpiti dalla roba
lanciata o trascinata**, o si cade da più di ~4 m. Lo stesso per gli agenti (4 secondi, poi riprendono a cercare)
e per i passanti (sotto la macchina). La spinta del colpo decide dove si vola.

**Personaggi meno ceppi di legno** [deciso da Phil]: pupazzi, agenti e passanti hanno i pezzi su molle
(piedi che fanno i passi, mani o braccia che dondolano, busto che si piega in avanti accelerando e di lato in
curva, testa che arriva in ritardo, schiacciata quando ci si ferma). Non è fisica vera, ma si legge come
plastilina che si muove.

### Filtro VHS diegetico [deciso]

L'immagine è la registrazione della videocamera: bassa risoluzione, sbavature di colore, rumore, disturbi di
traccia, data e ora **199x** in sovrimpressione, REC lampeggiante. I disturbi possono reagire al gioco (urti,
cadute, milizia vicina) [proposta].

Idea [aperto]: a fine notte un breve **"nastro dei momenti migliori"** (cadute, fughe) da rivedere tutti insieme.

## Libreria degli asset [deciso: gli asset si salvano per riusarli; forma della libreria: proposta]

Tutti i modelli stanno in `client/src/assets/` come definizioni riusabili, con colori e varianti; la lista
completa (fatti, spostati, da spostare) è in `docs/assets.md` e la galleria in `/assets.html`. Gli interni del
garage, le giostre, il mercato e le persone sono ancora da spostare.

## Stile: plastilina sotto VHS [deciso]

Riferimento: `docs/stile/1-plastilina.jpg` e la pagina `client/style-test.html` (tasto 1).

- **Modelli:** pupazzi e set di plastilina, tozzi, mai perfettamente dritti. Le forme base vengono
  deformate dallo shader (rumore) così sembrano modellate a mano.
- **Shading:** shader nostro (`client/src/styletest/clay.ts`): luce avvolgente morbida, bordo chiaro,
  impronte e ditate in superficie, leggera variazione di colore. Niente materiali di default, niente bloom.
- **Animazione:** personaggi a passo uno (12 fps), superficie che "ribolle" a ogni fotogramma;
  la camera resta fluida.
- **Personaggi:** proporzioni da pupazzo (testa grande, mani e scarpe esagerate) [proposta].
- **Luce:** dalla direzione 3 prendiamo le pozze nette al sodio con l'ombra del telaio della finestra [proposta].
- **Ambientazione:** anni '90 post-sovietici: palazzi a pannelli, lampioni al sodio, fine estate (erba secca, alberi pieni, grilli), scale con
  la luce a tempo, tappeti alle pareti, televisori a tubo. Palette arancio sodio, blu notte, verde scale,
  marrone tappeti, slavata dal VHS. Quartieri e monumenti reali di Chișinău, stilizzati; marche, auto,
  negozi e persone inventati.

## Vincoli tecnici

- **Voce:** la chiamata Discord è globale, non di prossimità, e non è controllabile dall'Activity.
- **Download:** si scarica tutto all'ingresso; asset leggeri, il look lo fanno shader e luce.
- **Solo desktop** [deciso]: Discord da telefono non è supportato.
- **Rete:** server autorevole per inventario, bottino e veicoli; ragdoll ed effetti solo lato client.
- **Fisica:** probabilmente Rapier (WASM), sia sul client sia sul server [proposta].

## Scope

- **Free roaming** [deciso], ma su una mappa che cresce [proposta]: si parte da un quartiere (qualche
  palazzo, cortile, strada, base) e se ne aggiungono altri con la progressione, non una città intera subito.
- **Niente combattimento letale** [proposta]: si scappa e ci si nasconde.
- **Solo cooperativo** [deciso]: niente PvP per ora; bande rivali eventualmente in futuro.

### Primo prototipo giocabile: "una notte a Ciocana" [deciso]

Tappe, ognuna verificata prima della successiva:

1. **M1 – Mondo:** plastilina e VHS nel gioco, blocco di Ciocana (~200 m) generato a moduli con palazzi
   chiusi, camminata con collisioni (Rapier), un palazzo accessibile con le scale, compagni come pupazzi.
2. **M2 – Bottino:** appartamenti, oggetti da raccogliere, inventario a forme, trasporto in braccio, slittino.
3. **M3 – Rischio:** rumore, vicini, milizia con timer, arresto, ragdoll.
4. **M4 – Notte completa:** base nel garage, vendita, orologio della videocamera fino all'alba.

Stato: M1, M2, M3 e M4 fatte in prima versione (senza slittino e senza guida). Poi: giorno e notte,
garage con lavagna e ricettatore, mappa di carta, upgrade a livelli, quartiere vivo.

### Scelte prese mentre Phil era via [proposta]

- **Stagione:** fine estate, 14 settembre 1996 (Phil: «non settare il gioco d'inverno»). [deciso]
- **Notte:** 7 minuti reali, dalle 01:00 alle 05:00 sull'orologio della videocamera; avvisi al 75% e al 92%.
  Il capo chiude la notte dalla lavagna quando tutti i liberi sono alla base; chi resta fuori perde ciò che porta.
- **Vendita:** il ricettatore paga il 60% del valore della roba depositata.
- **Serrature:** socchiusa 0,5 s, chiusa 4 s, blindata 9 s. Scassinatore ×0,45; Forte ×0,55 sulle blindate
  (×0,85 sulle altre); Fred ×1,4 ma il 12% delle porte chiuse «era aperta»; grimaldelli a livelli (vedi «Upgrade a livelli»).
- **Ingombri:** la roba «in braccio» (TV, tappeto, ecc.) rallenta a ×0,65 e non si corre; il Forte va a ×0,95
  e corre lo stesso. L'Autista corre ×1,15 a piedi.
- **Inventario:** tasche 2×2, tasca interna 1×3, sacchetto di plastica; il Forte ha uno zaino, lo
  Scassinatore la cassetta degli attrezzi.
- **Negozio della banda:** ora a livelli, vedi «Upgrade a livelli».
- **Appartamenti:** 40 aperti (un portone per palazzo, 5 piani × 2), arredamento e bottino da seed;
  il bottino cambia ogni notte, le serrature no. Metà circa con un inquilino che dorme.

## Domande aperte

- I valori qui sopra vanno provati giocando: sono un primo tentativo.
- Il movimento è ancora deciso dal client (va bene finché si gioca fra amici).
