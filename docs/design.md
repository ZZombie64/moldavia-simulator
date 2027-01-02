# Moldavia Simulator: documento di design (bozza)

Il nome è **Moldavia Simulator** [deciso da Phil].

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
- **Base / garage** [deciso: cashout e acquisti]: ricettatore (prezzi variabili) [proposta],
  attrezzi, vestiti, veicoli, cauzioni.
- **La quota della settimana** [deciso da Phil, 31 dicembre; cifre: proposta]: ogni sette notti si versa una cifra allo Zio
  Tolea, e chi salta due settimane perde la banda. Per intero più sotto, «La quota». Sostituisce il «niente debito col boss»
  del 15 dicembre.
- **Arresto** [proposta]: chi viene preso esce dalla notte e si paga la cauzione alla base (120 lei).
- **Morte sulla mina** [deciso da Phil]: chi pesta una mina salta in aria ed è fuori fino all'alba; la banda paga
  il funerale, 100 lei, e il giorno dopo si ricomincia tutti [proposta].
- **Game over e reset** [deciso]: oltre che per la quota (sopra), il game over scatta se **tutta la banda viene presa E i soldi da parte non bastano**
  per la **cauzione di gruppo** [deciso da Phil, 14 dicembre]. Se bastano si paga e si va avanti: si perde solo la roba
  di quella notte, sequestrata [proposta]. Al game over, **reset automatico** di tutta la
  progressione, **per tutti i giocatori** (anche chi quella notte non c'era) [deciso da Phil, 13 dicembre]: soldi,
  notti, grado, acquisti della banda, attrezzi, armi, borse, vestiti, prezzi del ricettatore, allarmi, sigilli e achievement.
  Se anche uno solo non è stato preso non è mai game over [deciso da Phil, 13 dicembre]: senza soldi per la
  cauzione la cassa va a zero, il resto è condonato e la banda tiene tutto [proposta].
- **Giorno e notte** [deciso]: il giorno si vive nel mondo 3D (dalle 09:00, 8 minuti reali per 12 ore
  [proposta]); la notte comincia quando il capo fa uscire la banda dalla lavagna; all'alba si torna al
  garage, col resoconto, e riparte il giorno. Il cielo, la nebbia e le luci seguono l'ora.

### La quota [deciso da Phil, 31 dicembre; dove non è scritto altro: proposta]

Serviva uno scopo: prima si potevano saltare le notti senza conseguenze. Regole e cifre in `shared/src/quota.ts`, conti e soldi
in `server/src/room/quota.ts`, prove in `server/test/quota.test.ts`.

- **La settimana dura sette notti** [deciso], anche quelle saltate e quella del colpo in banca.
- **Si versa di giorno al bancone dello Zio Tolea**, quando e quanto si vuole [deciso]. Non torna indietro, e non si paga in
  anticipo la settimana dopo.
- **La cifra sale di settimana in settimana fino a un tetto** [deciso]. In quattro o cinque:

  | Settimana | 1   | 2     | 3     | 4     | 5     | 6     | 7     | 8 in poi |
  | --------- | --- | ----- | ----- | ----- | ----- | ----- | ----- | -------- |
  | Lei       | 600 | 1.000 | 1.500 | 2.100 | 2.800 | 3.600 | 4.500 | 5.000    |

  Una casa normale rende in media 260 lei, una ricca 700, una villetta 1.160.

- **In meno si paga meno:** da soli il 50%, in due il 70%, in tre l'85%. Conta chi c'è la prima notte: se poi si esce in meno
  la quota scende, se arriva qualcuno non sale.
- **Quando si chiude:** dopo la settima notte. Se è già pagata, o se in cassa non c'è abbastanza (di giorno non si guadagna),
  si chiude all'alba, nel resoconto. Se no resta un giorno per versare: a chi esce senza averlo fatto lo Zio Tolea prende
  dalla cassa quello che manca.
- **La prima mancata è un avviso, la seconda con l'avviso addosso è game over. Tre pagate di fila tolgono l'avviso** [deciso].
  Quello che manca non si somma, e la cifra resta la stessa finché non se ne paga una.
- **Le bande che c'erano già** partono dalla prima settimana, senza avviso.
- **Dove si vede:** in cima al bancone, su un foglio al muro vicino allo Zio Tolea (`client/src/garage/quotaSheet.ts`: versati,
  mancanti, notti passate; accanto l'avviso rosso) e nel resoconto dell'alba.

**La scena d'inizio** [chiesta da Phil, 31 dicembre; testi e inquadrature: proposta] (`client/src/game/intro.ts`): mezzo minuto
in cui lo Zio Tolea spiega la quota, dal cortile al garage alla lavagna. La vede chi entra in una banda che non ha ancora
cominciato la prima settimana, ognuno per conto suo; SPAZIO, E o INVIO la saltano. Le bande che c'erano già vedono solo la parte
sulla quota.

**La fine del colpo** [chiesta da Phil, 31 dicembre; testi, posti e inquadrature: proposta] (`client/src/game/finale.ts`): quando il
colpo in banca riesce, prima del foglio dei conti c'è una scena, diversa se nessuno si è accorto di niente o se è scattato
l'allarme. Dura da 24 a 31 secondi, più tre e mezzo per ognuno che manca.

- **Silenzioso:** la banca intatta con la guardia che sbadiglia, l'auto pulita che torna piano sulla diga, la banda in riva al lago
  che brinda. **Rumoroso:** la stessa piazza col fumo e i lampeggianti, l'auto bucata inseguita, la banda che esulta o tira il fiato.
- **In tutte e due** un ritratto per ognuno col nome, il ruolo del colpo, una battuta sua e **i vestiti che aveva quella notte**; poi
  la foto di gruppo col timbro. Il samovar, se c'è, è in posa con loro; i borsoni sono tanti quanto l'oro.
- **Da uno a cinque** cambiano posti, pose, quello che si dice sulla diga e l'inquadratura; in cinque c'è la moto col sidecar.
- **Chi non è tornato** si vede a parte: l'arrestato con la guardia davanti alla banca, il morto steso fra i fiori.
- **La prima volta non si salta, dopo sì** [deciso da Phil] (SPAZIO, E o INVIO). Le due scene contano ognuna per sé [proposta]; il
  gioco se lo ricorda sul computer di ognuno.
- Chi c'era e com'era vestito lo dice il server (`HeistResult.team`), preso prima che il giorno tolga i ruoli. Se il colpo fallisce
  non c'è scena.

## Progressione della banda [deciso: è del gruppo, non del singolo]

I progressi appartengono alla **banda** e restano fra una sessione e l'altra: chiunque entri nella
chiamata gioca con la banda e ne beneficia. Il salvataggio sta sul **profilo di chi apre la
partita** [deciso da Phil, 25 dicembre: prima era uno per server Discord]: 3 a testa, si vedono e si cambiano di giorno dalla
pausa (solo il capo). Se chi l'ha aperta esce, gli altri vanno avanti sul suo; quando torna, il capo è di nuovo lui.
**La porta** (31 dicembre) [deciso da Phil]: dal menu, GIOCA apre una schermata con le partite aperte nella stessa chiamata e i
propri salvataggi. Si entra in una, oppure se ne ospita una scegliendo prima il salvataggio. In una chiamata possono essercene più
d'una [proposta]. Se chi ospita esce, la partita non si chiude: comanda un altro, la notte si finisce, si salva sul profilo di chi
ospitava, e per la notte dopo si aspetta lui; chi non vuole aspettare esce. Lui può rientrare anche a notte in corso [proposta]. Se
di notte se ne vanno tutti e lui non c'è, la notte si chiude lì: quello che era in base è venduto e salvato [proposta]; durante il
colpo in banca no.
Borse, armi e vestiti di ognuno stanno nel salvataggio su cui li ha comprati. Le bande di prima arrivano da sole: la prima
volta che uno apre una partita in un server Discord che ne aveva una, se la ritrova copiata in un posto libero.
Il rischio di reset (vedi sopra) è il contrappeso: più la banda è cresciuta, più c'è da perdere.

### Gradi della banda [proposta]

Contano i lei **rubati in tutto**, non quelli in cassa: 0 · 500 · 1800 · 4500 · 10000 · 25000 · 60000 (gli
ultimi due dal 25 dicembre [deciso; nomi: proposta]). A ogni grado le case hanno
un po' più roba, ma anche più mine, tagliole, cani e fili scoperti; dal secondo si sbloccano canne mozze e tagliavetro,
dal terzo lo stetoscopio.

### Roba personale: l'armadio-negozio [deciso da Phil: si parte con le sole tasche, si compra all'armadio; prezzi: proposta]

Si comincia **senza borse**: due tasche e la tasca interna. All'armadio del garage, di giorno, si compra coi soldi
della cassa; la roba è del giocatore e resta fra le notti (il reset porta via tutto, vestiti compresi). I vestiti
però dal 15 dicembre si comprano al negozio di vestiti sul viale: l'armadio mostra solo quelli già propri.

| Cosa                 | Prezzi (lei)           | Effetto                          |
| -------------------- | ---------------------- | -------------------------------- |
| Borse                | 100 / 400 / 750 / 1400 | sacchetto, poi sempre più grandi |
| Cintura              | 160 / 560              | 3 e poi 4 attrezzi invece di 2   |
| Suole                | 190 / 475 / 1000       | passi più silenziosi             |
| Canne mozze (Armato) | 900, dal grado 2       | vedi «Armi»                      |
| Vestiti              | per capo               | solo bellezza                    |

Attrezzi: se ne portano **2** (poi 3, 4). Chi ha il ruolo giusto fa la stessa cosa a mani nude; con tutt'e due fa prima.

| Attrezzo         | Lei | Serve per                                  | Oppure       |
| ---------------- | --- | ------------------------------------------ | ------------ |
| Pinze            | 75  | disarmare fili, corrente, tagliole, mine   | Scassinatore |
| Piede di porco   | 110 | bauli; porte blindate ×0,65                | Forte        |
| Chiave a tubo    | 90  | tubi di rame                               | Autista      |
| Salame           | 60  | farsi amico il cane (dallo Sputnik)        | Fred         |
| Scotch da pacchi | 80  | legare chi è a terra o con le mani in alto | —            |
| Tagliavetro      | 225 | vetrine                                    | Fred         |
| Stetoscopio      | 525 | casseforti                                 | Scassinatore |

**Si consumano tutti tranne le pinze** [deciso da Phil, 25 dicembre; numeri: proposta]: piede di porco 12 usi, chiave a
tubo 10, tagliavetro 8, stetoscopio 8, scotch 6, salame 3. Conta solo il lavoro finito in cui l'attrezzo è servito.
All'ultimo uso si rompe e si ricompra; prima, all'armadio (il salame allo Sputnik) si rimette a nuovo pagando solo la
parte consumata.

**Posti chiusi** negli appartamenti: baule (25%), tubi (35%), vetrina (20%), cassaforte (12%). Senza attrezzo né
ruolo si vedono ma non si aprono: lo dice la scritta.

**Mobili da frugare** [proposta, chiesto da XVII]: comodino, scrivania, valigia, toeletta, cassapanca, cassettiera,
secrétaire, credenza, mobile della TV, scarpiera e le mensole della cucina (il pensile e la mensola delle spezie,
chiesto da XVII il 15 dicembre) si aprono a mano, da chiunque, tenendo E (1,4 s, lo Scassinatore 0,9),
con un po' di rumore. Dentro c'è roba piccola: 1–3 pezzi per casa povera, 2–5 per casa ricca (soldi, orologi, anelli,
calzini, videocassette, walkman, collane, icone, cognac, vodka). Armadio, letto, fornello, water e lavandino no.

### Mezzi [deciso]

| Livello | Mezzo                                     | Cosa cambia                                                                |
| ------- | ----------------------------------------- | -------------------------------------------------------------------------- |
| 0       | a piedi + slittino o carrello della spesa | poco spazio, lento, rumoroso sul ghiaccio, comico                          |
| 1       | auto scassata                             | bagagliaio piccolo, roba legata sul tetto, chi non entra va nel bagagliaio |
| 2       | furgone                                   | molto spazio, 5 posti, si sente arrivare                                   |
| 3       | camion                                    | traslochi interi, difficile da parcheggiare e da nascondere                |

**Il furgone** [deciso da Phil, 25 dicembre; prezzi, posti e numeri: proposta]: ce n'è uno rotto a Navi, fra i magazzini
del molo. Con E si lega alla macchina messa col baule davanti al suo muso e lo si trascina fino all'officina di Ponchutov, di giorno o di
notte (di notte solo col ponte pagato). Col furgone attaccato la macchina va piano; se la macchina finisce troppo lontana
la corda si spezza, e quello che non arriva da lui prima che cambi il giorno torna a Navi. Serve il capannone. Poi
Ponchutov lo rimette in piedi: 10.000 lei [2.000 in meno: Phil, 31 dicembre], grado «Padroni della Moldavia».

Aggiustato, **si scambia con la macchina** [deciso da Phil, 26 dicembre; numeri: proposta]: in officina, sul ponte o da
Ponchutov, alla voce MEZZI si sceglie fra berlina, auto della fuga e furgone. Se ne usa uno solo, si cambia di giorno, con
nessuno a bordo e niente dentro; gli altri due stanno nei posti del capannone coi loro pezzi e la loro vernice. Il furgone ha
cinque posti (guida, accanto, tre dietro) e, al posto del baule, il vano: ci si carica come nel baule delle altre (sotto). Si guida come la macchina: cambio a mano, quattro marce.
I pezzi sono quelli della macchina, stessi posti e livelli, a una volta e mezza il prezzo (450, 1.050, 2.100); di serie pesa
cinque quintali in più, spinge da sotto, finisce presto i giri e fa rumore (la marmitta di livello 1 lo dimezza). Chi aveva
comprato i vecchi pezzi del furgone tiene tutti e tre i livelli di motore o marmitta: costavano quanto quelli. Nel colpo in
banca resta a casa: si usa sempre l'auto rubata, in quattro.

**Baule e vano: solo la roba pesante** [deciso da Phil, 30 dicembre; quante cose: proposta] (`shared/src/trunk.ts`). Vale per
tutti e tre i mezzi: quattro cose nella berlina, tre nell'auto della fuga, dieci nel furgone, quattordici con gli scaffali
(1.500). Ci va solo quello che si porta a due mani; il resto sta addosso. Dietro, con E, si carica quello che si ha in mano o,
a mani vuote, si tira giù l'ultima cosa. Il baule si apre da solo e si chiude partendo, la roba si vede impilata e il
coperchio resta socchiuso se non ci sta sotto. All'alba si vende se il mezzo è nel garage, lì davanti o accanto; lontano da
casa è persa, e il riepilogo lo dice.

**La stash** [chiesta da Phil, 1 gennaio; `shared/src/depot.ts`, `server/src/room/depot.ts`]: in tutti i garage c'è uno scaffale
per la roba pesante. All'alba quella che si sarebbe venduta (in garage, nel baule, sul motorino, nel sidecar) ci va da sola;
quando è pieno il resto lo compra lo Zio Tolea come sempre. **Tre posti nel box** [deciso], sei nell'officina, nove nel capannone;
entra prima quella che vale di più [proposta]. Di giorno si prende dallo scaffale, si porta a mano o su un mezzo fino allo
Sputnik e si vende a Filipp: paga il **90%** del valore, lo Zio Tolea il 70%, e Filipp non si stufa dei doppioni [proposta]. Un termosifone
nella stash è già staccato dal muro: lo prende chiunque, senza chiave a tubo. Quella che all'alba è rimasta su un mezzo lontano (motorino
compreso) è persa, e il riepilogo lo dice. Di notte è ferma sullo scaffale; quella rimasta in giro la sera ci torna da sola. Per il grado conta appena rubata, i soldi arrivano quando si vende.
Se sono presi tutti e la cassa non copre la cauzione, o manca qualcosa alla quota l'ultimo giorno, lo Zio Tolea si prende la
roba al suo prezzo finché basta: la stash non deve far finire la partita [proposta]. Chi la perde tutta è solo la banda che si
scioglie. La moto col sidecar riportata di notte si vende e basta.

**Le richieste di Filipp** [chieste da Phil, 2 gennaio; numeri: proposta] (`shared/src/wish.ts`): ogni tanto (all'alba, una volta su
due, ma **una volta a settimana al massimo** e mai il primo giorno né la mattina dopo la prima notte) Filipp cerca una cosa pesante precisa e la paga **una volta e mezzo** il suo valore invece del 90%: il
televisore 390 lei invece di 234. Ne vuole una sola, entro tre notti più il giorno dopo per portargliela; se scade non succede
niente. Chiede solo roba che quella notte c'è davvero in una casa aperta e che non è già nella stash; la damigiana solo se non
c'è altro. Un biglietto è attaccato alla stash e uno alla cassa dello Sputnik; sulla lavagna e accanto alla cartina, dopo le
soffiate, c'è scritto anche in che casa si trova stanotte, così c'è un motivo per scegliere dove andare. Rubandola si legge «lo
cerca Filipp».
**Il biglietto lo porta lui** [chiesto da Phil, 2 gennaio; testi: proposta] (`client/src/game/filippVisit.ts`): chiuso il resoconto
parte una scenetta di una ventina di secondi, saltabile. Filipp, scazzato e pigro, arriva al garage, dice cosa vuole, attacca il foglio
alla stash e se ne va lamentandosi. Ognuno la vede per conto suo. Poi, fuori dalla scena, aspetta di lato al portone che l'abbiano
vista tutti (40 secondi al massimo) e torna a piedi allo Sputnik, piano e con tre soste, in un minuto e mezzo circa
(`client/src/npc/filippWalk.ts`): tutti lo vedono nello stesso punto. Finché non è dietro al banco non vende e non compra.

**Il disegno sui fianchi** (30 dicembre, ordine di Phil): in officina, col furgone sul ponte, la scheda DISEGNO. Si disegna o
si scrive su un foglio a quadretti e lo vedono tutti, uguale sui due fianchi. I colori costano 200 lei una volta sola, poi si
ridisegna gratis [proposta].

**Il motorino di Fred** [deciso da Phil il 14 dicembre]: oltre al mezzo della banda, Fred ha un motorino che può usare **solo lui**.
Nel gioco dal 15 dicembre [deciso da Phil: «un motorino veloce», con la sua fisica di guida]: sta parcheggiato fuori
dalla saracinesca del garage, un posto solo. È **veloce** (0–50 km/h in ~3,3 s, la berlina ci mette 6,5;
in cima ~95 km/h), trazione dietro che col gas in curva sotto i ~50 km/h fa scodare la coda, si piega in curva,
impenna partendo, SPAZIO blocca la ruota dietro. **Schianti** [deciso da Phil]: contro un muro oltre ~30 km/h, o di
traverso oltre ~57° sopra i ~22 km/h, Fred va giù come un pupazzo di pezza e scivola, e il motorino cade di lato e
striscia sull'asfalto; resta per terra finché Fred non lo rialza risalendoci. Il due tempi fa rumore di notte.
**Dietro ci si lega un oggetto pesante** [deciso da Phil, 22 dicembre]: televisore, termosifone, tappeto, damigiana,
samovar, server; il motocoltivatore no, è più grosso dello scooter [proposta]. Lo lega chiunque con E, da fermo e uno
solo alla volta; per riprenderlo si guarda l'oggetto e si preme E. Pesa: si parte più piano, si impenna prima e in curva
si va più larghi. Se Fred cade gli elastici saltano e la roba resta sull'asfalto. Riportato al garage col carico (dentro
o al suo posto lì davanti), all'alba si vende come quello che sta nel baule [proposta].
**Il 70cc di Prigozhin** [deciso da Phil, 22 dicembre; numeri: proposta]: Fred compra (600 lei) un motore da corsa con la
sua marmitta a espansione, che si vedono montati sul motorino; il pezzo è in mostra su una cassa accanto a Prigozhin.
Va un po' più forte (0–50 in 3 s, in cima ~106 km/h) e **impenna davvero**: SHIFT tenuto col gas aperto (RB sul
controller) tira su il davanti, mollando ricade piano, S lo rimette giù subito; se si tira troppo ci si ribalta e Fred
va per terra. **Stoppino** [deciso da Phil, 23 dicembre; tasti e numeri: proposta]: sempre col 70cc, SHIFT tenuto con S
oltre i ~18 km/h alza la coda e si frena sulla ruota davanti; mollando SHIFT ricade, tenendolo troppo si vola oltre il
manubrio. Se il davanti è su in impennata, prima scende e poi si alza dietro. La marca sul motore («Galossi») è inventata: il gioco è pubblico. Il suono del motorino è più sportivo
per tutti e due i motori, più grosso col 70cc.
**La milizia insegue anche il motorino** [deciso da Phil, 22 dicembre], come la macchina: sirena, barra dell'arresto se
va piano con la volante addosso, e a piedi lo tirano giù dalla sella se è quasi fermo. In sella Fred non passa per un
passante [proposta]: a piedi sì, come sempre.
[aperto]: come lo ottiene (per ora c'è da subito), se un giorno porta un compagno.

### Base [deciso]

**Si parte e si nasce nel garage** [deciso], con la saracinesca sul cortile. Dentro: la **lavagna con la
mappa del quartiere** e i punti d'interesse (garage, portoni aperti, chiosco, soffiate cerchiate in rosso,
compagni) [deciso], dove si scelgono i ruoli e si esce; il **bancone dello Zio Tolea, il ricettatore**, dove si
compra per la banda [deciso]; banco da lavoro, divano, frigo [proposta].

**La cartina** (18 dicembre, chiesto da Davide; ridisegnata da zero il 26 dicembre, chiesto da Phil: sotto, «Mappa di
carta»): oltre a strade e palazzi ci sono le villette
col giardino e lo steccato (arancioni le due aperte stanotte), i posti (piazza, cortili, frutteto e orti con gli
alberi, campo della scuola, cantiere), il fosso e le scorciatoie. Il cartellino col numero ha il colore del palazzo:
arancione se stanotte si entra.
Sul bancone dorme **Persian**, il gatto persiano bianco dello Zio Tolea: con E lo si accarezza [deciso, Phil 17
dicembre]. La carezza (muso, fusa, miagolio) la vede e la sente solo chi la fa; la coda si muove a tempo, uguale per tutti.

Deciso da Phil il 14 dicembre:

- **Tre zone:** officina in fondo, negozio dello Zio Tolea a est, covo col divano
  vicino al portone. La macchina da rottamare non c'è più: al suo posto la macchina della banda.
- **Aspetto:** garage sporco, ponte povero e arrugginito. Il bancone è rifatto: una vecchia porta su assi inchiodate, con
  la roba in vista sui ripiani [forma: proposta]. Lo Zio Tolea resta quello di prima.
- **Ponte dell'officina:** la macchina sta sul ponte; usandolo si solleva e si apre l'officina, dove si cambia
  **colore** e si rimontano i pezzi già comprati (`shared/src/carParts.ts`). Quelli nuovi si comprano da Ponchutov.
- **Cose da usare**, uguali per tutti: saracinesca, interruttore della luce, radio.
- **Più avanti:** non si compra tutto alla base; di giorno ci sono posti e negozi in città dove prendere le cose.

Dettagli [proposta]: verniciare è gratis, dieci colori; ponte e officina solo di giorno, con la macchina vuota e nessuno
accanto; la saracinesca si alza e si abbassa anche di notte (Davide, 15 dicembre; prima di notte restava su). A ogni
cambio di fase torna su.

**Il garage aperto del vicino** [proposta] (Davide, 16 dicembre): nel palazzo 12 (`c7`), sul giro del cortile della
banda a una sessantina di metri dal covo, c'è al piano terra un garage grande come il covo ma sempre aperto, senza
saracinesca. Non è un'officina: è la cantina di chi ci abita sopra (damigiane, conserve, patate, il tavolo del domino). Ci tiene anche
roba dell'esercito sparita dai magazzini: uno scaffale con armi, una rastrelliera di fucili e casse di munizioni. Davanti alle casse sta il venditore
d'armi: anziano, pelato, robusto, con la felpa col cappuccio marrone. Sul muro dietro di lui, alla sua destra, una bandiera russa. Si chiama Yevgeny Prigozhin (Davide, 16 dicembre; prima Grigore) e vende le armi (la pistola e
la doppietta) di giorno, coi soldi della cassa, e solo all'Armato: all'armadio del covo non si comprano più. Di notte il
suo garage è chiuso, con la saracinesca giù (Davide, 16 dicembre).

**Il garage cresce** [deciso da Phil, 25 dicembre; prezzi e gradi: proposta]: si parte da un box basso e stretto, poi
l'officina (4.000 lei, una soffiata in più), poi il capannone (16.000 lei [2.000 in meno: Phil, 31 dicembre], tre soffiate, i posti per l'altra auto e per
il furgone, un salotto). Si comprano di giorno dallo Zio Tolea, uno alla volta. **Gli abbellimenti**
[chiesti da Phil; prezzi: proposta] sono facoltativi e restano passando a un garage più grande. Nel box: **poster
rovinato della Căpitana Zamă** 100 [deciso da Phil, 27 dicembre] (E lo raddrizza, poi scivola di nuovo), quadro 150, lucine
di Natale 200, orologio a cucù 350. Dall’officina: ventilatore 400, acquario 900. Nel capannone: pendolo 1.200, mobile bar
1.800, insegna al neon 2.200, televisore gigante 2.800, biliardo 3.000 (staccato
dai muri: ci si gira tutto intorno [chiesto da Phil, 27 dicembre]). **Il biliardo si gioca** [chiesto da Phil]: piramide
russa a turni, vince chi arriva a 8 palle; chi ne imbuca una tira ancora, la battente in buca passa il turno. Rifatto il 26
dicembre [chiesto da Phil; numeri e tasti: proposta]: si mira col mouse (SHIFT: piano), si tiene premuto e si tira indietro la
stecca per la forza, col destro si sceglie dove colpire la palla (effetto, seguito, ritorno), SPAZIO guarda dall’alto, R due
volte rifà la piramide. La stecca di chi tira la vedono tutti; il tiro lo calcola il server, e ogni client rifà la stessa
simulazione (`shared/src/billiards.ts`). **L’auto messa da parte** nel capannone si vede con la sua vernice e i pezzi che ha
montati (`vehicles/car/still.ts`). **Gli altri abbellimenti si muovono e si usano con E** [chiesto da Phil, 25 dicembre; cosa fa ognuno:
proposta], anche di notte, e quello che si vede è uguale per tutta la banda: ai pesci si dà da mangiare e salgono tutti, il
cucù e la pendola segnano l’ora vera (il cucù venti minuti avanti) e suonano, il televisore ha cinque canali (sotto), le lucine tre
giochi di luce, l’insegna tre modi, il ventilatore due velocità, il quadro tre stampe; al mobile bar ci si versa un cognac,
e al terzo di fila gira la testa per 25 secondi. I modi stanno in `LUXURY_MODES` (`shared/src/garage.ts`).

**I programmi del televisore** [scelti da Phil, 27 dicembre: calcio, F1, un anime di ragazze coi carri armati, notizie; il resto:
proposta]: trasmissioni da 70–80 secondi in tondo, con più inquadrature, uguali per tutti (`client/src/garage/decor/tvShows/`).
«Sâmbăta Fotbalistică» (Zimbru–Conserva Orhei, col cane in campo), «Marele Premiu al Codrului ’96», «Zamă și Șenile»
(sotto), «Actualități» di TeleCodru. Il
quinto canale è la neve.

**Il cartone, «Zamă și Șenile»** [chiesto da Phil, 27 dicembre: una capitana chiassosa con una squadra senza un soldo, ambientato a
Navi; storia: proposta]: la Căpitana Zamă, Frosina che tiene la cassa e Catinca che guida, su un carro col pentolone al posto
della torretta, fra il porto, il ponte levatoio e il combinat del vino. In cassa hanno 14 lei e un bottone, il cannone versa zeamă a
chi stacca dal turno, e chi le sfida prende il numero e si mette in fila. **Il disegno** [deciso da Phil, 27 dicembre]: la capitana
ricorda Anchovy di Girls und Panzer (code a boccolo) e Catinca ricorda Pepperoni (nera, corta, una treccina); nomi, squadra, carro
e battute sono nostri. La divisa è italiana da seconda guerra mondiale, grigioverde con camicia nera, cinturone e berretto, ma da
parodia: niente fasci né simboli veri, sul berretto c'è una pentola e le medaglie sono tappi. Guardarne un minuto di fila da
seduti è un achievement.

**I profumini dello specchietto** [chiesti da Phil, 27 dicembre: un alberello con la fisica in tutte le macchine, altri carini
dagli achievement, scelti in garage e mai comprati; quali e dietro a cosa: proposta]: `shared/src/fresheners.ts`. Dondolano per
davvero: indietro col gas, avanti in frenata, in fuori nelle curve, coi finestrini giù li muove l’aria. Se ne sceglie uno per
tutta la banda (officina del garage, scheda PROFUMI), uguale su berlina, auto della fuga e furgone, anche da parcheggiati. Solo da
vedere. L’alberello c’è da subito; gli altri: gatto (nessuno vi ha visti), biscotto (Cookies), pesce (acquario), cassetta
(mixtape), sardine (macchina piena), papera (uno scappa), luna (le notti), samovar, la mini Căpitana Zamă (il cartone)
e il calorifero di ghisa (Termosifone in spalla) [chiesto da Phil, 28 dicembre].
Sono oggetti veri da bancarella, scoloriti e senza faccine [deciso da Phil, 27 dicembre: quelli di prima erano troppo da cartone].

**Sul divano e in poltrona ci si siede** [chiesto da Phil, 27 dicembre; posti e tasti: proposta]: E guardando il cuscino, due
posti sul divano (in mezzo mancano le molle) e uno in poltrona, uno a testa. Da seduti E sul televisore apre il telecomando,
SPAZIO alza. Gli altri lo vedono seduto, con la testa che gira dove guarda. Vale anche per il divano dell’officina, senza tv.

**Il televisore prende i link di YouTube** [chiesto da Phil, 26 dicembre; tasti e portata: proposta]: E apre il telecomando, si
incolla il link e il video va sullo schermo per tutta la banda allo stesso punto; pausa, 15 secondi avanti e indietro, spegni. Il
tempo lo tiene il server (`TvVideo` in `shared/src/garage.ts`). Il video sta sotto al quadro del gioco, che lì è bucato solo
dove davanti non c’è niente (`render/pane.ts`, `render/vhs.ts`). Dentro Discord arriva con l'antenna.

**L'antenna** [chiesto da Phil, 27 dicembre; il modo: proposta]: dentro Discord YouTube è bloccato, quindi uno della banda apre
nel browser la pagina dell'antenna (si apre da sola quando mette un link, o dal telecomando, o con U in macchina), preme «Accendi»
e condivide quella scheda con l'audio. Lì gira il riproduttore ufficiale di YouTube, a tempo col server; il server passa
immagini e suono al televisore e all'autoradio di tutti, senza tenerli. Ne basta una per tutta la serata: i link dopo cambiano da
soli. Serve Chrome o Edge su un computer. Se c'è una canzone e qualcuno è in macchina va quella, se no il televisore
(`shared/src/antenna.ts`).

**Pronti con P** [chiesto da Phil, 26 dicembre; tasto e tempo: proposta]: di giorno, in alto a destra, c’è chi è pronto e chi
no. P segna pronti da dove si è (senza ruolo apre la lavagna); quando lo sono tutti il capo tiene P per 0,9 secondi e si esce.

**Ponchutov, il meccanico** [deciso da Phil, 26 dicembre; prezzi e giro del meccanico: proposta]: ha l'officina davanti alla
villetta 136 (la «P» sulla mappa) e vende lui, di giorno, i pezzi dell'auto, l'auto della fuga, la riparazione del furgone e i
suoi pezzi: prezzi e sblocchi di prima (`shared/src/mechanic.ts`). La macchina si porta sul piazzale; il furgone si trascina da
Navi fino a lui, non più al garage. **Le lamiere** sono facoltative e valgono per un colpo: 600 lei, oppure gratis portandogli di
notte un samovar rubato; l'auto della fuga prende il 25% di danni in meno. Da lui non si ruba, né in officina né in casa. Sul
retro c'è un'auto piantata nel muro, solo da guardare. **La moto col sidecar** [deciso da Phil, 26 dicembre: sblocco e prezzo; il
resto: proposta]: se un colpo riesce con la preparazione della moto già fatta (anche in meno di cinque), lui ne vende una alla
banda per 5.000 lei. Sta fuori dal garage, la guida chiunque, di giorno e di notte, e si sente come l'altra; nel sidecar ci va
un altro, o una cosa pesante. Nel colpo resta a casa: in cinque serve sempre quella rubata, come per l'auto della fuga. Scartati da Phil: ricomprare roba d'auto e le targhe false.

**Cosa si sblocca e come** [chiesto da Phil, 25 dicembre; cosa sta dove: proposta]: una regola sola, `lockOf` in
`shared/src/locks.ts`, letta da server e negozi. La roba può chiedere un grado, un garage o un achievement, e il negozio
scrive cosa manca. Il garage va a gradini: nel box i primi livelli, dall’officina i secondi, dal capannone i terzi. Le
giacche migliori si comprano solo con l’achievement giusto: montone (Legends of Ciocana), chiodo con le borchie (10
investiti), completo bianco (10.000 lei in una notte), velluto bordeaux (una partita a biliardo vinta contro qualcuno),
bomber dorato (5.000 in una notte), bomber col drago (auto tutta potenziata), cappotto di pelle lungo (colpo senza
allarme), pelliccia (padroni della Moldavia).
Altri premi da comprare [chiesti da Phil, 26 dicembre; quali cappelli, a cosa sono legati e i prezzi: proposta]: maglietta
della palla 8 (biliardo, 150), cuffia da aviatore (Granny Airlines, 250), berretto da notte (25 notti, 200), samovar d’oro in
testa (samovar della banca portato in garage, 1.000).
Il 28 dicembre altri due [chiesti da Phil; quali, a cosa sono legati e i prezzi: proposta]: casacca da baseball n. 50 (Homerun,
220), antenna della tv in testa («Grandma I need to sell your television», 180; in macchina si toglie, se no buca il tetto).
**Un cappello e una maglietta in più per tutti** (31 dicembre) [chiesti da Phil, nuovi e gratis da subito; quali: proposta]: il
cappello di carta di giornale dei muratori e la maglietta da lavoro, verde stinta, con due toppe cucite a mano e gli schizzi di
vernice. Costano 0, quindi ce li ha già anche chi gioca da prima. Non danno vantaggi.
**Roba moldava** (1 gennaio) [chiesta da Phil; quali cappelli e i prezzi: proposta]: cappello della festa (feltro nero col nastro
tricolore, 90) e fazzoletto della nonna (rosso a fiori, annodato sotto il mento, 50). La coppola è rifatta: chi l'aveva comprata
la tiene. La maglietta a righe da comprare ora ha le strisce rosse, perché con quelle blu era uguale a quella di partenza.
**Pelliccia della nonna** [deciso da Phil, 1 gennaio]: chi ruba quella nelle case, la porta in base e la vende prende
l'achievement «Grandma, It’s Cold Outside» [nome: proposta], e la pelliccia si sblocca nell'armadio (600 lei [proposta]). È un
capo diverso dalla «pelliccia lunga», che resta il premio dei padroni della Moldavia.
**«The shoes»** (31 dicembre) [deciso]: le stringate lunghe verde oliva coi calzini lilla, chieste da Phil con una foto. Si sbloccano
con «See the shoes, now see the money» (il primo paio di scarpe comprato) e il nome è uguale in tutte le lingue. Costano 200 lei, e il
calzino sta sopra ai pantaloni perché si veda [proposta].
**La tenuta tattica** [chiesta da Phil] si compra da Franciscu dopo il primo colpo in banca riuscito: corpetto 2.500, elmetto
900, pantaloni 500, anfibi 400, radio 350, passamontagna 300, guanti 250. È tutta solo da vedere: nessun
vestito dà vantaggi [deciso da Phil, 25 dicembre; prima corpetto ed elmetto davano vita in più nel colpo]. La vita in più la dà
solo il giubbotto pagato sulla lavagna del colpo.

**Spese facoltative** [decise da Phil, 25 dicembre; numeri: proposta]: si pagano di giorno, valgono una volta, niente
debiti. Dallo Zio Tolea la mazzetta alla pattuglia (400: la milizia ci mette 45 secondi in più per una notte); sulla
lavagna del colpo il basista, i giubbotti e la riserva buona; da Ponchutov le lamiere (`docs/colpo-banca.md`).

### Il negozio di vestiti, «Видишь туфли — видишь деньги» [deciso da Phil il 15 dicembre]

Sul viale, dove prima c'era l'alimentari chiuso (`vestiti` in `pianta.json`, misure in `shared/src/clothesShop.ts`).
Il nome è in russo, «vedi le scarpe, vedi i soldi»; il logo è una scarpa a punta nera su una moneta d'oro, con una
banconota dietro. Al bancone **Franciscu Conturv**, giovane, capelli lunghi castani con la riga in mezzo, occhiali tondi
scuri, felpa blu col cappuccio. **I vestiti si comprano solo qui**, di giorno, coi soldi della cassa, agli stessi
prezzi di prima (`OUTFIT` in `gear.ts`); il server li vende solo a chi è al bancone. **L'armadio del garage mostra solo
i vestiti già comprati** (e quelli gratis): lì ci si cambia, non si compra. Borse, scarpe da colpo, attrezzi e armi
restano all'armadio. Di notte il negozio è chiuso. Sulla mappa è il quadratino rosa.

**Rifatto povero** [ordine di Phil, 24 dicembre: troppo elegante, rifatto povero]: è l'alimentari sovietico di prima,
riaperto nel 1996 con quattro soldi. Fuori intonaco scrostato con sotto il vecchio turchese, l'ombra delle lettere
ПРОДУКТЫ sopra la vetrina, l'insegna di lamiera dipinta a mano su un telaio di ferro, una vetrina crepata col nastro e una
col compensato. Dentro linoleum consumato, tubi dell'acqua al posto degli stender, scarpe su assi e mattoni, borsoni a quadri
della merce turca, un camerino con la tenda su un filo, la stufetta, un neon che sfarfalla, il banco fatto con due banchi
di scuola. Niente ottone, velluto o cornici. Nome, logo, posto di Franciscu e orari sono quelli di prima.
**Il camerino si usa** [chiesto da Phil, 31 dicembre; il modo: proposta]: di giorno, guardando quello con la tenda azzurra, E fa
entrare e apre lo stesso foglio dell'armadio, solo coi vestiti che si hanno già. Ci sta uno alla volta: gli altri vedono la
tenda tirata finché c'è dentro qualcuno, e chi esce ha addosso i vestiti nuovi (`market/booth.ts`). L'altra tenda resta chiusa.
I vestiti si provano addosso prima di comprarli [chiesto da Phil, 26 dicembre]. I due commessi, qui e allo Sputnik, hanno
da fare dietro al bancone (`client/src/npc/clerks.ts`). L'arredo è una
[proposta]; codice in `world/city/clothesShop.ts`.

### Lo Sputnik, il minimarket [deciso da Phil il 14 dicembre: il negozio, la merce e i prezzi]

Sul viale, accanto al palazzo della banda (l'11), con la porta sul marciapiede e la fermata del filobus di fianco. Alla
cassa **Filipp Rotonov**. Si compra di giorno, coi soldi della cassa della banda: **alette di pollo 10 lei, acqua 5
lei, acquamelone 10 lei**. Di notte è chiuso. La roba comprata va nella spesa di ognuno (`pantry` nella banda) e
si consuma coi tasti 1–5 (vedi sotto). Filipp vende anche il **salame** (60 lei), che resta un attrezzo da cintura ma all'armadio non si
compra più e non compare finché non ce l'hai [richiesta di Davide, 15 dicembre].

**Com'è fatto** [richiesta di Davide, 15 dicembre, dalle foto di un negozio di paese]: padiglione basso di lamiera
grigia ondulata con la fascia blu in alto (con la falda inclinata) e i pilastri blu agli angoli; tre vetrine coi
cartelloni dipinti («ПРОДУКТЫ», salumi, gelati col pinguino); la porta azzurra a destra fra due pannelli bianchi,
con l'insegna rossa «СПУТНИК»; pavimento rialzato di 30 cm, gradino lungo la facciata con la ringhiera rossa e due
scalini davanti alla porta; un'aiuola di sassi imbiancati. Dentro: muri bianchi, piastrelle color cotto, plafoniere,
banchi frigo col vetro e lo zoccolo rosso, scaffali rossi pieni lungo i muri, la cassa bianca con la bilancia a destra
di chi entra. Filipp è sporco: grembiule unto, macchie sulle maniche, mani nere, barba sfatta [richiesta di
Davide], senza baffi [chiesto da Phil, 26 dicembre]. **Di notte** [richiesta di Davide, 15 dicembre] la porta è chiusa a chiave (non si entra), Filipp non c'è e
le luci sono spente.

**A cosa serve la spesa** [richiesta di Davide, 15 dicembre]: si consuma coi tasti **1–5** (l'ordine del listino),
di giorno o di notte; l'elenco sta sul foglio dell'inventario, coi minuti rimasti accanto a quello che fa effetto, e cosa fa
ognuna si legge passandoci sopra [come è fatto: proposta, 1 gennaio]. L'effetto è solo di chi mangia o beve.

| Tasto | Cosa        | Lei | Effetto                                                                                                                                  |
| ----- | ----------- | --- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Alette      | 10  | passo (camminare e correre) +40% per 8 minuti                                                                                            |
| 2     | Acqua       | 5   | fa passare la sbronza; passo +20% per 2 minuti                                                                                           |
| 3     | Acquamelone | 10  | scasso +50% per 8 minuti: ogni lavoro a E tenuto (porte, bauli, casseforti, trappole)                                                    |
| 4     | Vino        | 15  | ubriaco per 40 secondi: la vista ondeggia, i passi tirano di lato, ogni tanto i comandi di movimento si invertono per un paio di secondi |
| 5     | Biscotti    | 5   | disarmo delle trappole +50% per 8 minuti; si sente «Give Me Some Damn Cookies», anche dai compagni vicini                                |

**Buff** [deciso da Phil, 16 dicembre: «buff a tutte le cose nello shop»]: prima alette +25%, anguria e biscotti +25%,
tutto per 5 minuti, vino 1 minuto, l'acqua solo contro la sbronza. Il salame calma il cane in 0,8 s (prima 1,5);
prezzi uguali.

**Gli oggetti** [chiesto da Phil, 27 dicembre: «rifai gli oggetti nello sputnik con animazione e modelli 3D»]: col foglio
aperto la videocamera guarda il bancone e la cosa indicata sta lì davanti a Filipp e gira; comprandola lui la porge, e lo
vedono anche i compagni nel negozio. Consumandola si vede in mano, propria e degli altri: l'aletta col cartoccio, la fetta
d'anguria e il biscotto col pacco perdono un pezzo a ogni morso, acqua e vino si stappano e si bevono (3–4 secondi). Con
un'arma in mano, o su un mezzo, si usa una mano sola. L'effetto parte subito, come prima, e intanto si cammina; se si comincia
un lavoro tenendo E il boccone si interrompe ma l'effetto resta. Il salame si tiene in mano mentre ci si fa amico il cane.
Prezzi ed effetti non sono cambiati.

I prezzi di vino e biscotti sono una scelta di Claude: [aperto] per Davide e Phil. Il suono dei biscotti l'ha dato
Davide (un file della sua Soundpad, `client/src/audio/suoni/biscotti.mp3`): da dove viene non è segnato.

**Compra la roba pesante della stash** [chiesto da Phil, 1 gennaio]: vedi «La stash». Si vende guardando Filipp con la cosa in mano.

Alternativa più semplice, se a Phil piace di più: lo Sputnik **compra** la roba rubata più piccola (sigarette,
orologi, cassette) al 60% di quanto paga lo Zio Tolea, ma si vende di giorno e senza fare domande.

### Contatti e quartieri [deciso]

Con la reputazione si sbloccano ricettatori migliori, soffiate migliori, un miliziano corrotto e quartieri
più ricchi (case dei "nuovi ricchi", con allarmi e guardie). Il free roaming si allarga con la progressione.

### La macchina della banda [deciso: guidabile con fisica; tutto il resto: proposta]

**Da fare, deciso da Phil il 14 dicembre** (istruzioni e foto: `docs/auto/README.md`; non ancora nel gioco):

- Lo stile e gli interni restano quelli di adesso.
- Di partenza è scassata e arrugginita; cambiando colore si rivernicia tutta e diventa bella, di un colore solo.
- Pezzi da comprare che cambiano come va e si vedono: motore, marmitta, ruote, ammortizzatori, scocca (spoiler,
  minigonne…). Sul ponte c'è l'anteprima, col cofano che si apre; la marmitta cambia anche il suono.
- Guida più pesante e molleggiata, con la scocca che si inclina un po'.
- [deciso da Phil, 15 dicembre] Di partenza la marmitta è bucata (rumorosa e fiacca): quella di serie è il primo
  acquisto. Le molle di serie sono più morbide e la lasciano coricare di più. Vernice nuova 100 lei, togliere il
  materasso 50 (rimetterlo è gratis); col materasso la macchina è un filo più lenta.
- [deciso da Phil, 15 dicembre] I pezzi si sentono molto di più nella guida: fra di serie e livello 3 c'è un'altra
  macchina (motore 3 circa due terzi di coppia in più, ruote 3 metà aderenza e freni in più). Gli ammortizzatori
  buoni fermano l'ondeggiare: più sono buoni, meno l'auto ondula. Lo spoiler non toglie velocità. I numeri esatti
  sono [proposta]: `shared/src/carParts.ts` e `docs/auto/README.md`, sezione 7.
- [deciso da Phil, 15 dicembre] In macchina la torcia si spegne da sola. La torcia di partenza è fiacca, così le
  pile comprate si sentono.
- [proposta] Nelle borse gli oggetti hanno quasi la loro grandezza vera (un anello è piccolo, il videoregistratore
  42 cm) e prezzi ritoccati: `size` e `value` in `shared/src/items.ts`.

Com'è oggi:

Una berlina scassata (portiera di un altro colore, materasso legato sul tetto) sul ponte dentro al garage,
per ora disponibile da subito: è il livello 1 dei mezzi, anticipato. Quattro posti: chi sale per primo guida.
Fisica a raggi di Rapier: sospensioni, trazione dietro (davanti sull'auto della fuga), freno a mano che fa derapare, si sbatte e ci si ribalta
(R raddrizza). La simula il client di chi guida, il server tiene i posti; per gli altri è un corpo che segue gli
snapshot, ci si sbatte contro lo stesso. Di notte motore, clacson e botte fanno rumore; i fari si accendono.
Visuale dal sedile o da dietro (V). Mancano: bagagliaio per il bottino, chi non entra va nel bagagliaio, mezzi
successivi.

Rifatta da zero ispirandosi a una berlina sovietica di fine anni 70 [deciso da Phil: "basata su una Lada";
forma e numeri: proposta]: tre volumi squadrati, cofano lungo e baule piatto, montanti sottili, quattro fari
tondi nella calandra larga, paraurti cromati con i rostri, fanali orizzontali. Nessun marchio né nome reale.
La stessa forma hanno le auto parcheggiate e quelle che passano in strada. Fisica: 1050 kg, baricentro basso,
motore con la sua curva di coppia, cambio a 4 marce automatico (S da fermi mette la retromarcia), sospensioni
morbide che si siedono in frenata, barre antirollio, resistenza dell'aria e delle gomme, luci dei freni.
La milizia insegue anche in macchina (vedi Rumore e allerta).

**Carrozzeria rifatta** [deciso da Phil, 23 dicembre: modello migliore, stessa forma e stessa aria]: stesse misure e
stesso abitacolo, lamiera nuova con spalla tonda, passaruota col bordo, fughe delle porte, gocciolatoio, calandra a
lamelle, fanali con la cornice. Le auto del quartiere restano quelle di prima. In officina i **paraurti sportivi**
sono due, davanti (rifatto: presa d'aria, fendinebbia, labbro) e **dietro** (nuovo, 350 lei, con l'estrattore)
[deciso da Phil; prezzo ed effetto: proposta]: prendono il posto delle barre cromate.

**Il colpo in silenzio, più lungo** [deciso da Phil, 24 dicembre: cercapersone 2 al massimo (3 dal 25), sacchi e telecamere rotte
che si vedono, banca più casuale; il resto: proposta]: regole, stanze e imprevisti in `docs/colpo-silenzioso.md`.

**L'auto della fuga si compra** [deciso da Phil, 24 dicembre; numeri: proposta]: dopo il primo colpo in banca riuscito
è in vendita da Ponchutov (scheda **auto**, 3500 lei) e si usa al posto della berlina, che resta della banda: si
scambiano quando si vuole, di giorno, con l'auto sul ponte. Ha cambio manuale, vernice, pezzi e kit sportivo suoi, e
dal posto di guida si alza e si abbassa: **K** e **J** (-7 / 0 / +10 cm). I dettagli in `docs/auto/README.md`, sezione 8.
Dal 27 dicembre ha **cinque marce** [deciso da Phil: rapporti più corti, più scatto e più punta; numeri: proposta]: le prime
quattro vicine e una quinta lunga, col motore che spinge anche in alto. Di serie 0–100 in 10,1 s e 166 km/h (prima 13,6 e
148); coi pezzi migliori e l'Autista 4,6 s e 222 km/h (prima 5,6 e 181). Berlina e furgone restano a quattro.

Rifatta una seconda volta su un'immagine di riferimento generata apposta (dicembre 2026), con quello che Phil ha
chiesto [deciso: sospensioni indipendenti, posti dentro, interni decenti, radio, specchietti, finestrini a
manovella, baule che si apre a mano; come sono fatti: proposta]:

- **Carrozzeria a pannelli** coi passaruota veri, la modanatura cromata, le cuciture delle portiere,
  i vetri (trasparenti da vicino, scuri da lontano), i deflettori.
- **Interni** [deciso da Phil: strumenti leggibili e volante dettagliato; aspetto: proposta]: quadro sopra la
  plancia con due quadranti chiari che si leggono dentro il volante, anche di notte: contagiri 0-7 (×1000, arco
  rosso da 5800) e tachimetro 0-160, più la marcia accesa in mezzo. Volante a due razze cromate con corona
  sottile, mezzo cerchio del clacson e un segno rosso in alto che fa vedere quanto si è sterzato. Plancia di
  finto legno, bocchette, orologio, cassetto, levette, chiavi. Sedili, divano e portiere come prima.
  L'aiuto coi tasti sparisce dopo 12 s dalla salita, perché copriva il quadro (i tasti restano in COMANDI).
  I compagni seduti hanno il pupazzo seduto (gambe piegate, mani in grembo; chi gira la radio o il finestrino ci va con la mano).
- **Niente pezzi che si attraversano** [deciso da Phil, 12 dicembre]: ogni ruota sta in un vano chiuso e il
  pianale, il divano e il baule si fermano lì; il vetro abbassato sparisce nella portiera; quadro, schienali e
  teste dei compagni stanno dentro i vetri e sotto il cielo. I veicoli usano una plastilina più calma
  (`lamiera` in `assets/index.ts`): quella normale si gonfia di un centimetro e apriva le giunture.
- **Sospensioni indipendenti:** la fisica era già una ruota per volta; adesso si vedono molla rossa e braccetto
  di ogni ruota che lavorano, e gli altri giocatori le vedono muoversi (viaggiano con la posizione).
- **Finestrini a manovella:** ognuno abbassa il suo tenendo F (si gira la manovella, piano) o con la rotella.
  Gli altri vedono il vetro scendere. Con i finestrini aperti la radio si sente di più da fuori.
- **Radio:** T dai due posti davanti cambia stazione; quella del garage fa sentire le stesse. Le canzoni sono file che
  girano in tondo sull'orologio di tutti, strumentali o a «la la», e le nostre sono composte per il gioco
  (`suoni/radio`; la 2, 3, 4, 5 e 8 nuove o rifatte, chieste da Phil il 27 dicembre):
  1. Estrada, musica leggera da ristorante;
  2. Folclor: fisarmonica che corre senza respirare a 167 battute, cassa dritta, salite che caricano;
  3. «Semințe pe asfalt» («semi sull'asfalto»): hardbass moldavo a 150, basso che fa «donk», fisarmonica e la banda che grida;
  4. «Hora de la Botanica»: una hora suonata da una banda da matrimonio, col coro;
  5. «They Killed Gramma Over Her Television» (titolo in inglese anche in italiano): rock malinconico fine anni Ottanta, si
     apre con un televisore che si accende e si chiude spegnendolo;
  6. «Gruppa Krovi» 8-bit, cover chiptune della canzone dei Kino, un file vero [richiesta di Davide, 16 dicembre; la
     canzone è protetta da diritto d'autore];
  7. «Chișinău 96'», un file vero messo da XVII il 16 dicembre;
  8. «Sârba de la gară»: taraf da matrimonio in terzine, con una doina lenta in mezzo e la ripresa che accelera;
  9. «Toți la podea» («tutti a terra»): il rave dell'assalto in banca. C'è solo dopo il primo colpo riuscito [Phil, 27
     dicembre; il titolo è una proposta]. Finché manca, T la salta.

  Poi la cassetta, se c'è. Escono da un altoparlante piccolo, tutte forti uguali; la lucina sul cruscotto; si sentono anche da
  fuori, nello spazio.

- **Effetti sonori:** campioni calcolati da noi (`suoni/`), da una a sette varianti l'uno, niente presi da fuori
  [deciso, Phil, 22 dicembre: quelli di prima erano generici]. Cassetto, nascondiglio, catena, barricata, telefono,
  manette, torcia, borsa, cartina, manovella e ponte di Navi hanno ognuno il suo. In più: il fiatone dopo una corsa
  lunga, il cuore in gola con un agente a piedi alle calcagna, la radio degli agenti che gracchia (si sente dove
  sono fino a 26 m), l'acqua del lago, e di notte ogni tanto un treno o una civetta [proposta].
- **Specchietti veri:** retrovisore interno e i due laterali mostrano davvero cosa c'è dietro
  (uno aggiornato per fotogramma, solo per chi è seduto).
- **Baule a mano:** da dietro la macchina, con niente in mano e niente dentro, E apre e chiude il coperchio. Con il baule
  aperto la roba pesante si può anche **buttare dentro** (clic o la si molla lì). Quanta ce ne sta e come si carica: «Baule e
  vano», più su. Il server controlla posto, distanza e che sia roba pesante.

### Mappa di carta (M) [deciso]

Con M il personaggio tira fuori una mappa di carta: si vede dove sei (freccia rossa), la base (casa rossa), la
macchina, il chiosco, i compagni col colore del ruolo, le soffiate e, con la radio al livello 2, la milizia
[proposta]. Con la mappa in mano si cammina piano e non si usa E [proposta].

**Più leggibile, coi palazzi numerati** [deciso da Phil; come: proposta, 12 dicembre]:

- Ogni palazzo ha un numero da 1 a 19, lo stesso sulla mappa, sulle targhe blu sopra i portoni e sulle insegne
  accese sui tetti. Ogni porta d'appartamento ha il suo interno scritto sopra.
- Sulla mappa i palazzi arancioni sono quelli in cui si entra stanotte, gli altri sono grigi.
- Ogni soffiata ha una lettera: l'etichetta sta davanti al portone giusto, e di fianco alla mappa (o alla
  lavagna) c'è scritto dove andare: «A · palazzo 7, int. 5 (3° piano, a sinistra)». I piani si contano
  all'italiana (terra, 1°, 2°…).

**Ridisegnata da zero** [chiesto da Phil, 26 dicembre; come: proposta], codice in `client/src/game/map/`:

- Il foglio in mano sta sullo schermo come l'inventario, fuori dalla ripresa a 240 righe, così i testi si leggono. Sulla
  lavagna c'è lo stesso disegno coi numeri grandi e senza i nomi piccoli.
- Il fondo è spento. Arancione pieno solo dove si entra stanotte, giallo la base, verde petrolio i posti che servono, col
  nome scritto accanto. Rosso vuol dire soffiata (e la banca, la notte del colpo).
- La legenda è una riga e dice solo quello che c'è in quel momento. I compagni hanno il nome, la milizia una stella.
- Navi ha un foglio alto e stretto coi nomi ai margini e una riga fino all'edificio: niente più lettere, che si
  confondevano con quelle delle soffiate.
- Le soffiate: due righe l'una, pericoli in rosso; se lo schermo è basso sparisce l'elenco della roba, mai una soffiata.

### Upgrade a livelli [deciso: negozio nella base; livelli e prezzi: proposta]

Borse e scarpe non stanno più qui: si comprano all'armadio, ognuno le sue.

Ogni attrezzo ha 3 livelli, comprati dallo Zio Tolea con la cassa della banda:

| Attrezzo                            | Prezzi (lei)     | Effetto per livello                                                                                |
| ----------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------- |
| Grimaldelli                         | 350 / 650 / 1100 | serrature ×0,8 / ×0,65 / ×0,5                                                                      |
| Pile e torce                        | 120 / 260 / 500  | torcia più forte e lunga, poi più larga                                                            |
| Radio sulla frequenza della milizia | 400 / 700 / 1000 | milizia +10 / +20 / +30 s; dal 2 si vede sulla mappa                                               |
| Soffiate dal portinaio              | 200 / 500 / 900  | 3 / 5 / 8 case ricche segnate; dal 2 anche cosa c'è dentro; sempre se sono armati e se c'è il cane |

Senza soffiate la lavagna ne segna comunque una. Le soffiate valgono per la notte che viene (il bottino è
già deciso dal seme).

**Le soffiate stanno nelle palazzine** [deciso da Davide, 18 dicembre]: il portinaio dà le case più ricche, ma fra le
soffiate c'è al più una villetta (una di quelle aperte stanotte), e nessuna quando la soffiata è una sola. Prima le
villette, più ricche di tutto, si prendevano quasi tutte le soffiate.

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

**La gente e le ore** [ordine di Phil, 24 dicembre: meno gente davanti alla banca, e che cambi con l'orario; gli orari:
proposta]. Nel quartiere e a Navi ognuno esce alle sue ore (`client/src/npc/hours.ts`): la spesa al mattino, i ragazzi dopo
scuola, il passeggio e il domino la sera, gli ubriachi fino alle quattro, chi va al lavoro prima dell'alba. I percorsi li
assegna una mappa di calore: ognuno prende la strada più scarica nelle sue ore. Nessuno compare o sparisce a meno di 45 m da chi
gioca. Le mappe di prima e dopo sono in `docs/mappa/gente-quartiere.jpg` e `gente-navi.jpg`; i numeri per rifarle li dà
`life.census`.

**Mappa nuova** [deciso da Phil, 14 dicembre; pianta e dettagli: proposta; nel gioco]: quella di prima era troppo quadrata, simmetrica
e povera di dettagli. Questa è irregolare e larga 380 m, con un viale che curva, quattro uscite, stradine fino ai portoni,
negozi, scuola, casette, fosso con gli orti e un cantiere fermo. I negozi per ora sono chiusi. Pianta, modelli e
ordine dei lavori: `docs/mappa/README.md`.

**Case sparse** [deciso da Phil]: i palazzi stanno lontani fra loro, con cortili grandi e alberi. La base e il
posto della macchina sono rimasti dov'erano anche nella mappa nuova.

**Case da svaligiare lontane dalla base** [deciso da Phil, 12 dicembre]: nel palazzo del garage non c'è più la
scala aperta: ci si va in macchina o a piedi attraversando la strada.

**Palazzi aperti a caso ogni notte** [deciso da Phil, 12 dicembre]: ogni notte si entra in 3 palazzi su 6
possibili (3, 4, 5, 10, 16, 19), sorteggiati dal seed della notte; gli altri hanno il portone chiuso. Di giorno
la mappa sulla lavagna mostra già quelli della notte che viene [proposta]. Restano sempre chiusi il palazzo
della base e tutti gli altri [proposta].

**Dieci piante diverse** [deciso da Phil che siano tante e diverse; quali: proposta, 12-13 dicembre], in
`client/src/world/apartments/apartmentPlans.ts` e `apartmentPlans2.ts`. In un palazzo di cinque piani non se ne ripete
nessuna, in quelli di nove si ricomincia dopo cinque piani:
_classica_ (soggiorno con cucina, camera dietro), _corridoio_ (lungo e stretto, stanze in fila),
_anello_ (quattro stanze attorno al bagno: si gira in tondo e si scappa dall'altra parte), _monolocale_ (alcova
dietro mezzo muro), _accumulatore_ (pile di roba a serpentina: le alte coprono chi sta in piedi, le basse solo
chi è accucciato), _trilocale_ (ingresso, disimpegno, bagno vero, cucina a L), _famiglia_ (corridoio in mezzo,
cameretta con due letti singoli), _officina_ (mezza casa è il laboratorio di uno smanettone, stanze in tondo),
_kommunalka_ (cucina in comune e tre stanze sullo stesso corridoio), _trenino_ (stanze una dietro l'altra).
Ogni pianta dice anche il giro di chi non dorme.

**Altre dieci piante** [proposta di XVII, 16 dicembre; ramo `piante-nuove`], in `apartmentPlans3.ts`, arredate anche
coi mobili nuovi. Con venti piante non se ne ripete nessuna nemmeno nei palazzi di nove piani:
_castello_ (famiglia numerosa: cameretta col letto a castello, il box e la scrivania del bambino), _ripostiglio_
(sgabuzzino col banco, lo scaffale degli attrezzi e il congelatore, divano letto in soggiorno), _ingresso_ (ingresso
lungo con la specchiera, telefono in fondo al corridoio, studio col divano letto), _cucinone_ (si entra nel cucinone col
tavolo grande, telefono in cucina), _nonna_ (si entra in cucina con la stufa a legna, stufa di maiolica e pendolo in
soggiorno, macchina da cucire in camera), _doppia_ (camera e cameretta dietro, disimpegno di traverso col telefono),
_lungo_ (corridoio lungo sul muro della scala, soggiorno largo quanto la casa, telefono nel corridoio), _sartoria_ (tre
strisce: soggiorno e laboratorio della sarta, cucina e bagno in mezzo, camera lunga), _studenti_ (studio col telefono e
la cucina in fondo alla casa), _centrale_ (disimpegno davanti, soggiorno in mezzo da cui si va nelle due camere).
Nelle piante vecchie: la specchiera nell'ingresso di _corridoio_, la scrivania del bambino nella cameretta di
_famiglia_.

**Palazzo 19 con la chiocciola e l'ascensore** [deciso da Phil, 16 dicembre; la proposta dei «palazzi con un carattere»
è bocciata]: il 19 ha una scala a chiocciola con in mezzo un ascensore sovietico che funziona e si usa, deciso dal
server. Anche: dieci mobili e dieci piante nuove, cinque oggetti nuovi da rubare, un po' meno termosifoni, il bottino
solo nelle stanze dove ha senso. Il lavoro: `docs/persone-nuove.md`, «Poi: palazzo 19…».

**L'ascensore rifatto** [deciso da Phil, 30 dicembre: modello, interni e collisioni migliori]: cabina di finto legno
sporco, specchio crepato, corrimano, pulsantiera coi tasti bruciati, scritte e annunci; sopra la porta si accende il
piano dove si è, sulla pulsantiera quello dove si va, sui pianerottoli la spia rossa quando viaggia e quella verde dove
sta arrivando [proposta]. Chi è sulla soglia mentre si chiude viene accompagnato dentro o fuori, dalla parte più vicina
[proposta]: nessuno resta incastrato. Tempi, rumore e vicini che sentono non cambiano.

**Il bottino nelle stanze giuste** [proposta di XVII, 16 dicembre; ramo `bottino-stanze`]: ogni oggetto ha le sue
stanze (`ITEM_ROOMS` in `shared/src/items.ts`: cetriolini e vodka in cucina, televisore in soggiorno o in camera,
trapano in officina, nel corridoio o nello studio…). Se lì non c'è posto va nella stanza più simile (`ROOM_NEAR`),
mai in bagno per ripiego. Sempre col seme della notte, uguale per tutti.

**Cinque oggetti nuovi e meno termosifoni** [proposta di XVII, 16 dicembre; ramo `bottino-nuovo`]: macchina da
scrivere (120 lei), ferro da stiro (30, anche nelle case povere), mangianastri doppio (150), scatola di medaglie (170,
rara, anche nel baule), fisarmonica (210, rara, nove caselle). I termosifoni sono due in metà delle case e
uno nelle altre (uno e mezzo in media), tirati col seme della casa.

**Altri cinque oggetti** [chiesti da Phil, 22 dicembre; quali, prezzi e posti: proposta]: binocolo militare (95 lei, anche
nel baule), violino (230, raro), videogioco tascabile (65, anche nei cassetti e nelle case povere), proiettore di filmini
(140), matrioske (45, anche nella vetrina e nelle case povere). Quanta roba c'è in una casa non cambia.

**Tre oggetti moldavi** (1 gennaio) [chiesti da Phil; quali e i valori: proposta]: nai, cioè il flauto di Pan (150), camicia ricamata
(95), brocca di terracotta (50, anche nella vetrina e nelle case povere).

**Attrezzi dimenticati** [chiesti da Phil, 1 gennaio: «molto molto raramente»]: in una casa su 80 circa [proposta] c'è un attrezzo
della cintura (pinze, piede di porco, scotch, stetoscopio…). Chi lo prende lo tiene, nuovo: va alla cintura se c'è
posto, se no nell'armadio. Se ne aveva uno consumato torna nuovo; se ce l'ha già nuovo resta lì per un compagno. Non si vende e
non conta come bottino. Sta in fondo alla lista della casa (`rollApartment`), così il resto della casa non cambia.

**La radio sovietica** [chiesta da Phil, 22 dicembre]: in casa ce n'è una accesa che suona sempre la stessa canzone finché
qualcuno non la prende; poi tace, anche se la si posa. Al massimo una per palazzo o villetta [deciso da Phil]; è rara
[deciso da Phil, 24 dicembre]: c'è in uno su dodici, vale 120 lei [proposta]. Dal pianerottolo si sente ovattata, da un paio di piani: si capisce in che casa sta. Non sveglia
nessuno e non copre i rumori [aperto].

**Il palazzo 7 si apre** [proposta di XVII, 16 dicembre; prova, ramo `palazzo-7`]: la torre 7 (`c5` in `pianta.json`,
16×16 m, girata di 30°) diventa un palazzo di nove piani a una scala sola, dritto, 17×12 m, col portone a sud su una
stradina nuova («Davanti al 7»). Due case per piano, diciotto in tutto (`a24-…`, coi soliti numeri sulle porte).
Così i palazzi che certe notti si aprono sono sette, e ogni notte se ne aprono sempre tre.

**Si aprono quasi tutti i palazzi** [proposta di XVII, 17 dicembre; ramo `palazzi-aperti`]: anche l'1, il 2, il 6, l'8, il
9, il 14, il 15, il 17 e il 18 hanno la scala e le case, come il 7 (il 3 e il 4 c'erano già, aperti certe notti).
Restano chiusi solo la base (11), il 12 col garage del vicino e la torre 13. Chi ha un interno sta dritto, è profondo
12 m e ha il portone a sud, quindi: le torri 8, 9 e 18 diventano palazzi 17×12 a una scala come il 7 (il 9 resta di
dodici piani, ventiquattro case); l'1 e il 6 non sono più girati (l'1 scende di 2 m e il 6 di 5 m, per stare lontani
dalle stradine); il 2, il 14 e il 17 hanno il portone a sud invece che a est o a nord (il 2 sale di 3 m e il 14 scende
di 8 m, per avere la strada vicina al portone); il 15 da 12×40 diventa 17×12 (più largo non ci sta fra il grande
magazzino e la strada); al 18 si arriva da una stradina nuova («Al portone del 18»). Le case in tutto sono 214. Ogni notte se ne
aprono sempre tre (deciso da Phil), ora pescati fra sedici: lo stesso palazzo capita più di rado.

**Mobili al muro** [deciso da Phil, 13 dicembre]: niente mobili sospesi o in mezzo alla stanza. Le piante sono
disegnate per palazzi profondi 12 m: tutti quelli che si aprono lo sono, anche quelli di nove piani [proposta]. `npm run piante` costruisce tutte le
case e segnala mobili staccati dal muro o sovrapposti, finestre e porte coperte, roba sospesa o irraggiungibile,
passaggi chiusi: va lanciato dopo ogni modifica alle piante o all'arredo.

**Telefono** [deciso da Phil, 13 dicembre]: mai vicino all'ingresso. Almeno 3 m dalla porta, e ogni pianta
dice dove [proposta].

**Città meno copia-incolla** [proposta, 12 dicembre]: ogni palazzo ha uno stile di facciata, a rotazione così
due vicini non sono mai uguali: pannelli coi giunti a vista, fasce di colore sotto le finestre, mattoni col tetto
a padiglione, fianchi ciechi col mosaico (sole, onde, vite: motivi inventati). Ogni cortile
è diverso: quello della banda ha giostre, campetto da calcio e piccionaia; quello lungo pergola con l'uva, orto e
pozzo; le torri la piastra da basket; la scuola il campo grande col muro scritto.

### Tipi di scala [deciso da Phil, 17 dicembre: questi tre; come si gioca e numeri: proposta]

**Dal 22 dicembre ogni palazzo ha la sua scala** [deciso da Phil: tutti i palazzi e due tipi in più; quale a chi, come
si giocano i due nuovi e i numeri: proposta]. Nessuno ha più la scala semplice a due rampe:

| Scala                    | Palazzi    |
| ------------------------ | ---------- |
| Portinaia                | 10, 7, 2   |
| Crollata                 | 18, 8, 15  |
| Ballatoio                | 16, 14, 17 |
| Col pozzo (nuova)        | 9, 1, 5    |
| Passante (nuova)         | 4, 3, 6    |
| Chiocciola con ascensore | 19         |
| Portuali (nuova)         | Navi 2, 4  |

Il ballatoio sta sui palazzi bassi con la testata di destra libera. Nel 15, che ha cinque piani, è crollata la rampa
fra il terzo e il quarto; nell'8 e nel 18 quella fra il quinto e il sesto.

- **La scala col pozzo:** tre rampe attorno a un vuoto largo 90 cm, con la ringhiera di ferro battuto. Alla ringhiera
  del pianerottolo, E cala la roba trascinata fino in fondo, o si scavalca e si salta (dal secondo piano in su ti stende,
  come dal ballatoio). In cambio la tromba rimbomba: sulle scale ti sentono anche dal piano di sopra e da quello di sotto.
- **La scala passante:** il vano attraversa tutto il palazzo. Una rampa sola per piano, lunga e dritta, e accanto il
  corridoio per tornare al pianerottolo. Al piano terra il corridoio finisce in una porta di ferro sul retro: due uscite
  per scappare, ma anche due entrate per la milizia. Le notti che il palazzo è chiuso è chiusa anche lei.

- **La casa dei portuali** [chiesto da Phil, 26 dicembre: un tipo nuovo di palazzina a Navi e due palazzine da derubare là;
  com'è fatta e come si gioca: proposta]: un vecchio deposito di mattoni diventato case, coi numeri 2 (quattro piani) e 4
  (tre) di Navi, 14 case in tutto. La scala è di legno e scricchiola come quella delle villette, piano se si sale
  accucciati. In cambio a ogni piano, sul muro davanti del pianerottolo, c'è il portellone di carico: E cala la roba
  trascinata in strada col paranco, o si scavalca e si salta (dal secondo piano in su ti stende). Tutt'e due sono aperte
  ogni notte: tanto ci si arriva solo pagando il ponte. Le soffiate ne parlano solo se il ponte è pagato, e sulla cartina di
  Navi sono arancioni col loro numero. Modelli: `blender/scale/portuali.py`.

I tre tipi di partenza (fissi, dalla pianta) cambiano come si fa il palazzo:

- **La portinaia:** al portone una guardiola a vetri con la portinaia, sveglia per tutta la notte a turni: sonnecchia,
  si sveglia, guarda le scale, rimette su la radio. Se ti vede quando è sveglia chiama la milizia dal telefono della
  guardiola (come una nonna). Si passa quando dorme, chinati e piano, o si entra da un balcone basso; un colpo la
  stende come gli altri abitanti, ma il telefono resta lì. Tempi dei turni e quanto vede: proposta.
- **La scala crollata:** una rampa fra due piani (a metà palazzo) è crollata e chiusa da una barricata di rottami
  (armadio, rete del letto, assi, copertoni). Sopra ci sono le case più ricche [proposta]. Si passa solo se il Forte
  sfonda la barricata (lungo, con un po' di rumore) o da fuori, per i balconi; la milizia non sale finché la
  barricata è in piedi. Le macerie si scavalcano solo a mani vuote: la roba pesante va calata dal balcone.
- **Il ballatoio:** un palazzo basso (3–4 piani) con le porte delle case su un ballatoio esterno, coperto dalla
  ringhiera e coi panni stesi, e una scala esterna. Le porte si vedono dalla strada: le ronde e i passanti ti vedono
  mentre scassini. Però si scappa saltando giù (dal primo piano senza farsi male, più su ci si stordisce) e la roba
  si cala direttamente in strada.

I modelli li fa fred (`docs/persone-nuove.md`, «Tre tipi di scala»); poi la scala nel gioco, un tipo per volta.

**La portinaia nel gioco dal 18 dicembre** (ramo `scala-portinaia`) [proposta, i numeri]: al palazzo 10 (`"scala":
"portinaia"` in `pianta.json`), le notti che è aperto. La guardiola sta sotto la seconda rampa, contro il muro a
destra del portone; la portinaia guarda dall'angolo del vetro l'ingresso, il portone e il piede della prima rampa (fino
a 9 m, chinati 3 m). Un giro di 75 secondi: 25 sveglia (testa dritta, si guarda intorno), 50 che sonnecchia (testa
giù); il giro viene dall'ora della notte, uguale per tutti. Se ti vede sveglia alza la cornetta (lo vedono tutti) e
dopo 9 secondi la milizia è chiamata, una volta per notte. Manca la radio.

**La portinaia vede solo l'androne, e russa (Davide, 18 dicembre)** [proposta]: prima, da sveglia, ti vedeva dal
marciapiede attraverso il portone aperto (fino a 9 m) e da fuori non si capiva se dormiva: entrare senza farsi
scoprire era quasi impossibile. Ora vede solo chi è già dentro il palazzo; quando sonnecchia russa piano ogni 3
secondi (si sente fino a 12 m, quindi dal portone): è il momento di entrare. Da sveglia la soglia del portone le sta a
un metro e mezzo, e ti vede anche accucciato: si aspetta che russi.

**La portinaia si vede dormire (26 dicembre)** [chiesto da Phil: vetri trasparenti, vederla dormire, capire quando sta per
svegliarsi; i tempi del preavviso: proposta]: la guardiola è rifatta coi vetri grandi e trasparenti, il banco basso e una
lampada accesa sopra di lei; si vede dal portone e dall'androne. Il giro resta di 75 secondi, 25 sveglia e 50 che dorme
(`client/src/game/doze.ts`), e si legge dalla posa e dai versi:

| Secondo del giro | Cosa fa                                                                                                                                                                                                                   | Ci vede |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 0–20             | Sveglia, dritta, si guarda attorno (nel primo secondo finisce di stiracchiarsi)                                                                                                                                           | sì      |
| 20–25            | Le viene sonno: sbadiglia con la mano davanti, la testa cala a colpi, gli occhi a mezz'asta                                                                                                                               | sì      |
| 25–69            | Dorme: russa ogni 3,2 secondi e petto, spalle e testa salgono con la russata; un braccio penzola. Due sobbalzi, muti                                                                                                      | no      |
| 69–75            | Il preavviso: il russare si strozza (69), si agita, un grugnito e la testa che risale a scatti (70,6), due colpi di tosse (72,2), apre l'occhio dalla parte del portone (73), si stiracchia con le braccia in alto (73,7) | no      |

Il preavviso sta dentro i 50 secondi di sonno: finché non è finito si passa. Lo stesso fanno i custodi di municipio,
chiesa e mercato di Navi e il vignaiolo in cantina, con la voce da uomo.

**La portinaia si colpisce dal 18 dicembre** (ramo `portinaia-colpita`, Davide) [proposta]: un colpo d'arma (non i
piombini) la butta giù dalla sedia, morta, ragdoll come gli invitati e gli abitanti (il corpo `portinaia:<palazzo>`,
deciso dal server, uguale anche per chi arriva dopo; il Forte la può sollevare). A terra non vede e non chiama più; se
stava facendo il numero, la milizia non arriva (se l'ha già chiamata, resta chiamata). Il vetro della guardiola ferma i
colpi (il modello di fred lo fa solido): si colpisce dalla porta di legno, sul fianco verso il portone. Ai piombini
urla e basta.

**La barricata chiude solo la rampa crollata (22 dicembre):** prima era larga quanto il vano e chiudeva anche la rampa che
arriva da sotto, quindi il pianerottolo della barricata non si raggiungeva. Ora è larga quanto una rampa.

**La scala crollata nel gioco dal 18 dicembre** (ramo `scala-crollata`) [proposta, i numeri]: al palazzo 18 (`"scala":
"crollata"` in `pianta.json`, il piano in `COLLAPSED_STAIRS` di `shared/src/items.ts`). È crollata la prima rampa del
quinto piano (fra il quinto e il sesto): al suo posto il mucchio di macerie coi gradini appesi e il cartello, e al
piede del mucchio la barricata di rottami, larga quanto il vano. Il Forte la sfonda tenendo premuto E per 12 secondi
(dal 22 dicembre 2 di rumore al secondo invece di 8 [deciso da Phil: meno; il numero: proposta]: chi dorme sul
pianerottolo al massimo si agita, prima si svegliava; si scrive «ha sfondato una barricata»); da lì resta sfondata per tutti fino
alla notte dopo. Dal buco si sale sulle macerie solo a mani vuote: con roba in braccio o trascinata il buco resta
chiuso, e la roba va calata dal balcone. Finché la barricata è in piedi la milizia non sale sopra il quinto piano.
Sopra la crollata le case ricche sono il 60% (altrove il 20%).

**Il ballatoio nel gioco dal 18 dicembre** (ramo `scala-ballatoio`) [proposta]: al palazzo 16 (`"scala": "ballatoio"` in
`pianta.json`), cinque piani. Le piante delle case hanno la porta sul muro di fianco, verso la scala: per non rifarle,
le porte restano dove sono, in una nicchia per piano aperta sul ballatoio (il vecchio pianerottolo, senza muro
davanti e senza rampe dentro), e dalla strada si vedono. Dal primo piano in su il ballatoio corre lungo tutta la
facciata; sulla testata di destra la scala esterna: ogni piano sale dritto da dietro fino al ballatoio di sopra, e
per la rampa dopo si torna indietro sulla passerella accanto. Col ballatoio le case non hanno balconi (da una
portafinestra spalancata sul ballatoio si entrerebbe senza scassinare) e le targhe col numero restano sugli altri
lati. Alla ringhiera: E scavalca e salta giù (dal primo piano niente, dal secondo in su l'atterraggio ti stende, la
stessa regola di sempre: più di 12 m/s), o con la roba trascinata E la cala in strada. La milizia sale dalla scala
esterna. La `facciata-ballatoio` di fred (facciata gialla con le porte ogni 7 m) non è usata: va con case che hanno la
porta sulla facciata, che ancora non ci sono.

**Il ballatoio rifatto, 30 dicembre** (ramo `palazzo-ballatoio`) [chiesto da Phil: «rifallo meglio tutto, sia scale che
edificio»; come: proposta]: il fuori dei palazzi 16, 14 e 17 è nuovo (`world/city/ballatoio.ts`), il gioco è quello di
prima. La facciata è a campate da 3,6 m circa: intonaco caduto con la fascia a smalto, finestre con le grate, zoccolo di
pietra e marciapiede sotto, pilastri fino a terra, tettoia di lamiera in cima; le porte stanno in un portale con la sua
lampada. Ogni palazzo ha la sua tinta (ocra, rosa vecchio, verdino). Sulla testata di destra c'è una **torre della
scala** larga 2,7 m: due rampe per piano col pianerottolo a metà, si parte da davanti e a ogni giro si torna sul
ballatoio, quindi la passerella di ritorno non c'è più. Una lampada per piano la fa vedere da lontano. In cima la
chiude la tettoia. La targa col numero resta sulla testata, dietro la torre, e non attraversa più le rampe. Dalla
ringhiera si salta o si cala la roba anche dai due capi e dalla torre; la roba lasciata per terra contro la ringhiera
resta sul ballatoio.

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
  accessibile. Si entra solo in alcuni (scala aperta, luci, soffiate), e quali sono cambia ogni notte [deciso].
- **Come si fa grande senza pesare** [deciso]: i palazzi chiusi sono generati a runtime da moduli (i
  blocchi sovietici erano davvero prefabbricati e in serie), disegnati in istanze, con livelli di dettaglio
  e caricamento a riquadri. Si scarica una pianta leggera della città, non la città.
- **Dimensione** [deciso]: circa 2,5 x 2,5 km, città continua; attraversarla in auto richiede 2-3 minuti.

## Le villette [proposta di Davide, 17 dicembre]

Le sei casette a est del quartiere (`"tipo": "casetta"` in `pianta.json`): un piano e la soffitta, la cantina sotto, il
cortile con lo steccato, l'orto, il pollaio, il capanno. Non sono «un appartamento più piccolo»: lì dentro abita
**sempre una famiglia** [deciso da Phil, 17 dicembre], e la casa ha un fuori che conta quanto il dentro.

**Solo due villette aperte per notte** [deciso da Davide, 18 dicembre]: ogni notte sono aperte due villette, sempre
compresa quella della festa se c'è, le altre a sorte con la notte (`openVillas` in `shared/src/items.ts`). Nelle
altre la famiglia è via, nonno del capanno compreso: porta e finestrella sono sbarrate («Stanotte la famiglia è via: è
tutto sbarrato»), dentro non c'è nessuno, e non escono nelle soffiate. Cortile, cancello e moto col sidecar restano.

### Sei villette diverse [proposta di Davide, 19 dicembre]

Sei tipi di villetta, dentro e fuori, al posto della casetta di oggi, uno per villetta: la casa lunga col portico (la
stanza buona chiusa a chiave), la casa con la soffitta (si entra dall'abbaino), la casa del funzionario (muro alto,
cassaforte, la Volga in garage), la casa del vignaiolo (la cantina grande nel pendio), la casa da finire (si entra
dal ponteggio), la casa del meccanico (l'officina sulla strada). Piante e spiegazione: `docs/mappa/villette/README.md`;
i modelli nella todo di Filippo, `docs/filippo.md`.

**Fatta la prima, la casa con la soffitta** (21 dicembre, ramo `villetta-soffitta`): è la villetta del palazzo 140
(`villaKind` in `shared/src/items.ts`), una delle due dove non si fa mai la festa [proposta].

- **Le misure** sono quelle della casetta, 10 × 8 e non 11 × 10 come nella pianta [proposta]: così cortile, cantina,
  porta e stanze di sotto restano al loro posto e funziona tutto quello che c'era già.
- **Di sotto** soggiorno, cucina, la stanza della stufa coi nonni, e dietro la stanza della **scala**, con l'armadio e
  la cassaforte. **Di sopra** il pianerottolo con l'abbaino, la camera dei genitori (letto, culla, cassapanca, baule) e
  quella dei figli.
- **L'abbaino:** dall'angolo dietro della casa si sale per la grondaia, solo a mani libere, e si arriva sul
  pianerottolo; dallo stesso posto si torna giù. La porta di casa resta chiusa. La grondaia è vicina al cane alla
  catena: è il prezzo di questa strada, la finestrella della cantina non ce l'ha.
- **La scala scricchiola** [proposta]: rumore 1,6 al secondo in piedi, 0,25 accucciati, in più dei passi. La lamiera
  del tetto fa 1,5. Da un piano all'altro si sente 0,35 volte (nella stanza accanto 0,5).
- **La famiglia usa la scala:** chi si sveglia di sopra scende al telefono, chi è di sotto sale a controllare.

**Tre case e tre cantine** (21 dicembre, ramo `ville-nuove`, chiesto da Phil; i numeri e gli abbinamenti sono una
proposta): ogni villetta ha un tipo di casa e un tipo di cantina (`villaKind` in `shared/src/items.ts`), e tutti i tipi
ci sono sia nel quartiere sia a Navi. La cantina è un modello a parte, da mettere sotto qualunque casa.

| Villetta        | Casa        | Cantina     | Villetta | Casa        | Cantina     |
| --------------- | ----------- | ----------- | -------- | ----------- | ----------- |
| 136 (Ponchutov) | meccanico   | distilleria | Navi V1  | portico     | terra       |
| 137 (la festa)  | portico     | volta       | Navi V2  | vignaiolo   | volta       |
| 138             | cantiere    | terra       | Navi V3  | casetta     | distilleria |
| 139             | vignaiolo   | distilleria | Navi V4  | funzionario | distilleria |
| 140             | soffitta    | volta       | Navi V5  | soffitta    | volta       |
| 141             | funzionario | volta       |          |             |             |

- **La casetta** ha la veranda a vetri e, in fondo al corridoio, una **scala a due rampe**: quella vecchia era a 51
  gradi e non la saliva nessuno (il giocatore si ferma a 50). Adesso si va in **soffitta**, fra il telaio, gli scatoloni
  e la cassapanca, e c'è qualcosa da rubare anche lì. Scricchiola come quella della casa con la soffitta.
- **La casa col portico** è quella di paese: tetto a quattro falde, portico di legno su tutto il davanti, dentro una
  cucina grande col tavolo della famiglia e dietro la camera. Niente piano di sopra. In cortile pergola e forno di terra.
- **La casa con la soffitta** ha gli angoli di mattoni e il portichetto coi muretti; di dentro è la stessa, più piena.
- **I colori** di intonaco, tetto, legno e fascia dipinta dentro cambiano da casa a casa.
- **La cantina di terra** è quella di prima. **Quella a volta** è lunga il doppio, con le botti, il torchio e le
  bottiglie nelle nicchie: una damigiana in più. **La distilleria** ha due stanze e l'alambicco: un pezzo di rame in più.
  Finestrella e botola restano allo stesso posto in tutte.
  **Le quattro che mancavano** (23 dicembre, ramo `villette-quattro`, chiesto da Phil; numeri, prezzi e abbinamenti sono una
  proposta). Fuori sono case nuove, dentro usano le stanze delle altre tre (`villaShape` in `world/apartments/villa.ts`);
  le regole della roba attorno sono in `shared/src/annexes.ts`. Valgono solo le notti in cui la villetta è aperta.

- **Il funzionario** (dentro come la casa con la soffitta, più la scrivania): mattoni rossi, **muro di cinta** coi cocci di
  vetro, cancello di ferro, gazebo. Dietro qualcuno ha lasciato una **scala appoggiata al muro**: si scavalca nei due sensi
  senza toccare il cancello. Il **garage** ha la serratura buona e dentro la berlina nera, caviale, cristalli e batteria. La
  **cassaforte** c'è sempre: la apre lo Scassinatore come le altre, oppure chiunque in 2,5 s dopo che uno della banda ha
  guardato **dietro il calendario in cucina**, dove c'è la combinazione.
- **Il vignaiolo** (dentro come la casa col portico): calce bianca, tetto di canne. La cantina sotto il dosso di terra (il
  **beci**) ha la porta sua, le botti e le **cassette di vino buono** (150). Lì dentro **dorme il vignaiolo**: ogni tanto si
  sveglia, e se vede qualcuno fa chiamare la milizia, come le portinaie.
- **La casa da finire** (sotto come la casetta): il primo piano è grezzo, all'aperto. Ci si sale dal **ponteggio** a mani
  libere, e dalla scala si scende in casa senza toccare la porta. In cortile il **generatore** (280, a due mani), di sopra
  rame e trapano.
- **Il meccanico**: mattoni silicati. Dal 26 dicembre è la casa di Ponchutov e non si svaligia più; il **motore di macchina**
  (340, a due mani) adesso può stare nel garage del funzionario.
- **Non fatto:** il cane sciolto, la luce che si accende alle 5 dal meccanico, l'asse che cede, la berlina da guidare.

- `npm run piante` controlla anche le villette: mobili uno dentro l'altro o nei muri, porte, giri della famiglia,
  bottino sospeso o irraggiungibile.

### La famiglia

In ogni villetta da 3 a 6 persone, sorteggiate dalla casa e dalla notte (`rollApartment`, come oggi):

- **i nonni**: il nonno russa sulla poltrona davanti al televisore acceso, la nonna dorme nella stanza della stufa;
- **i genitori** in camera, di sopra in soffitta se c'è;
- **i figli piccoli** nel lettino (come i bambini delle culle: piangono, si prendono in braccio);
- **il figlio grande che torna tardi**: non è in casa all'inizio. Fra l'1 e le 3 torna a piedi dal bar, un po'
  ubriaco, apre il cancello e attraversa il cortile. Se trova qualcosa di strano (il cane slegato, la porta aperta, un
  estraneo) sveglia tutti.

Ognuno si comporta come gli abitanti di oggi (nonna al telefono, nonno con la scopa), ma **si svegliano a catena**:
chi si sveglia chiama gli altri per nome, e dopo pochi secondi in casa sono in tre. Il telefono c'è, ma è uno solo e
sta nel corridoio: è il primo posto da tenere d'occhio.

### Colpo 1: dalla cantina, di notte

**Nel gioco dal 17 dicembre** (ramo `villette-cantina`): le sei casette sono aperte, con la famiglia (padre e madre
sempre, nonno e nonna quasi sempre), il risveglio a catena, la finestrella, la botola, la stufa coi soldi, il
televisore che copre il rumore e il cane alla catena.

**Il figlio grande, la roba della festa e il fruscio** (30 dicembre, ramo `navi-turni`; regole e numeri in
`docs/turni-navi.md`, §9) [proposta]: in una villetta aperta su due il figlio torna dal bar fra l'1:45 e le 3; se trova
la porta aperta o il cane sparito sveglia tutti, se no va a dormire sul tappeto e **lascia la porta non chiusa a chiave**.

**Sistemate il 17 dicembre** (ramo `villette-sistemate`, dopo la prova di Phil) [proposta, i numeri]:

- **L'arredo** rifatto stanza per stanza contro i muri giusti, senza niente davanti alle finestre né nei passaggi:
  il soggiorno col divano davanti al televisore e la credenza; la cucina con la stufa a legna, il lavello, il tavolo
  e la dispensa; la stanza della stufa col letto della nonna; la camera col letto dei genitori, la culla e
  l'armadio contro il muro del corridoio.
- **Il cane alla catena** è lo stesso cane degli appartamenti (la trappola `cane`: si colpisce, si stende, muore,
  il Forte lo prende in braccio, Fred lo calma, il salame lo zittisce, lo stato lo tiene il server). Sta in cortile
  davanti alla cuccia: corre e morde solo dentro il cerchio della catena (2,6 m) e non passa i muri di casa.
- **Più roba:** oltre a quella di un appartamento, da 3 a 6 cose in più in casa, 2–4 nei cassetti, i soldi in uno o
  due nascondigli (la stufa, il materasso della nonna, la scatola dei bottoni sul tavolo della cucina, il buco
  dietro l'icona) e in cantina una o due damigiane di vino (70 lei, a mani piene), il salame di casa (50) e le
  conserve.

**Diverse dentro, e la roba grossa esce** (18 dicembre, ramo `villette-varie`, lavoro 23 di Davide) [proposta]:

- **Quattro piante** (`VILLA_PLANS` in `shared/src/items.ts`), una per casa dal numero del palazzo, così le sei
  villette vicine non sono uguali: la **solita**; la **ricca** (soggiorno e stanza della stufa scambiati, il tappeto
  appeso in camera, l'orologio a pendolo, 2 cose in più in casa, un cassetto pieno in più e sempre due nascondigli);
  la **povera** (cucina e camera scambiate: la botola è in camera, ai piedi del letto dei genitori; niente poltrona,
  tappeto e lampadario in soggiorno, 2 cose in meno, un solo nascondiglio); la **rovesciata** (tutte e quattro le
  stanze scambiate). I nascondigli dei soldi si spostano con le loro stanze.
- **La roba grossa della cantina esce:** con la damigiana in mano si sale e si scende dalla botola (te la porti
  dietro) e si tira il chiavistello della porta di casa senza mollarla; poi fuori dalla porta fino al baule. Dalla
  finestrella resta di no: ci si passa solo a mani libere.
- Le stanze dietro si scambiano solo nella casetta: nelle altre due case la scala e la cucina grande hanno il loro
  posto (21 dicembre, ramo `ville-nuove`).

Il colpo «pulito». Si entra **dalla finestrella della cantina**, a filo dell'erba sul retro: ci si passa solo
accucciati e senza niente in mano (le borse sì). Dalla cantina una botola porta in cucina.

- **Cosa c'è:** in cantina damigiane di vino, barattoli di conserve, il salame appeso, la bicicletta; in casa i soldi
  **nascosti**: nel materasso della nonna, nel cassetto della stufa sotto la cenere, nella scatola dei bottoni,
  dietro l'icona. Uno o due nascondigli per casa, mai gli stessi.
- **Il televisore del nonno:** finché è acceso copre il rumore nella stanza (barra RUMORE ridotta). Alle 2:30 le
  trasmissioni finiscono e resta il fruscio: copre meno. Se lo si spegne, il nonno si sveglia per il silenzio.
- **La stufa:** per prendere i soldi sotto la cenere si tiene E qualche secondo, e la cenere fa tossire (rumore).
- **Il cane alla catena** in cortile: abbaia a chi entra nel cerchio della catena. Fred lo calma come gli altri; col
  salame si zittisce; slegarlo è un rischio (gira libero per il cortile).
- **La roba grossa** (televisore, tappeto) non passa dalla finestrella: va portata fuori dalla porta di casa, che si
  apre da dentro col chiavistello (rumoroso, e la porta cigola).
- **Cosa va storto:** il figlio grande che torna e trova la finestrella aperta; un bambino che piange e sveglia la
  madre; le galline del pollaio che starnazzano se ci si passa vicino correndo.

### Colpo 2: la festa in cortile

**Le regole rifatte da capo il 31 dicembre** (ramo `matrimonio`) [chiesto da Phil: non si capiva cosa mettersi, rubare era
quasi impossibile, gli invitati passavano dai muri e gli spari non li fermavano]. Dove quello che è scritto più sotto dice
altro, vale questo. Numeri e modi: [proposta].

- **Vestiti.** Vanno bene ogni giacca e ogni paio di scarpe **comprati** (non quelli gratis, non il corpetto tattico), a
  volto scoperto (`shared/src/wedding.ts`). Lo dicono la lavagna e la cartina (cartellino «NOZZE» sulla villetta), l'armadio
  la notte della festa (✓ o ✗, e cosa manca), il negozio su ogni capo, e la festa quando ci si avvicina. Chi non ha niente
  prende giacca e scarpe **in prestito dallo stender accanto al tendone**: fino all'alba, e le vedono tutti.
- **Il sospetto**, una barra con l'occhio: sale finché qualcuno ti vede fare qualcosa di strano (più in fretta da vicino e
  per le cose gravi), scende se non ti guarda nessuno. Piena: chi rubava, o ha un'arma in mano, scatena la rissa; chi era
  solo vestito male, o girava per casa, viene **accompagnato fuori** da uno solo, con una spinta. Vino e maiale, vestiti
  bene, si portano via quasi senza dare nell'occhio.
- **In casa.** Esserci non è più un reato: vestito bene cercavi il bagno. La musica copre i rumori piccoli; col baccano
  grosso viene a vedere **uno solo**, guarda cinque secondi e se ne va. La nonna rientra in cucina ogni minuto e mezzo (prima
  ogni trenta secondi), e lo si legge.
- **La rissa.** Inseguono in **tre**, solo chi hanno visto rubare, passando dal cancello e dalla porta: un muro non si
  attraversa mai. Oltre la strada non vanno, e chi corre li semina. Se per 15 secondi non lo vedono, tornano a tavola, la
  musica riprende e nessuno chiama la milizia; però lo riconoscono. Un'arma puntata li ferma con le mani in alto.
- **Gli spari.** Uno sparo vicino, o un invitato colpito: **scappano tutti**, nessuno insegue più, e la festa è finita per
  quella notte. La milizia arriva prima (chiamata dopo 20 secondi invece di 45).

**Nel gioco dal 17 dicembre** (ramo `villette-festa`). Il cortile davanti è stretto, quindi il tendone sta sul prato
davanti al cancello, e la festa si fa solo nelle quattro villette sulla strada sterrata. Ci sono: i vestiti buoni
(giacca di pelle, cappotto, quella della NAVI, bundiță, abito, nera o bianca, e scarpe non da ginnastica); le due occhiate prima
della rissa; le buste sul cuscino dei padrini, che lo guardano a turno; la musica che copre il rumore; la hora ogni
due minuti, mezzo minuto; la nonna coi piatti dalla cucina; la rissa con gli uomini che inseguono e menano; il
miliziano invitato che chiama i colleghi dopo 45 secondi. Mancano ancora le casse di vino e il maiale da portare via.

**Sistemata il 18 dicembre** (ramo `villette-festa-sistemata`, lavoro 21 di Davide):

- **Ognuno fa la sua cosa.** Ai tavoli chi mangia, chi chiacchiera col vicino, chi beve, chi ascolta, e cambia ogni
  tanto; due in piedi che parlano in un angolo; uno che ogni minuto e mezzo va a fumare dietro il tendone; un ubriaco
  che barcolla nel passaggio fra le tavolate; la banda che suona davvero (ognuno il suo strumento, a tempo): dal 22
  dicembre «Hora miresii», la hora della sposa, melodia popolare, lenta a tavola e al doppio durante il ballo
  (`suoni/nozze.py`, `client/src/audio/wedding.ts`) [chiesta da Phil]. Durante la
  hora chi resta seduto guarda e batte le mani; il cerchio gira sempre più veloce e si stringe ogni quattro battute,
  con le braccia alzate. Tutto dal seme e dall'ora della notte, uguale per tutti.
- **Si colpiscono come gli abitanti.** Invitati, sposi, padrini, banda e nonna: col colpo vero cadono morti e fanno da
  ragdoll (si possono sollevare e trascinare), coi piombini cadono e si rialzano. Uno sparo vicino alla festa, anche a
  vuoto, fa scoppiare il caos: donne e vecchi scappano, gli uomini inseguono.
- **Due momenti per prendere il regalo senza rissa, che si vedono e si aspettano:**
  - **il brindisi** (al secondo 105 della notte, poi ogni due minuti, per 20 secondi): il padre della sposa va in
    mezzo, tutti si alzano col bicchiere e guardano lui; al cuscino delle buste non guarda nessuno;
  - **la hora dei padrini** (una hora sì e una no, la seconda al secondo 165): anche padrino e madrina vanno a
    ballare, e il cuscino resta solo. Le altre hore i padrini restano seduti.
    Chi è vicino alla festa legge quando cominciano («Il padre della sposa si alza col bicchiere…», «Anche il padrino e
    la madrina si buttano nella hora…»). Chi è vicino al cerchio della hora viene tirato dentro, quindi al cuscino ci si
    avvicina dall'altra parte.

Alcune sere (una villetta per notte, una notte su quattro) c'è **una festa di matrimonio** nel cortile: tendone con le
lampadine, tavolate, la banda che suona, la gente che balla in cerchio. Tutta la famiglia e cinquanta invitati sono
fuori, svegli.

- **Come si entra:** dal cancello, **vestiti bene**. Con giacca e scarpe buone (i vestiti del negozio di Franciscu) gli
  invitati ti prendono per un parente lontano: puoi camminare fra i tavoli. Vestito male ti guardano storto, e al
  secondo sguardo chiamano il padre della sposa.
- **Cosa si ruba:** **i soldi del regalo**, le buste che gli invitati danno agli sposi e che i padrini tengono in una
  borsa o in un cuscino ricamato, sorvegliata a turno; la casa vuota alle spalle della festa (ma con la nonna che va
  avanti e indietro dalla cucina con i piatti); le casse di vino e il maiale arrosto, per chi ha fame.
- **Il rumore non conta** finché suona la musica: niente barra RUMORE in cortile e in casa. Ma conta **chi ti vede**:
  ogni invitato è un testimone, e chi ti vede fare qualcosa di strano (prendere la borsa, entrare in casa) grida.
- **I balli:** ogni tanto parte la danza in cerchio e tutti si prendono per mano: chi è in cortile viene tirato dentro
  e per mezzo minuto non può fare altro. È il momento in cui gli altri della banda hanno campo libero.
- **Cosa va storto:** la borsa delle buste ha sempre qualcuno vicino; gli uomini alla festa sono tanti e ubriachi, se
  scoppia il caos ti inseguono in dieci; la milizia la chiamano solo alla fine, perché alla festa c'è anche un
  miliziano invitato, che però beve e risponde tardi.

### Colpo 3: la roba del cortile, con la macchina

Fuori, nel cortile e nel capanno, c'è la roba pesante che si porta via solo con la macchina: **il motocoltivatore**, la
**moto col sidecar**, la bicicletta, le reti del pollaio, le damigiane piene.

- **Come:** il cancello del cortile ha un lucchetto (pinze, o lo Scassinatore); la macchina entra in retromarcia fino al
  capanno, a fari spenti. Il motocoltivatore e la moto si spingono in due (il Forte da solo) fino al baule aperto;
  la moto col sidecar, troppo grossa per il baule, si guida via (rumorosa: sveglia la strada).
- **Il nonno di guardia:** in metà delle villette, d'estate, il nonno dorme nel capanno per fare la guardia all'orto,
  qualche volta col fucile da caccia (gli abitanti armati di oggi).
- **Cosa va storto:** il motore della macchina nel cortile sveglia la casa; il cane alla catena; i fari accesi per
  sbaglio fanno uscire il padre in canottiera.

**Nel gioco in parte dal 18 dicembre** (ramo `villette-cortile`) [proposta, i numeri]: davanti al capanno di una
villetta su cinque (dal 22 dicembre [deciso da Phil: meno; il numero: proposta]; prima era in tutte) c'è **il
motocoltivatore** (320 lei, a mani piene, pesante: lo trascina bene solo il Forte) e in una casa su
due **una damigiana piena** (70). Si vedono e si prendono anche con la casa chiusa, fuori dal giro della catena del
cane; il motore della macchina si sente come altrove.

**Il cancello dal 18 dicembre** (ramo `villette-cancello`) [proposta, i numeri]: nel buco dello steccato davanti a ogni
villetta il cancello carraio di fred, chiuso con catena e lucchetto. Lo taglia tenendo E chi ha le pinze (2,5 s) o lo
Scassinatore senza pinze (4 s), con poco rumore; deciso dal server, resta aperto per tutti fino alla notte dopo, e la
macchina entra in cortile. La notte della festa il cancello è spalancato. A piedi si gira comunque dal retro (la
finestrella della cantina resta raggiungibile); la milizia il cancello lo scavalca.

**Il nonno di guardia è tolto** [deciso da Davide, 19 dicembre]: nel cortile non si poteva né colpire né
sollevare. Il nonno dorme sempre in casa (`GUARD_ODDS` = 0 in `shared/src/items.ts`); il codice resta, spento.
Com'era:

**Il nonno di guardia dal 18 dicembre** (ramo `villette-nonno`) [proposta, i numeri]: dove c'è il nonno, sei volte su
dieci dorme sulla branda del capanno e non in casa (`shedGuard` in `shared/src/items.ts`, uguale per tutti); uno su
sette ha la doppietta. Ha il sonno leggero: 3 s in piedi entro 5,5 m dal capanno (2,2 m accucciato), o la macchina
che si muove in cortile entro 12 m (una volta e mezza più svelta), e si sveglia. Esce sulla porta del capanno, grida
«Hoţii!», l'allarme sale e la casa si sveglia a catena. Col fucile mira chi l'ha svegliato per 1,8 s e spara due
colpi: chi è ancora in vista entro 18 m è morto, come per gli abitanti armati. Non si stende né si lega (per ora).

**I fari dal 18 dicembre** (ramo `villette-fari`) [proposta, i numeri]: in macchina chi guida accende e spegne i fari
con L (spenti, si spengono per tutti). Di notte, coi fari accesi puntati sulla facciata di una villetta entro 16 m per
un secondo e mezzo, il padre si sveglia: grida, l'allarme sale e la famiglia si alza a catena (`room.headlights`).
Per entrare in cortile si va a fari spenti. Il padre non esce ancora in cortile in canottiera: si sveglia in casa.

**La moto col sidecar dal 18 dicembre** (ramo `villette-sidecar`) [proposta, i numeri]: una notte su tre sta in una
delle villette (`sidecarVilla` in `shared/src/items.ts`, mai quella della festa), parcheggiata davanti al
portichetto col muso verso la casa e la coda al cancello. La guida chiunque (E): col cancello chiuso non si va da
nessuna parte, aperto si esce in retromarcia. Tre ruote: non si piega, sterza stretta da piano, fa al massimo 60 km/h
e accelerando tira un poco verso la moto. Il motore senza marmitta fa più rumore del motorino. Se all'alba è dentro la
base si vende: 900 lei (il ricettatore se ne stufa come per il resto). Nel sidecar ci va
uno o una cosa pesante (sotto, «Il sidecar si usa»).

### La cartina di progetto [proposta di Davide, 19 dicembre]

Come deve diventare Navi: il lago e il porto in basso, la città che sale piano, la **collina delle vigne** a sud con
**cinque villette** e la chiesa, il dosso con la torre dell'acqua a nord; nuovi il **municipio**, la **banca**, il
mercato coperto, la milizia, la posta, la mensa, il circolo, la scuola, la benzina, il cantiere delle barche. La
cartina e la spiegazione: `docs/mappa/navi/README.md`; i modelli nella todo di Filippo, `docs/filippo.md`.

### L'ufficio NAVI [deciso da Davide, 19 dicembre]

All'angolo fra la strada del ponte e la strada di mezzo (x 423,5–456,5, z −39 … −21) c'è l'**ufficio NAVI**, la sede di
una squadra di videogiocatori: tre piani, sempre aperto, sporco e in disordine, con l'insegna sul tetto (l'ancora e
NAVI a lettere accese). Al piano terra la reception con le coppe, la sala break e i server; al primo piano quaranta
postazioni coi computer del 1996 (monitor a tubo, torri beige; niente luci colorate, deciso da Davide), i manifesti, le lavagne della tattica; al secondo gli uffici (il
direttore con la cassaforte, la contabilità, l'amministrazione), la sala riunioni e l'archivio. La scala a due rampe è
in fondo a est. Logo e manifesti sono nostri, non quelli della squadra vera che si chiama così né di giochi veri. Dentro lavorano gli **impiegati con le cuffie** (Davide, 19
dicembre): trentanove, seduti alle postazioni, in reception, negli uffici e in sala riunioni; capelli neri, pelle olivastra,
baffi in tanti, vestiti da ufficio. Codice: `world/navi/ufficio.ts`; modelli: `catalog/navi/ufficio.ts`.

**L'ufficio vivo** [deciso da Davide, 19 dicembre; tempi e multe: proposta]: è l'unico posto dove di giorno si rischia
(il resto del giorno resta il sopralluogo senza rischio). Si entra da una porta a vetri: di giorno è aperta, dentro
lavorano gli impiegati e tre guardie armate fanno il giro, una per piano. Il receptionist sta dietro un bancone grande e
guarda la porta. Di giorno l'Armato può tirare fuori l'arma solo lì dentro. L'allarme degli impiegati scatta se uno
della banda spara o punta l'arma a un impiegato. Allora ogni impiegato fa sempre la stessa cosa:

- alza le mani;
- scappa giù per le scale e fuori;
- telefona alla milizia, dalla sua scrivania o dal telefono a muro più vicino.

Chi è puntato con l'arma alza le mani e smette di fare il numero. Le guardie sparano solo se la banda ammazza qualcuno
(o impallina una guardia): allora si fermano, prendono la mira (1,3 s) e sparano a chi della banda vedono. Si può uccidere chiunque, impiegati e guardie. Se una chiamata va a segno la
milizia arriva dopo 45 secondi: chi è dentro è preso, e fino a sera chi entra è preso. Di giorno nessuno va in cella: chi
è preso o colpito cade, si risveglia alla base e la banda paga, 150 L per la milizia e 90 L per l'ospedale. Regole:
`server/src/office.ts`; misure, posti e tempi: `shared/src/office.ts`; impiegati e guardie: `npc/office.ts`.

**L'ufficio di notte** [deciso da Davide, 19 dicembre; numeri: proposta]: è chiuso, ma la porta a vetri si scassina
come una porta imbottita. Dentro non ci sono impiegati, ma ci sono otto guardie che fanno il giro sui tre piani. Una
guardia che vede uno della banda (fino a 11 m davanti a sé, 6 m se è accovacciato) o sente sparare dentro sveglia le
altre: da lì sparano a vista. Chi è colpito è fuori per la notte, come con l'abitante armato, e lo sparo alza l'allarme
del quartiere. Si ruba:

- la RAM: da 7 a 10 banchi sulle scrivanie della sala grande, 60 L, in tasca;
- i server: tre davanti agli armadi del piano terra e uno al secondo piano, 380 L, 25 kg, a braccia.

### Cosa serve (modelli per fred: «Da fare» in `docs/persone-nuove.md`)

Casetta con soffitta, cantina, finestrella e botola; steccato e cancello col lucchetto; pollaio con le galline; capanno;
cane alla catena con la cuccia; stufa di mattoni col cassetto della cenere; televisore acceso col fruscio; damigiane e
scaffali di conserve; motocoltivatore; moto col sidecar; tendone della festa con lampadine, tavolate e la banda;
cuscino ricamato del regalo; persone nuove: padre, madre, figlio grande, sposi, padrini, invitati, musicisti.

### Per il codice (prima di farlo)

- **Più abitanti per casa:** oggi `rollApartment` ne mette uno. Va esteso a una lista di persone con un ruolo
  (nonno, nonna, padre, madre, figlio, bambino), ognuna col suo stato sul server come `rmode` oggi.
- **Svegliarsi a catena** si fa sul server (chi si sveglia sveglia gli altri della casa dopo qualche secondo).
- **Vestiti bene:** il controllo si fa coi vestiti che uno porta (`outfit`), deciso sul server.
- **La festa:** una per notte, decisa dal seme della notte, uguale per tutti.

## Navi, la città dei turni [proposta di Davide, 17 dicembre; il ponte e il porto: deciso da Phil]

> Rifatto il 17 dicembre: il primo design («la città sull'acqua», fatta di navi) l'ha bocciato Phil. Navi è solo il
> **nome**: una cittadina moldava inventata, sulla terraferma, di là dal fiume largo che chiude la mappa a est.

Navi è cresciuta attorno a **una fabbrica sola**: il grande **combinat del vino e del cognac** sul fiume, con le cisterne,
le ciminiere, il binario e il porto dove si caricavano le botti. Dopo il '91 la fabbrica non si è mai fermata: va
**giorno e notte, a tre turni**, e la città vive al ritmo della sua sirena. Mezza Navi lavora di notte.

### Il ponte [deciso da Phil, 17 dicembre; i numeri: proposta]

Navi si raggiunge solo da **un ponte levatoio**, sempre alzato. Lo abbassa il guardiano del ponte, che è un amico dello
**Zio Tolea**.

- **Si paga di giorno, per la notte:** al bancone dello Zio Tolea, **500 lei** dalla cassa della banda (dal grado «Pezzi da novanta»). Quella notte il ponte è giù dalle 22 alle 5:15 [deciso da Phil, 30 dicembre; prima 4:30].
- **All'alba il ponte si rialza** (con la sirena, dieci minuti prima). Chi è ancora di là ha tre modi per tornare:
  - **a nuoto**: si perde quello che si ha in mano e nelle borse; le tasche restano;
  - **con una barca rubata** al molo di Navi: rumorosa, va piano, si arriva al pontile degli orti, a sud del
    quartiere; la roba resta (un colpo tutto da fare: la barca la guida uno, gli altri tengono la roba);
  - **restare nascosti**: la notte finisce come per chi è arrestato, ma senza cauzione: torna in garage a mani vuote.
- **La macchina rimasta di là** la riporta lo Zio Tolea il giorno dopo, per 200 lei. Senza, il giorno si gira a piedi.

**Nel gioco** (21 dicembre, ramo `navi-ponte-tolea`; `shared/src/bridge.ts`, `client/src/game/bridge.ts`):

- **Di giorno il ponte è giù** [proposta]: «sempre alzato» era stato deciso prima dell'ufficio NAVI, dove si va di giorno;
  alzato anche di giorno, l'ufficio non si raggiungerebbe più. Di notte è alzato, tranne quando si è pagato.
- **Si paga al bancone**, 500 lei dal grado «Pezzi da novanta», ogni volta. La notte del gioco comincia all'una: il ponte
  è giù da subito alle 5:15, e la sirena suona alle 4:55 (35 secondi veri, il tempo di attraversare).
- **Si alza solo la campata di Navi** [deciso da Phil, 30 dicembre]: quella del quartiere resta giù e sul ponte si cammina
  fino al varco, dove di notte ci sono le transenne della milizia.
- **Le case di Navi valgono il 20% in più** [deciso da Phil, 30 dicembre], per ripagare i 500 lei del ponte: vale per la
  roba, per i nascondigli e per quello che si vede sull'etichetta (`NAVI_WORTH`, `shared/src/items.ts`). Le navi no.
- **Col ponte su** dal quartiere non si passa neanche in acqua: la corrente ributta indietro. Da Navi si torna a nuoto, e
  quello che si ha in mano e nelle borse va a fondo; le tasche restano. La macchina nel lago si spegne.
- **La macchina rimasta di là** costa 200 lei (o quello che c'è in cassa) e il giorno dopo è già in garage: a piedi non si
  resta mai [proposta].

### L'idea forte: i turni

Nel nostro quartiere di notte dormono tutti. **A Navi no: di notte metà delle case sono vuote, e le strade si
riempiono e si svuotano col turno.**

- **La sirena del cambio turno** suona tre volte a notte: alle **22**, alle **2** e alle **6** (ma all'alba si è già via,
  col ponte che si rialza). Dieci minuti prima e venti dopo ogni sirena **le strade sono piene di operai** che vanno o
  tornano a piedi, in bicicletta, sul pullmino della fabbrica: tanti occhi, tutti svegli. Fra una sirena e l'altra le
  strade sono vuote come da noi.
- **Ogni casa ha il suo turno** (deterministico, dalla casa e dalla notte, come `rollApartment`): chi fa la notte
  esce alle 22 e torna alle 6, chi fa il pomeriggio torna alle 22, chi fa il mattino si sveglia alle 5. Dalla strada
  si capisce **guardando**: la finestra accesa, la bicicletta sotto casa che c'è o non c'è, la tuta stesa ad asciugare.
- **La casa vuota non è al sicuro per sempre:** chi è al lavoro **torna**. Un colpo in una casa del turno di notte va
  finito prima delle 6; quello in una casa del pomeriggio va fatto **dopo le 22 e prima che chi è rientrato si
  addormenti**, o mentre dorme. Il gioco diventa **leggere gli orari**: quali case sono vuote adesso, e per quanto.
- **La soffiata di Navi** non è «dove c'è roba» ma **«chi fa la notte questa settimana»**: lo Zio Tolea la vende
  insieme al ponte (100 lei in più): segna sulla mappa di carta tre case vuote fino alle 6.
- **Le mogli sveglie:** chi ha il marito al turno di notte spesso è sveglia anche lei (la luce in cucina, la radio): la
  casa è mezza vuota, non vuota.

### Com'è fatta

Una cittadina di **case basse a due piani** e qualche **blocco di quattro piani per gli operai**, attorno alla piazza
col municipio e il monumento all'operaio, il **mercato coperto**, la **mensa** e il **circolo** della fabbrica (che di
notte resta aperto per chi smonta). A est la **fabbrica**, recintata, con la portineria; a nord il **porto** sul fiume.
Le strade sono larghe e dritte, con i lampioni che si spengono a mezzanotte, tranne la **strada della fabbrica**,
illuminata tutta la notte, che il turno percorre a piedi.

### Chi ci abita

Operai della fabbrica e le loro famiglie, gli autisti dei camion delle botti, i guardiani notturni della fabbrica (con
il cane), il **capo turno** che gira in motorino a controllare chi è in ritardo, le vecchie al mercato coperto
all'alba. La milizia di Navi è **una sola volante** con due agenti, ma la fabbrica ha i suoi **guardiani** e un
telefono diretto con loro: dentro il recinto rispondono in un minuto.

### Cosa si ruba

- **Nelle case:** quello che si ruba da noi, più la roba che gli operai portano via dalla fabbrica: **bottiglie di
  cognac** senza etichetta, **damigiane di vino** in cantina, **taniche di alcol** sotto il letto, attrezzi della
  fabbrica.
- **La paga:** la notte della **paga** (una a settimana, la decide il seme) le buste sono in casa, nel cassetto: le case
  valgono il doppio, ma il circolo è pieno fino a tardi e più gente è sveglia.
- **La fabbrica**, il colpo grosso: entrare nel recinto, evitare i guardiani e il cambio turno, e portare via le **botti
  di cognac invecchiato** (solo con la macchina, dal cancello del binario) o le **casse di bottiglie pronte** dal
  magazzino. Dentro, mentre il turno lavora, il rumore delle macchine copre i passi.
- **Il porto** [deciso da Phil]: le navi ormeggiate al molo, sotto.

### Il porto e le navi [deciso da Phil, 17 dicembre; come si giocano: proposta]

**Nel gioco dal 30 dicembre** [ordine di Phil; regole e numeri: proposta], per intero in `docs/porto.md`. Di notte si
derubano le cinque navi (rifatte da zero lo stesso giorno: ora anche battello e pontone) e l'ufficio del capitano. Sulle navi le guardie sono sveglie e fanno un giro
fisso, uguale per tutti: vedono davanti a sé, sentono i passi sulla lamiera, e se ti vedono suona la sirena del porto. Si sale
dalla passerella o dall'acqua, per le scalette e le reti (E). Al pontile a sud del ponte c'è una barca a motore da rubare:
quattro posti, quattro cose pesanti, e si torna di là anche col ponte alzato. Quello che segue è l'idea di partenza.

Al molo della fabbrica sono ormeggiate due o tre navi (dai modelli di fred, `catalog/citta/navi.ts`: `chiatta`,
`rimorchiatore`, `battello`, `nave-crociera`, `pontone`), un colpo a parte della città.

- **Si sale** dalla `scaletta-bordo`, dalla `passerella` (giù solo quando la nave carica) o dalla `rete-bordo` sul
  fianco; chi cade in acqua (`acqua-fiume`) nuota piano, lascia andare la roba che ha in mano e risale dalle scalette.
- **A bordo:** le cabine (basse e strette, il Forte cammina chinato), la stiva, il ponte di comando. Sui ponti di
  lamiera i passi fanno più rumore. Di guardia c'è sempre **un marinaio** (`vecchio-marinaio`), sveglio, che fuma a
  poppa; quando vede qualcuno suona la `sirena` di bordo, e arriva la `lancia-guardia` della guardia del porto
  (`guardia-porto`).
- **Cosa si ruba:** in stiva le casse del contrabbando sotto il `telone-contrabbando` (`cassa-sigarette`,
  `cassa-vodka`), in cambusa `caviale` e `storione`, sul ponte `campana-bordo`, `bussola`, `timone`, `oblo`; il
  `motore-fuoribordo` della lancia, solo con la macchina.
- **La torre del capitano** (`torre-capitano`, `capitano-porto`) col faro e la cassaforte del porto: il colpo più
  difficile di Navi.
- **Il cambio turno vale anche qui:** alle 2 la nave cambia guardia, e per cinque minuti a bordo sono in due.

### Pianta di massima

```
                 N
     ~~~~~~~~~~~~ fiume ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       [nave] [nave]   [nave]      torre del capitano
     ===== molo ===== magazzini del molo =====
        |  case basse     |  blocchi operai  | FABBRICA
  ponte |  (turni)        |  (turni)         | cisterne,
  ======|    PIAZZA, municipio, mercato,     | magazzino,
 verso  |    mensa, circolo                  | portineria,
Chișinău|  case basse     | strada della fabbrica (illuminata)
  (ovest)  orti e villette | ---- binario ---- cancello del binario
```

Circa 400 per 300 metri: una quarantina di case basse (una quindicina aperte per notte), sei blocchi operai, la piazza,
la fabbrica a est (un terzo della pianta), il molo lungo il fiume a nord, il ponte all'angolo ovest.

### Nel gioco: il lago e il primo pezzo di Navi [deciso da Davide, 18 dicembre]

- **Un lago, non un fiume:** fra il quartiere e Navi c'è un **lago** lungo da nord a sud, largo 110 m (da x = 190 a
  300). L'acqua è a −1,2 e il fondo a −2,6: chi ci cade cammina con l'acqua al petto e risale dalle due sponde, che
  scendono piano. Niente nuoto né barche da guidare, per ora.
- **Il ponte:** il viale continua dritto sul lago (z = −58), largo quanto lui (17 m): a tutte e due le teste il
  **ponte levatoio di fred** allargato, in mezzo tre campate fisse di cemento con la ringhiera; dal lato di Navi la
  garitta col guardiano. Ci passano a piedi e in macchina. Di
  notte è alzato, se non si è pagato lo Zio Tolea («Il ponte», sopra).
- **Municipio, mercato e chiesa di Navi si aprono** [chiesto da Phil, 23 dicembre; valori e tempi proposti] (`shared/src/places.ts`):
  di giorno la porta è aperta e dentro c'è gente; di notte si scassina, e ognuno ha il suo furto. Al **municipio** (piano
  terra: atrio, anagrafe, ufficio del sindaco, sala del consiglio) la serratura è blindata e la **cassaforte del sindaco**
  vuole lo Scassinatore o lo stetoscopio. In **chiesa** il calice e i candelieri d'argento stanno dietro l'iconostasi, si passa
  dalla porticina a destra. Al **mercato** la cassetta dei soldi è nella baracca, e qualcosa resta sui banchi, sopra i teloni.
  Un **custode** per posto sonnecchia e si sveglia a turni come la portinaia: se ti vede, il custode telefona, il prete suona
  la campana, il guardiano fischia, e la milizia parte. A terra non chiama più. La milizia non entra in municipio e chiesa.
- **Navi oggi** (`client/src/world/navi/`): la terraferma da x = 300 a 470; il cartello «NAVI» all'arrivo; a nord
  del ponte il **porto** (la banchina di pietra con le bitte, la lancia della guardia, la chiatta, il rimorchiatore, il
  battello, la nave da crociera e il pontone ormeggiati, sei magazzini del molo, la torre del capitano, l'argano, la
  sirena, il pescatore e la guardia); a sud i **pontili** con le barche; la **piazza** (lastre, tigli, panchine,
  edicola, telefono, fermata); **sei blocchi operai** a quattro piani e **otto case basse** gialle e celesti, chiusi
  (con le finestre accese di notte); le strade coi lampioni. La fabbrica a est ha il posto ma aspetta i modelli di fred.
- **I confini** (`world/navi/confini.ts`): Navi non finisce più in collina. A est il **muro della fabbrica** col
  cancello chiuso in fondo alla strada del ponte e i capannoni dietro; a nord il **deposito dei container** e la
  recinzione di rete col filo spinato, che gira dietro il dosso; a sud **due blocchi lunghi** e la recinzione dietro la
  collina; dove finisce una strada, un **posto di blocco della milizia** (sbarre o jersey, transenne, garitta, fuoristrada, un milite, il cartello STOP).
  Sul lago, a nord e a sud, una **fila di chiatte vecchie** di traverso; sulla riva del quartiere fuori dalla sua
  pianta, il **canneto**. Dietro ogni linea un muro invisibile continuo.
- **La città della cartina** [21 dicembre, ramo `navi-cartina`; la cartina di Davide è in `docs/mappa/navi/`]: a sud la
  **collina delle vigne** (+18) con la salita a tornanti, la strada di mezza costa, i filari e la **chiesa** in cima; a
  nord il **dosso** (+12) con la **torre dell'acqua**; in città **municipio, banca, mercato coperto, milizia, posta,
  mensa, circolo, scuola**, la **benzina** alla testa del ponte e il **cantiere delle barche**. Municipio, mercato, chiesa e banca si aprono, gli altri edifici sono chiusi;
  sotto la tettoia del mercato si cammina. Codice: `world/navi/collina.ts` (terreno e strade) e `citta.ts` (cosa ci sta).
- **Le cinque villette della collina** [21 dicembre, ramo `navi-villette`]: V1–V5, col cancello, lo steccato, la cantina
  e la famiglia come quelle del quartiere; la V5, accanto alla chiesa, è la casa con la soffitta. Ogni notte se ne
  aprono **due su cinque** [deciso da Phil, 21 dicembre], oltre alle due del quartiere. Il portinaio ne parla solo se il ponte è pagato
  [proposta]. La festa e la moto col sidecar restano nel quartiere.
- **L'arredo** [22 dicembre, Phil: «migliorala come ti pare», ramo `navi-piu-bella`; codice in `world/navi/arredo.ts`]:
  in **piazza** il monumento all'operaio col grappolo alzato, la fontana, il chiosco del vino dentro una botte coi
  tavolini, rose, siepi, tigli e lampioni a tre globi; all'ingresso la **stele**; a sud del ponte il **lungolago** con la
  balaustra, le panchine e le canne; sulla **banchina** due gru sui binari, la merce e le reti stese; fra i **blocchi** i
  giochi (il razzo, la giostra), il campetto, i panni e i vialetti fino ai portoni; attorno alle **case basse** i
  giardini con la staccionata; davanti a mensa, scuola e milizia le biciclette, e il pullmino del combinat. Le strade
  hanno mezzeria, strisce e alberi. È tutto fermo: le gru non si muovono e al chiosco non si compra [proposta].
- **La milizia di Navi:** chi chiama da qui fa arrivare la volante dai posti di blocco a est, su per la collina. Il lago
  la ferma: chi passa il ponte la lascia sulla riva [proposta].
- **La mappa:** passata la riva del lago, con M si tira fuori il **foglio di Navi**, con le lettere degli edifici.
- **La gente e il turno** [23 dicembre, ramo `navi-viva`]: passanti, macchine e il pullmino di giorno; alla sirena delle 14 e
  delle 2 quattordici operai (sette di notte; erano trenta, e davanti alla banca c'era un corteo) entrano in fabbrica e altri tornano a casa (`shared/src/shifts.ts`, `client/src/npc/navi.ts`). Solo da
  vedere: non chiamano la milizia [proposta].
- **La gente più viva** [24 dicembre, ordine di Phil, ramo `navi-naturale`]: coppie che chiacchierano, il chiosco coi bicchieri,
  tre pescatori sulla banchina, una donna che spazza la piazza, commissioni dai portoni [proposta]. Le corsie sono in
  `client/src/npc/navi.ts`.
- **Le case che si svuotano col turno** [30 dicembre, ordine di Phil, ramo `navi-turni`; regole [proposta] in
  `docs/turni-navi.md`]: nelle quattordici case dei portuali chi fa la notte esce fra l'1:20 e l'1:35, chi fa la sera rientra
  fra le 2:25 e le 2:50, in bicicletta e poi su per le scale. Si capisce da finestra, bicicletta, tuta stesa e scarpe; lo Zio
  Tolea per 100 lei segna tre case sulla carta. Una notte su quattro è quella della paga.

### Cosa serve (modelli per fred: «Da fare» in `docs/persone-nuove.md`)

Municipio, mercato coperto, mensa e circolo li fa Filippo (`docs/filippo.md`); case basse e blocco operai ci sono già.

Case basse a due piani di Navi (diverse dalle villette: intonaco giallo e celeste, tetto di lamiera); blocco operai a
quattro piani; piazza col municipio e il monumento all'operaio; mercato coperto; mensa e circolo; la fabbrica: recinto,
portineria, cisterne, ciminiere, capannone, binario col vagone cisterna, cancello del binario; botti di cognac, casse di
bottiglie, bottiglie senza etichetta, taniche di alcol; la sirena della fabbrica; il pullmino della fabbrica; biciclette
degli operai; tute stese; persone nuove: operai in tuta, la moglie sveglia in vestaglia, il capo turno col motorino,
i guardiani della fabbrica col cane. Il porto e le navi ci sono già.

### Per il codice (prima di farlo)

- **I turni:** ogni casa ha un turno (`rollApartment` o uguale, deterministico), e chi c'è in casa dipende dall'ora
  della notte, che il server già conosce. Gli abitanti escono e rientrano alla porta all'ora del turno.
- **La folla del cambio turno:** i passanti di oggi (`npc/`) vanno con l'orologio del server, uguali per tutti: qui
  diventano molti di più per mezz'ora attorno a ogni sirena, sulla strada della fabbrica e attorno al porto.
- **Il ponte** e il pagamento allo Zio Tolea: deciso dal server.
- **Una mappa sola, più grande:** Navi è un pezzo nuovo di `pianta.json` oltre il fiume a est, legato al quartiere
  dal ponte; il tier e la «Mappa: Chișinău a tier» non cambiano.

## Il colpo in banca a Navi [deciso]

Dal grado «Pezzi da novanta» la seconda lavagna del garage apre il colpo: setup nelle notti normali, ognuno con più
strade e con voci da verificare invece di istruzioni (Phil, 24 dicembre), poi una missione a
tempo fermo, con ruoli suoi, armi 9mm e vita. Regole e numeri in `docs/colpo-banca.md`.

## Meccaniche

### Piano del 12 dicembre 2026 [deciso da Phil: questi punti, in quest'ordine; i dettagli: proposta]

1. **Ragdoll del giocatore e inciampi.** Si cade (ragdoll vero) correndo contro mobili e spigoli, pestando
   roba per terra, scendendo le scale di corsa carichi. Più si va veloci, più si porta, più è buio, più si
   cade; il Forte meno. Cadere fa rumore e la roba in mano scappa. Ci si rialza dopo un paio di secondi.
2. **Accovacciato, rumore, abitanti.** CTRL per andare piano e zitti. Non tutti gli appartamenti sono
   vuoti: chi ci vive dorme, si gira, si alza a controllare, urla e fa chiamare la milizia (il nonno con la
   scopa ti butta giù). Lo svegliano passi di corsa, botte, cadute, la torcia in faccia.
3. **Trappole:** bottiglie dietro la porta, barattoli sul filo, parquet che scricchiola, trappola per topi nel
   cassetto, cane. Lo Scassinatore le vede meglio.
   **Cinque trappole nuove** [decise da Phil, 27 dicembre: «aggiungi più trappole»; quali e i numeri: proposta]:
   - **secchio d'acqua** in bilico sopra una porta interna: chi passa dritto se lo prende in testa, per 5 secondi non vede
     quasi niente e va piano (E per toglierselo); chi si china ci passa sotto. +24 di rumore;
   - **colla per topi**: zitta (+5), ma per qualche secondo si va a passo di lumaca. Non si disarma, si salta;
   - **biglie**: in piedi si scivola e si cade (+18), accovacciati si passa in mezzo;
   - **zerbino col campanello**: suona per 24 secondi, un po' di rumore alla volta, finché qualcuno non gli stacca il filo;
   - **pappagallo di guardia**: apre un occhio se gli si punta la torcia, si corre o si passa vicino in piedi; dopo 1,6
     secondi grida «al ladro» (+26). Si passa chinati e al buio, o si copre la gabbia.
     In una casa non ce ne sono più di 8 (prima si arrivava a 12); in media all'inizio 5,6 invece di 4,6. Le trappole per
     terra non finiscono più sotto i tappeti, dove non si vedevano.
     **Il cane di casa** [deciso da Davide, 19 dicembre] ti scopre solo se sei nel suo appartamento (entro 3 m, 1,5
     accucciato, 4,5 di corsa) o se ti vede: entro 7 m, davanti al muso (63° per parte), senza muri in mezzo. Prima ti
     sentiva a quelle distanze anche dal pianerottolo, attraverso il muro. Il cane alla catena delle villette è come
     prima.
     **Prima ringhia** [deciso da Phil, 22 dicembre; i 3 secondi: proposta]: quando ti scopre, di casa o alla catena,
     sta fermo e ringhia per 3 secondi. Chi si allontana in tempo lo calma e non sveglia nessuno; se no abbaia, corre
     e, dopo 2,5 secondi addosso, morde.
     Da fuori casa (scale, pianerottolo, balcone) ti vede solo con la porta di casa aperta (19 dicembre, ramo
     `cani-porta`): prima ti vedeva attraverso la porta chiusa quando ci stavi addosso, e dal balcone attraverso i vetri.
     **Sotto la mappa** [deciso da Phil, 22 dicembre]: chi finisce sotto il terreno viene rimesso nel primo posto libero
     in verticale sopra di lui; se non c'è, dov'era l'ultima volta che stava in piedi (`game/rescue.ts`).
     **Stanze a tema** [deciso da Phil, 27 dicembre: «stanze per gli edifici più variate»; quali: proposta]: sei piante nuove
     (26 in tutto), ognuna con una stanza fatta per la mania di chi ci abita: distilleria, orto in cucina, camera oscura con
     la lampadina rossa, palestra, radioamatore coi piccioni, sala prove. Metà delle altre case può averne un angolo, se il
     mobile ci sta. La roba da rubare segue il tipo di stanza, come prima.
4. **Palazzine ed economia:** troppi appartamenti ricchi tutti attaccati, si svuota un palazzo e si fanno troppi
   soldi. Pochi bersagli buoni per palazzina, il resto abitato o povero; un palazzo rapinato resta in
   allarme; il ricettatore si stufa della stessa roba.
5. **Personaggio e armadio:** pupazzo rifatto (testa a uovo con mascella larga, barba e dente d'oro, corpo a pera con la canottiera a righe sotto la giacca aperta, scarpe enormi, mani a quattro dita) [proposta: da approvare da Phil]; nel garage un armadio (modello nuovo) per vestirsi: berretto,
   giacca, pantaloni, scarpe, un accessorio. Lo vedono tutti, resta fra le notti.
   **Una faccia per ruolo** [deciso da Phil, 26 dicembre: «una per ruolo», nello stile del gioco, senza dettagli fini]:
   Autista naso rosso, sopracciglio unico e dente d'oro; Scassinatore viso stretto, naso lungo e baffetti; Armato mascella
   quadra e cicatrice; Forte faccione con la mascella larga e due denti radi; Fred giovane, orecchie a sventola e incisivi.
   Sbattono le palpebre. Spalle, mani e vestiti rifatti per calzare a tutti e cinque.
   **In prima persona** [deciso da Phil, 26 dicembre]: un paio di mani solo. A riposo stanno giù col corpo; salgono
   quando servono (arma, roba pesante, E tenuto premuto) o per un gesto breve: prendere, spingere, premere, mangiare,
   lanciare, posare (`characters/gestures.ts`).
   **Alla guida** [deciso da Phil, 26 dicembre]: le mani girano col volante e lo lasciano per cambio, freno a mano, radio,
   manovella, fari, clacson, assetto e sigaretta; su scooter e moto stanno sul manubrio con gas, freno e, sulla moto,
   frizione. Lo vedono anche gli altri (`characters/driverHands.ts`):
   la mano la muove solo chi ha premuto il tasto [deciso da Phil, 26 dicembre], in macchina e a piedi (messaggio `gesture`). Su due ruote e nel furgone, salendo, si guarda un po'
   in giù: in fondo allo schermo restano le mani [proposta].
6. **Pistola per l'Armato** [deciso da Phil]: vedi Armato.

#### Come è venuto (12 dicembre) [proposta: numeri da tarare]

- **Inciampi:** sbattere correndo (oltre 3,5 m/s), roba per terra sotto i piedi di corsa, scale giù di corsa.
  Probabilità × carico × buio (×1,4 senza torcia) × ruolo (Forte 0,55, Fred 1,3). Si cade 3 s e scappa 1–2 roba
  dall'inventario.
- **Abitanti:** nonna, nonno, ubriaco (dorme sul divano). Sveglia = rumore × sensibilità (nonna 1, nonno 0,8,
  ubriaco 0,3), ×1,6 in un palazzo in allarme; cala da sola. Livello 1 si gira, 2 si alza: la nonna va alla porta
  a urlare (+45 allarme), il nonno ti insegue con la scopa e ti butta giù, l'ubriaco barcolla con la bottiglia.
  Accovacciato i passi fanno il 15% del rumore. La torcia in faccia sveglia.
- **Abitanti armati** [proposta] (Davide, 15 dicembre): di rado chi è in casa (nonna, nonno o ubriaco) ha una vecchia
  pistola o un fucile da caccia (`rollApartment`: `armed`). Quanto spesso: 1 casa abitata su 70, ×1,5 nelle ricche,
  +10% per grado della banda (in pratica 1 su 65 al grado 0, 1 su 38 al grado 7; fra le ricche al grado 7, 1 su 27).
  Se ti vede non chiama e non insegue: ti punta, prende la mira per 1,6 s con una frase sua, poi spara (fino a 3
  colpi, poi va a cercare). Il colpo uccide (morto con funerale, «SPARATO»); non prende chi è dietro un muro o un
  mobile, nell'armadio o troppo lontano (14 m). Lo sparo alza l'allarme di 30. Steso, preso in braccio o morto, l'arma gli cade e si
  ruba (pistola 90 lei, fucile 140).
  - **Si vedono meglio** [deciso: Phil, 24 dicembre; come: proposta]: l'arma sta davanti al petto e non lungo la gamba, ogni
    tanto luccica; quando mira va alla spalla e il luccichio diventa rosso. Il segnale in alto dice «ARMATO» e si riempie
    fino allo sparo.
  - **Cambiato da Phil, 16 dicembre** [deciso]:
    - chi è armato non alza le mani se gli punti la pistola: ti punta anche lui. Se l'arma gli è già caduta, si
      arrende come tutti;
    - se si ammazza tanta gente, è più probabile trovarli armati. Ogni casa coi sigilli della milizia (ci è morto
      qualcuno nelle ultime 3 notti) alza le probabilità del 60%, fino a 7 case (×5,2). Numeri [proposta]: in media
      1 casa abitata su 53 senza morti, 1 su 19 con 3, 1 su 11 con 7. La paura viaggia nel seme della notte, come il
      grado;
    - le soffiate dicono sempre se chi è in casa è armato e se c'è il cane.
- **Trappole:** vedi sotto, «Stealth in casa».
- **Economia:** 1 appartamento su 5 è ricco (3–7 pezzi), gli altri 0–2 pezzi da poco. Un palazzo con una porta
  aperta resta in allarme per 2 notti (si vede sulla mappa). Il ricettatore paga `valore / (1 + 0,2 × visti)`:
  la stessa roba vale meno se ne porti tanta; la memoria cala a metà ogni notte.
- **Armadio:** nel garage, contro la parete ovest fra il banco e la lavagna. Di giorno, E: la videocamera gira attorno al proprio pupazzo,
  frecce per berretto/coppola/colbacco/niente, 6 giacche (la prima è del colore del ruolo), 4 pantaloni, 3 scarpe,
  accessorio (baffoni, occhiali da sole, catena d'oro, sigaretta). Salvato nei dati della banda per giocatore.
  Cappelli nuovi (16 dicembre, chiesti da Phil): basco e cappello da pescatore. [proposta] prezzi 70 e 50 lei.
  Bandana stampata a pois (era «Bandana») e bandana con la bandiera moldava. [proposta] prezzo 60 lei. Il cappello si
  manda dentro `n` come cifra delle unità (`hat % 10`): la bandiera moldava è l'indice 9, l'ultimo posto libero.
- **Pistola:** Q la tira fuori, clic spara. 4 colpi a notte (li conta il server). Quanto pesa uno
  sparo, chi si rialza e cosa si vede: «Più difficile, più bello». Se l'agente è sulla traiettoria va a terra
  (ragdoll, come investito: nessuno muore).

#### Mine, tagliole, armi, cassetta, dislivelli (12 dicembre, sera) [deciso da Phil che ci siano; numeri: proposta]

- **Mina:** nel 7% delle case all'inizio (circa 2 a notte sui 30 appartamenti), fino al 16%. Non è mai la trappola garantita.
  Si annuncia: LED rosso e bip. Chi la pesta muore; chi è entro 3,8 m vola a gambe all'aria. +60 di rumore.
- **Tagliola:** 16–30% delle case. Blocca la gamba: si tiene E 4,5 s (1,8 col Forte o con le pinze), poi 18 s zoppicando.
- **Disarmare:** tenendo E; mina 5 s, le altre 2,5 s, il cane col salame 0,8 s. Scassinatore ×0,7.
- **Canne mozze:** 6 cartucce contro 4, due in canna e 1,7 s per ricaricare, rosa larga che prende più bersagli insieme, portata 16 m.
  Chi è colpito vola per una decina di metri. +42 allarme (la pistola +26).
- **Milizia** [deciso da Phil che si possa abbattere; numeri: proposta]: un colpo di pistola stende l'agente per 9 s, il secondo
  (o uno solo di doppietta) lo mette fuori fino all'alba. Vale anche per chi è al volante: cade fuori dalla macchina.
- **Per strada** [deciso]: si può sparare a tutti, passanti e cani randagi. **I bambini** [deciso da Phil, 15 dicembre]:
  colpiti o investiti non si fanno male e non cadono, spariscono in una nebbiolina rossa (su tutti gli schermi) e
  tornano il giorno o la notte dopo. Niente corpo, niente sangue.
- **Chi viene colpito** va in ragdoll. Chi muore e chi no: vedi «Morti, sollevati e lanciati».
- **Inciampi:** ogni borsa tira per sé: `5% + 70% × riempimento²`, per la forza della botta. Tasche quasi vuote non perdono
  quasi mai niente; una borsa piena spesso, e a volte due pezzi.
- **Cassetta:** in macchina, dai posti davanti, Y apre un foglietto: un file audio dal computer (fino a 20 MB, [deciso];
  suona anche dentro Discord, esce dalla macchina e si sente ovattato coi finestrini chiusi) o un link di YouTube. La sentono tutti dallo stesso
  punto, anche chi arriva dopo; T passa alle stazioni. Il video resta visibile in un angolo (lo chiede YouTube). Dentro Discord
  YouTube è bloccato (verificato) e la canzone arriva con l'antenna, che si accende con U.
- **La macchina** torna nel garage alla fine di ogni notte [deciso]. R la raddrizza solo se è ribaltata o ferma, ogni 2,5 s.
- **Dislivelli:** nei cortili gobbe e conche (da −1,3 a +2,4 m), scarpata ai bordi della mappa, più alta da
  una parte e più bassa dall'altra, e a sud il fosso con due passerelle. Piatti strade, marciapiedi, stradine, cortili, facciate
  e piazzale della base.
- **Tutto uguale per tutti:** passanti e traffico vanno con l'orologio del server; colpi, cadute, trappole disarmate e posti aperti
  passano dal server e chi entra a notte iniziata li trova. Fanno da sé solo gatti, piccioni e qualche grido.

#### Morti, sollevati e lanciati [deciso da Phil il 13 dicembre; numeri: proposta]

- **La pistola uccide** [deciso] abitanti, passanti, cani di casa e randagi: restano a terra fino all'alba. Compagni e agenti no: il
  compagno cade e si rialza, l'agente va giù al primo colpo ed è fuori al secondo [proposta].
- **Casa sigillata** [deciso: 3 sere]: se un abitante muore, in qualunque modo, dalla notte dopo e per 3 notti la sua porta ha i sigilli
  della milizia. Non si entra, dentro non c'è nessuno, e quella casa non esce nelle soffiate; l'elenco sta sotto le soffiate.
  Un'uccisione non chiama la milizia da sola: la chiama il rumore.
- **Sangue di plastilina** [deciso] quando un proiettile prende qualcuno: gocce, schizzi su muri e pavimento, e una pozza sotto i morti.
- **Cani ragdoll** [deciso]: col colpo volano molto più lontano delle persone (×1,8).
- **Corpi che urtano sé stessi** [chiesto da Phil, 17 dicembre; numeri: proposta di Davide]: braccia, gambe e testa
  non passano più attraverso il busto né fra loro (e i corpi si urtano anche l'uno con l'altro); i pezzi uniti dallo
  stesso giunto no, se no tremano. Giunti con limiti: il collo gira al massimo di 1,2 rad e si piega di 0,8, le
  spalle di 2,6 in avanti e indietro e 1,6 di lato, le anche di 1,3 e 0,6, niente rotazioni su sé stessi oltre
  mezzo radiante; il cane meno ancora. Gomiti e ginocchia non ci sono: braccia e gambe sono un pezzo solo.
- **Il Forte solleva e lancia** [deciso]: R tira su un abitante, un cane, un passante, o chi è già a terra (agenti e compagni compresi);
  clic lo lancia a 16 m/s dove guarda, R, E o G lo posa. Serve avere le mani libere; intanto si va a ×0,85 e non si corre. Anche la roba
  pesante la lancia quasi il doppio più forte di prima.
- **Il cane lanciato lontano muore** [deciso da Davide, 18 dicembre]: un cane (di casa o randagio) lanciato dal Forte che
  si ferma a più di 15 m in piano da dove è partito muore, anche senza cadere da un balcone; più vicino resta stordito
  come prima. Lo decide il server (`DOG_LETHAL_THROW` in `shared`), da dove è partito il lancio a dove si ferma.
- **I bambini in braccio** [deciso da Phil il 16 dicembre, riferito da Davide]: R prende in braccio un bambino per strada, a
  chiunque, anche di giorno; solo il Forte lo lancia col clic, gli altri lo posano con R. Colpito, sparisce nella nebbiolina
  (regola qui sopra); un bambino non muore mai, nemmeno dal balcone [proposta].
- **I bambini delle culle** [chiesto da Davide il 16 dicembre; da far vedere a Phil]: di notte il bambino di ogni culla (uno per
  culla, e non tutti uguali: vestitino e capelli cambiano da una casa all'altra e da una notte all'altra; raro, più o meno
  una notte su 8, in una culla c'è un bambino nero coi capelli neri cortissimi, chiesto da Davide) si prende come quelli per strada, e si lanciano anche dal balcone. Tutti i bambini lanciati **urlano** e volano a
  **36,2 m/s** (gli adulti 16). Non si rialzano: restano dove sono finiti e tornano **dopo una notte** (quelli delle culle la
  notte dopo, quelli per strada il giorno dopo). Un bambino a terra colpito da uno sparo sparisce nella nebbiolina anche
  lui [chiesto da Davide]: niente corpo, e torna come gli altri. Lo stesso se, già fuori (lanciato, in volo o a terra), finisce sotto la macchina, o se lanciato sbatte contro qualsiasi cosa (muro, terra, macchina…) dopo più di 5 m da dove l’hanno lanciato [chiesto da Davide, 16 dicembre]. L’Homerun conta lo stesso, dal punto in cui sbatte.
- **I bambini delle culle piangono** [chiesto da Davide il 15 dicembre; da far vedere a Phil]: col troppo rumore vicino (correre in
  casa, porte sfondate, spari, entro 1 m, a bruciapelo, deciso da Davide il 15 dicembre, e sullo stesso piano) il bambino si mette a piangere per 12 secondi, nella culla o fuori.
  Piangendo fa rumore anche lui: l'allarme sale e chi dorme in quella casa si sveglia.
- **Più sangue** [chiesto da Davide il 15 dicembre]: uno sparo fa uno spruzzo di gocce che volano allungate e, dove cadono,
  lasciano macchioline; schizzi con le code su muri e pavimento fino a 4,5 m. Chi viene investito lascia una scia di schizzi
  per terra lungo dove vola. Mai sui bambini (regola qui sopra).
- **Achievement della banda** [deciso da Phil il 15 dicembre; fatti da Davide il 15 dicembre]: uno li prende, li prende tutta la
  banda. Li conta e li decide il server, restano fra le notti, ma **col game over si perdono tutti**, coi conteggi per prenderli (cani, investiti, venduti) [deciso da Phil il 15 dicembre; prima restavano, deciso da Davide]. Quando ne
  arriva uno, a tutti un cartellino in basso a destra con icona, nome, cosa si è fatto per prenderlo (Phil, 16 dicembre) e chi l'ha preso, e una fanfara. Nel garage, sulla parete est
  fra i cavi e il bancone dello Zio Tolea, la bacheca dei trofei: una medaglia per ognuno preso; di giorno, E: la lista. L'elenco
  sta in `shared/src/trophies.ts` e in `docs/mappa/davide.md` (lavoro 9). Nomi dati da Claude, [proposta] da far vedere a Phil:
  «Granny Airlines» (la nonna dal balcone), «One Small Step for Shopping» (Sputnik), «Dressed by Franciscu» (vestiti), «Road Hog»
  (10 investiti), «Every Man for Himself» (uno scappa), «Pocket Money», «Payday» (nome scelto da Davide) e «Moldovan Dream» (1000, 5000 e 10000 lei in una
  notte), «Something Fishy» (acquario). **Rifatti il 25 dicembre** [chiesto da Phil; nomi, medaglie e premi: proposta]: 38, in cinque
  capitoli (notte, banca, strada, gente, spese), medaglia di bronzo, argento o oro, quanto manca per quelli a conteggio, e
  «Da Franciscu» quando sbloccano un vestito. I soldi di una notte valgono anche col colpo in banca. Il «Termosifone in spalla» resta da prendere finché non ci sono i termosifoni. Il nome
  dell'Homerun col bambino raro è [aperto] («Homerun raro» per ora).
- **Dove finisce conta:** chi viene lanciato resta stordito **20 secondi** [deciso], contro un muro, per le scale o in cortile, e poi si
  rialza arrabbiato; vale anche per i cani. **Muore solo chi vola giù da un balcone** [deciso], da più di 3,2 m. I compagni non muoiono mai.
- **Niente lanci a raffica** [deciso; 20 s: proposta]: dopo aver lanciato o posato qualcuno il Forte riprende fiato per 20 secondi. Lo
  controlla anche il server, e quanto manca si vede a schermo.
- **Uguale per tutti:** chi spara o lancia dice al server dove il corpo si è fermato, e gli altri lo rimettono lì.
- **Hitbox precise** [deciso]: capsule su testa, busto e gambe che seguono la posa (in piedi, accucciato, seduto, steso, in volo). Gli
  abitanti, i passanti e i compagni in piedi non si attraversano più.
- **Balconi** [deciso: solo alcune case]: 13 dei 30 appartamenti di una notte tipica, dal primo piano in su, sempre gli stessi. La
  portafinestra è aperta; dalla ringhiera si lancia roba pesante (si recupera in cortile), gente e cani. La soffiata dice «col balcone».

#### Altre cose decise da Phil il 13 dicembre

- **Autista:** solo lui ha il cambio automatico, e con lui la macchina va più veloce; il quadro e lo schermo dicono AUTOMATICO. Gli altri
  cambiano a mano.
- **Accucciarsi:** CTRL; C non fa più niente. Tenuto, finché non lo si lascia; con un colpetto ci si resta senza tenerlo (un altro colpetto,
  SHIFT o SPAZIO e ci si alza) [proposta]. L'app di Discord si tiene CTRL+W e CTRL+A (misurato il 13 dicembre): se
  succede il gioco se ne accorge, lo dice, e si resta accovacciati anche lasciando CTRL [proposta]. Nel browser normale
  CTRL+W chiude la scheda e non si può impedire (si chiede conferma).
- **Sigarette:** B ne accende o butta una. In macchina, coi finestrini chiusi, l'abitacolo si riempie di fumo fino a non vedere niente;
  basta abbassarne uno e in 3 secondi ci si vede, anche con la sigaretta accesa [deciso]. A metà, resta un po' di foschia.
- **Una sola arma a notte** [deciso]: Q la tira fuori o la mette via. Cambiato da Davide il 16 dicembre: l'Armato ha un'arma
  sola, non due fra cui scegliere. All'inizio la pistola a piombini, gratis (Davide, 16 dicembre; prima la pistola); l'arma
  comprata da Prigozhin prende il suo posto: la rivoltella (250 lei, 5 colpi; prima una pistola da 4), la doppietta, o di
  nuovo i piombini (100 lei). All'armadio, scheda ARMI, si vede quale porti.
  **Cambiato da Phil, 16 dicembre** [deciso]: le armi comprate restano tue e all'armadio, scheda ARMI, si sceglie quale
  portare fra tutte quelle che hai. Si parte con la pistola a piombini, che ce l'hanno tutti e non si vende più.
- **Pistola a piombini** [proposta] (Davide, 16 dicembre): l'arma di base dell'Armato, gratis; da Prigozhin si ricompra a 100
  lei. 4 piombini (Phil, 16 dicembre; prima 10, e prima ancora 30), fa solo «pof»: +6 di allarme a colpo (Phil, 16 dicembre: un po' di più; prima 0,9), e nessun «ha sparato» a schermo. Uccide solo i cani, che vanno giù in ragdoll e non si rialzano.
  Le persone colpite urlano e non si fanno niente; agli agenti non fa niente. Puntata, la gente alza le mani come con una
  vera; chi ti vede sparare (o è colpito) capisce che è finta e fa come se non fossi armato: va al telefono, ti insegue.
  I bambini (anche nella culla) vanno giù in ragdoll, smettono di piangere e tornano a dormire fino a domani: niente sangue, non muoiono (Davide, 16 dicembre). Così servono a far tacere chi piange.
- **Ricariche a schermo** [deciso]: in basso a destra una barra col tempo che manca: il fiato del Forte (sempre visibile) e la ricarica
  della doppietta. Gli altri ruoli non hanno abilità a tempo.
- **Il palazzo della banda** ha la facciata dipinta come la bandiera moldava, con lo stemma. Dal 24 dicembre la bandiera è
  vernice a rullo stinta sui pannelli di cemento, coi balconi chiusi alla buona [ordine di Phil; il come: proposta].
- **Schermo più pulito:** in macchina solo marcia, velocità e avvisi; gli aiuti spariscono.

#### Stealth in casa [deciso da Phil il 12 dicembre: cono visivo, più stealth, più pericoli; numeri: proposta]

- **Chi non dorme:** c'è qualcuno in circa 7 case su 10, e in metà di queste è in piedi: gira per le stanze con la
  lampada, si ferma, si guarda attorno. I passi si sentono attraverso i muri. Il giro dipende solo dall'ora,
  quindi tutta la banda lo vede uguale.
- **Cono di vista** disegnato per terra (42° per parte), tagliato da muri e mobili: dove arriva il colore, lì ti
  vede. Portata con la torcia: nonna 7 m, nonno 8, ubriaco 5; al buio ×0,8; accucciato ×0,6. La torcia accesa, o
  stare sotto una lampada accesa, la allunga.
- **Sospetto:** nel cono non si è presi subito. Un riquadro si riempie (con la freccia verso chi guarda): a metà
  viene a controllare, pieno ti ha visto. Misurato a 2,5 m da fermi: in piedi con la torcia circa 1 s, in piedi al
  buio 1,7 s, accucciato al buio circa 5 s. Accucciato alle spalle non ti nota; in piedi a meno di 80 cm sì.
- **Armadio:** E per nascondercisi dentro (non se ti sta guardando, né con roba grossa in braccio). Dentro non ti
  vede nessuno, milizia compresa.
- **Trappole:** tante e in posti diversi ogni notte, vedi «Più difficile, più bello». Assi (più d'una per casa) e cocci
  suonano ogni volta che li pesti. Filo, cocci, assi e pozzanghere si possono saltare.
- **Barra RUMORE** a schermo: quanto ne hai fatto nell'ultimo mezzo secondo.
- Dalla seconda «soffiata» comprata si sa anche se chi è in casa dorme o no.

### Più difficile, più bello (12 dicembre, notte) [deciso da Phil; numeri: proposta]

- **Spari e vicini:** ogni colpo alza di molto la barra VICINI (pistola +26, doppietta +42) ma non chiama da solo
  la milizia: con la barra bassa un colpo solo passa. La barra cala piano (0,5 al secondo). Sopra 60 chiamano.
- **Chi è stato colpito** dopo 25 s si rialza e va al telefono di casa: 16 s e la milizia parte. Finché lo tieni
  sotto tiro resta con le mani in alto e non chiama. Si può spaccare il telefono (tieni E 1 s), legarlo con lo
  scotch (tieni E 2,6 s, a terra o con le mani in alto), oppure uno lo punta e un altro lo stende da dietro (E).
- **Acquario** [proposta, dalla lista di Phil del 15 dicembre]: dove c'è (una casa su cinque, circa) si spacca con
  una botta (tieni E 0,6 s) o con uno sparo che ci passa attraverso. Vetri in pezzi, acqua per terra, pesci sul
  pavimento; non rende niente, fa solo rumore: la barra VICINI sale di circa 12 (meno della pistola, più di una
  bottiglia), e sveglia e richiama come gli altri rumori. Rotto lo vedono tutti fino alla fine della notte, anche chi
  entra dopo; di giorno è di nuovo intero. La lampada nel coperchio resta accesa.
- **Trappole:** 3–7 per casa, in posti sorteggiati ogni notte. Quelle per topi stanno anche sul pavimento (botto e
  6 s zoppicando) o nascoste fra i soprammobili: rovistando lì vicino spesso scattano. Accovacciarsi ne evita
  meno di prima (i cocci suonano sempre), e quelle rumorose pesano di più sui vicini.
- **Case:** una trentina fra mobili e soprammobili nuovi, sorteggiati lungo i muri lasciando libero il passaggio:
  due case con la stessa pianta non si somigliano.
- **Prezzi** circa +25%, canne mozze 900, vestiti come prima.
- **Spie a schermo:** in alto a destra le barre RUMORE e VICINI (la tacca gialla è dove cominciano a gridare) e la
  cornetta quando qualcuno chiama; in basso a sinistra in piedi/accovacciato, torcia, zoppia; in basso a destra
  l'arma coi colpi rimasti.
- **Accovacciati** il pupazzo piega ginocchia e schiena e cammina basso; in prima persona le mani scendono.
- **Spari** (`combat/gunfx.ts`): lampo che illumina la stanza, rinculo e tremolio, bossoli che rimbalzano, fumo dalla
  canna, buchi e schegge; la doppietta si apre per ricaricare. Vicino ai muri l'arma si ritrae. Suono a strati
  con l'eco della stanza o della strada, più sordo da lontano. Modelli nuovi in `catalog/oggetti/armi.ts`.
- **Icona:** il ladro col televisore sotto braccio (`docs/icona-discord.png`, `client/public/`). [proposta]

### Ruoli: tutti fanno tutto, il ruolo dà solo bonus [deciso]

Nessuna azione è esclusiva di un ruolo, tranne guidare il motorino di Fred (vedi «Mezzi»). Ogni giocatore sceglie un ruolo a inizio notte.

| Ruolo            | Bonus                                                                                                                                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Autista**      | cambio automatico, guida più veloce e precisa, meno rumore                                                                                                                                                                                              |
| **Scassinatore** | serrature più rapide e silenziose                                                                                                                                                                                                                       |
| **Armato**       | la pistola (4 colpi a notte): stende gli agenti in ragdoll, ma ogni colpo fa un casino tremendo [deciso da Phil il 12 dicembre, prende il posto della fionda]; si compra le canne mozze, da portare al posto della pistola [deciso]; lampioni: [aperto] |
| **Forte**        | porta più peso, sposta da solo gli oggetti da due, solleva e lancia la gente                                                                                                                                                                            |
| **Fred**         | scarso in tutto, con un vantaggio nascosto: la milizia lo scambia per un passante, e a volte trova per caso il pezzo migliore [deciso]                                                                                                                  |

[deciso] Ogni ruolo può essere scelto da un solo giocatore per banda: 5 ruoli, massimo 5 giocatori.

**Potenziamenti da Prigozhin** [deciso da Phil, 16 dicembre; numeri: proposta]. Le abilità di base di Forte e
Scassinatore sono peggiori di prima, e Prigozhin, nel garage aperto del palazzo 12, vende di giorno due livelli di
potenziamento per ruolo: il secondo si compra solo dopo il primo. Si pagano con la cassa della banda, li compra solo chi
fa quel ruolo, e restano. Fred ha il motore 70cc per il motorino (vedi «Il motorino di Fred»); l'Autista non ne ha.

| Ruolo        | Di base                                                                           | 1° livello                                                        | 2° livello                                                                                                     |
| ------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Forte        | dopo un lancio riprende fiato in 40 s (prima 20)                                  | **Steroidi** (300 lei): 30 s                                      | **Steroidi da cavallo** (700 lei): 15 s                                                                        |
| Scassinatore | serrature ×0,65 (prima ×0,45), cassetti 1,1 s, trappole ×0,85, porta più rumorosa | **Attrezzi da scasso dell'esercito** (300 lei): i numeri di prima | **Grimaldelli dei servizi segreti** (700 lei): serrature ×0,3, cassetti 0,6 s, trappole ×0,5, porta quasi muta |
| Armato       | i colpi si ricaricano da soli ogni notte, come sempre                             | **Grilletto limato** (300 lei): spara e ricarica in metà tempo    | **Silenziatore fatto in casa** (500 lei): tutte le armi -20% di rumore                                         |

**La milizia e le scale** [deciso da Phil, 22 dicembre]: gli agenti salgono e scendono per tutti i tipi di scala dei
palazzi, per le case e per le villette, soffitta e cantina comprese (dalla botola). Se scappi per le scale correndo ti
sentono dai passi, entro due piani, e ti stanno dietro anche senza vederti; piano o accovacciato no [proposta]. Quando
cercano dentro un palazzo guardano anche il piano sopra e quello sotto. Restano le regole di prima: la barricata della
scala crollata li ferma finché è in piedi, e le porte chiuse sono chiuse anche per loro.

### Inventario fisico [deciso da Phil: niente caselle precise, la roba ha la fisica]

**In 3D** [deciso da Phil: quello 2D non gli piaceva; come è fatto: proposta, da un'immagine di riferimento
generata]: I o TAB (o prendere qualcosa) apre le borse **aperte, viste dall'alto**, su una coperta
militare; il gioco dietro si scurisce ma resta. Le borse sono modelli veri (tasche di stoffa, sacco di plastica a
righe, borsone a quadri del mercato, zaino militare, astuccio di cuoio, carrello di filo) e la roba dentro sono
i modellini del bottino, con la fisica 3D: cadono, si ribaltano, si ammucchiano storti. Una mano di plastilina fa
da cursore; R o il tasto destro girano l'oggetto in mano. Sul davanti di ogni borsa un pezzo di nastro adesivo col nome e
una barra di quanto è piena; quella dove cadrebbe la roba si illumina. Tutto passa sotto il filtro VHS.

**Sempre grande** [chiesto da Phil, 1 gennaio: «quando fai troppi upgrade diventa piccolo»; come è fatto: proposta]: le borse si
dispongono da sole in una, due o tre file, nel modo che riempie meglio lo schermo a sinistra del foglio, e con tutto
comprato restano grandi quasi come col borsone e il secondo sacchetto. In alto la **cintura** [deciso: si devono vedere
bene attrezzi e roba], in una striscia sua: gli attrezzi portati stanotte, coi posti vuoti, e l'arma; non rimpicciolisce con le
borse, si stringe solo se i posti non ci stanno. A destra **un foglio solo**: la roba col valore (il pezzo più caro in
cima), la spesa, gli attrezzi rimasti a casa e, se ci sta, cosa sa fare il ruolo; se è troppo pieno va via il ruolo, poi
l'elenco della roba si accorcia. Cosa fanno attrezzi e spesa, e i colpi dell'arma, si leggono passandoci sopra.

Sostituisce l'inventario a forme qui sotto, che resta per memoria. Prendere un oggetto non lo mette via da
solo: si apre la borsa e lo si **trascina dentro col mouse**; dentro la roba cade, rotola e si appoggia
(fisica 2D, ogni oggetto ha la sua forma a blocchi, R o il tasto destro lo girano). Quello che non ci sta
e resta fuori dalle borse per più di un secondo e mezzo **rimbalza fuori**: cade a terra davanti a te
[deciso]. Le borse sono quelle del ruolo e degli upgrade, una accanto all'altra.

**La roba pesante si trascina con la fisica** [deciso]: televisori, frigoriferi, tappeti non vanno in borsa
ma restano un corpo nel mondo tirato da una molla davanti alla videocamera. Pesano (si va piano, il Forte
tiene meglio), oscillano, sbattono contro muri e porte facendo un po' di rumore (un quinto di prima e al massimo una botta al secondo per oggetto, Davide, 15 dicembre), si lanciano col click e si possono
usare per **buttare a terra agenti e compagni**. Se resta incastrata e ti allontani, ti scappa di mano.
Mollata (E o G), si ferma dov'è caduta e lì la ritrovano tutti; se è dentro la base all'alba si
vende [proposta]. Gli altri la vedono dove la tiene davvero chi la trascina, mentre oscilla (posizione e
rotazione viaggiano col movimento del giocatore).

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
- L'allarme cala da solo (0,5 al secondo). Sopra 30 un vicino grida (battuta comica a caso); sopra 60
  qualcuno va al telefono.
- **Ogni palazzo ha la sua barra** [deciso da Phil, 2 gennaio; numeri: proposta]: conta chi abita dove fate rumore, non
  tutto il quartiere. A schermo si vede quella del palazzo dove siete. In aperta campagna non sente nessuno; uno sparo lo
  sentono anche i palazzi entro 70 m, la metà.
  - Si vede chi si è svegliato: si accende una finestra, uno si affaccia, poi va al telefono.
  - **Otto secondi al telefono**: se state zitti mette giù e torna a letto (la barra scende a 36); se sente ancora baccano
    chiama. La seconda volta nello stesso palazzo sono più svegli.
  - Al massimo 2 chiamate per palazzo e 4 per notte, almeno 20 s fra l'una e l'altra.
  - **Se lo ricordano**: il palazzo che ha chiamato, per le due notti dopo, sente il 25% in più.
  - Il conto sta in `server/src/room/alarm.ts`, i palazzi in `shared/src/blocks.ts`, le finestre in `client/src/npc/wakers.ts`.
- Dopo 20 s arriva un fuoristrada squadrato giallo e blu con il lampeggiante, parcheggia sulla strada più
  vicina, e scende un miliziano (berretto enorme, baffi, torcia). Perlustra 35 s attorno al punto del rumore,
  insegue chi vede (14 m, 65° di cono, linea di vista vera; da vicino sente anche alle spalle), poi torna
  alla macchina. Fred passa per un passante finché non porta roba ingombrante.
- Preso = arrestato: la roba cade a terra, il pupazzo diventa un ragdoll con gli occhi a X, e si guarda
  la notte da spettatore dietro ai compagni (SPAZIO cambia compagno). La scritta grande dura quattro secondi, mentre si guarda il
  proprio pupazzo; poi si rimpicciolisce e va in basso al centro (31 dicembre) [deciso].
- All'alba la banda paga 120 lei di cauzione per ogni arrestato. Se sono presi tutti, la roba della base
  è sequestrata e, se i soldi non bastano per le cauzioni, la banda si scioglie e si riparte da zero.
- La milizia la simula il client del capo (fisica e linea di vista vere, percorsi lungo strade, scale e
  appartamenti); il server decide chiamate e arresti. Se il capo esce, il nuovo capo eredita gli agenti.
- **Di chi è la colpa** [deciso da Phil, 16 dicembre]: quando uno allerta i vicini, a tutti esce scritto chi è stato e
  cosa ha fatto. Per esempio «Phil ha rotto un acquario», «Phil ha allertato un cane», «Phil ha camminato sui vetri»,
  «Phil ha svegliato la nonna», «Per colpa di Phil i vicini hanno chiamato la milizia!». Come funziona:
  - Il server somma la barra alzata da ognuno per causa. La scritta esce a 5 punti, e la stessa cosa per la stessa
    persona non torna prima di 12 s.
  - Trappole e spari escono subito.
  - Chi sveglia un abitante esce sempre.
  - Alla chiamata della milizia si scrive chi ha alzato di più la barra di recente.

  Le frasi stanno in `client/src/game/blame.ts`, i numeri (`BLAME_*`) in `shared`.

- Se il capo è arrestato, la notte la può chiudere dalla lavagna un compagno libero.

Milizia più sveglia [deciso da Phil: la polizia deve essere più sveglia e inseguire in macchina; come: proposta]:

- Percorsi: A* con coda a priorità su tutta la città (prima i percorsi lunghi si arrendevano e l'agente andava
  dritto contro i muri), più una griglia a parte, con più margine, per chi guida.
- **Non si bloccano fra loro** [Davide, 17 dicembre]: a piedi gli agenti passano attraverso i colleghi e le
  volanti. Prima si piantavano uno contro l'altro sulle scale e nei corridoi, e chi scendeva accanto alla volante
  di un'altra pattuglia restava chiuso dentro la sua scatola. Dentro i palazzi seguono la scala e il giro delle
  stanze: ti inseguono su per i piani e dentro casa, se la porta è aperta.
- **Prima di riconoscervi ci pensano un attimo** [deciso da Phil, 2 gennaio; numeri: proposta]: «Chi è là?», si fermano e
  guardano, e a schermo si riempie il punto di domanda. Da vicino un terzo di secondo, al limite della vista quasi due. Se
  sparite in tempo vengono a vedere dove vi hanno intravisti. Chi sta già cercando è più svelto. Nella fuga dalla banca
  non ci pensano: sparano.
- **Luce e buio** [deciso da Phil, 2 gennaio]: a piedi, sotto un lampione vi vedono da più lontano (×1,25), lontano dalle
  luci da meno (×0,7). Con la torcia accesa il buio non conta.
- **L'ultimo posto dove vi hanno visti** è segnato sulla cartina, con un cerchio e un punto di domanda [deciso da Phil].
- Radio: chi ti vede fischia e chiama i colleghi entro 45 m, che arrivano di corsa.
- Anticipa: corre dove stai andando, non dove sei; quando ti perde cerca più avanti nella tua direzione, in un
  giro che si allarga col tempo.
- Orecchio: senza vederti, sente chi corre o trascina roba entro 12 m e va a controllare.
- La roba che trascini non ti fa da scudo: si vede attraverso.
- **Arriva in macchina** [deciso da Phil; come: proposta]: il fuoristrada entra dal bordo della città, guida per
  le strade fino al punto della chiamata, e i due agenti scendono. Finito di cercare risalgono e se ne vanno
  guidando.
- **Le volanti hanno un peso** [deciso da Phil, 2 gennaio]: una botta vi sposta e vi fa girare, ma non si vola più. Anche
  loro sbandano, si ammaccano e si possono spingere; troppo ammaccate si fermano e gli agenti scendono. Un mezzo vostro
  lasciato vuoto lo scansano o lo urtano: non ci passano più attraverso (`militia/carBody.ts`).
- **Inseguimento in macchina, ma la si può seminare** [deciso da Phil; rifatto da zero il 25 dicembre, numeri: proposta]:
  - **Guidano davvero**: frenano prima delle curve, usano il freno a mano, fanno manovra se restano incastrati, spingono
    piano chi blocca la strada. Fino a 22 m/s (24 nella fuga dalla banca).
  - **Lavorano in squadra**: una resta dietro, una si affianca, una va a tagliare la strada all'incrocio dove pensa che
    andrete, un'altra cerca. Si passano per radio quello che vedono, e sanno **solo** quello: mai dove siete se nessuno vi vede.
  - **Rinforzi**: finché vi tengono d'occhio ne arriva un'altra ogni 9 s, fino a 6 in tutto. 30 s senza inseguimento e si
    smette. Entrano da strade diverse, se possono.
  - Dopo 9 s senza vedervi siete seminati; girano ancora 38 s per gli incroci vicini. In alto a destra si legge «LA MILIZIA
    VI INSEGUE» o «NON VI VEDONO PIÙ: SPARITE!».
  - **A fari spenti** (L) vi vedono da circa metà distanza [deciso da Phil, 2 gennaio].
  - **Cambiare mezzo** [deciso da Phil, 2 gennaio]: cercano l'auto che hanno visto. Chi scende senza farsi vedere, o ne
    prende un'altra, all'inizio è uno qualsiasi, e ci mettono di più a riconoscerlo.
  - **A piedi** corrono un po' di più (4,9 m/s), si dividono le strade e vi accerchiano.
  - La guida sta in `client/src/npc/pursuit.ts` (senza grafica, con le sue prove), il resto in `militia.ts`.
- **La barra dell'arresto** [deciso da Phil; numeri: proposta di Davide, 17 dicembre] (prima bastava stare fermi
  accanto a loro 2 secondi): quando una volante che vi insegue vi sta addosso (entro 7 m) e andate sotto i 4 m/s,
  a schermo sale la barra «ARRESTO … ACCELERA!». Con una volante si riempie in 3 s, ogni volante in più la fa
  salire del 60% più in fretta; piena, arrestano tutti quelli in macchina. Ripartendo sopra i 4 m/s si svuota in
  1,5 s; fermi ma senza volanti addosso scende in 4 s. La tiene il capo e la vedono tutti uguale. Chi scende
  è inseguito a piedi. Se l'agente al volante viene colpito cade fuori e guida il collega.
- Se il capo si scollega, la milizia in giro passa al nuovo capo da dove era.
- **Nell'armadio non ti vedono** [deciso da Phil; come: proposta di Davide, 17 dicembre]: nascosto in un armadio,
  né la milizia né gli abitanti ti vedono, anche se passano lì davanti o perquisiscono la stanza. Se però un agente ti
  stava guardando mentre ci entravi, se lo ricorda per **45 secondi**: viene dritto all'armadio, lo apre (da 1,7 m) e
  ti arresta, e con te chi c'era dentro. Passati i 45 s senza arrivarci, torna a cercare come prima. Dentro non si
  fa rumore, quindi non c'è niente da sentire. Gli abitanti non ti fanno entrare se ti stanno guardando (come prima).

Milizia, seconda passata (12 dicembre) [proposta]:

- **In due**: da ogni fuoristrada scendono due agenti; il collega scende dall'altra parte e gira largo
  attorno al punto della chiamata, così non arrivano tutti dalla stessa strada.
- **Vista realistica di notte**: chi tiene la torcia accesa si vede da più lontano (×1.4), chi va accovacciato
  da meno (×0.6); dentro il fascio della torcia dell'agente si vede meglio (×1.25).
- **Parlano**: a ogni cambio di stato dicono una battuta («Stoj! Milizia!», «Dov'è finito?», «Niente.
  Torniamo in macchina.»); chi è entro 28 m la legge in sovrimpressione.
- Il fuoristrada è rifatto (vedi `docs/assets.md`).

### Guida [deciso che si guida; stile: pesante, cambio manuale (proposta: numeri da tarare)]

La berlina della banda si guida come una macchina vera e pesante [proposta, 12 dicembre]:

- **Cambio manuale a 4 marce più retro**, 5 sull'auto della fuga (automatico per l'Autista [deciso]): SHIFT o X sale, Z scende. La leva si muove davvero nello schema
  a H (passa dal folle quando cambia piano), i pedali si abbassano, contagiri e tachimetro hanno l'ago.
  La retro entra solo sotto 1.2 m/s; scalare troppo fa grattare (niente marcia). La marcia e i giri arrivano
  anche ai passeggeri (`gear`, `rpm` nello stato della macchina).
- **Motore**: coppia massima 112 Nm, limitatore, freno motore se si molla il gas in marcia; la frizione
  slitta solo sotto il minimo (partenze). S è solo freno.
- **Pesante e morbida**: 1350 kg, sospensioni indipendenti (bracci e molla visibili per ruota), molle morbide
  (si abbassa in frenata e rolla in curva), barre antirollio, baricentro basso; sterzo lento che si chiude
  con la velocità. Numeri misurati: 0–50 km/h in 5.6 s, da 79 km/h si ferma in 34 m, rollio ~6° in un cambio
  corsia a 45 km/h.
- **Investire**: i passanti si possono investire (sopra 2.8 m/s); vedendo arrivare la macchina provano a
  scansarsi (i bambini sempre, gli ubriachi quasi mai), col clacson quasi tutti; chi non si scansa resta
  impietrito. Colpire qualcuno dà un colpo alla macchina.

**La guida rifatta** [chiesta da Phil, 25 dicembre: «riscrivi per ogni veicolo il sistema di guida… con lo stesso stile
attuale»; numeri: proposta]. Lo stile e i pezzi contano come prima; cambia quello che c'è sotto:

- **Auto della banda e auto di fuga** (`vehicles/car/wheels.ts`): molle, tamponi, ammortizzatori e gomme sono nostri, non più
  il veicolo di Rapier. Prima le molle avevano 5 cm di corsa e nessun tampone: coi pezzi al massimo il dietro si sedeva, la
  pancia toccava e l'auto si piantava o girava da sola. Adesso il gas non si mangia mai tutta la tenuta di lato, e una
  sbandata non voluta si riprende; col freno a mano ci si gira come prima. La berlina tira dietro, l'auto di fuga davanti.
- **Moto col sidecar, furgone, auto da rubare** (`vehicles/glide.ts`): una guida sola, numeri diversi. Moto e furgone tirano
  dietro, l'auto davanti. Il furgone (quello delle armi: quello della banda si guida come la macchina) si corica.
- **La moto col sidecar ha una guida sua** [chiesta da Phil, 31 dicembre; numeri: proposta] (`vehicles/threeWheels.ts`, sopra
  `glide.ts`; prove in `server/test/guida.test.ts`). Il sidecar è a destra:
  - **girando a destra** il peso va in fuori e la sua ruota si stacca: si può tenere su e guidare su due ruote, mollando ricade
    con un colpo. Più è alta meno curva regge, quindi a destra si gira più largo, e non si ribalta mai;
  - **girando a sinistra** il sidecar fa da puntello: tiene di più e col gas scoda;
  - **il gas** tira un po' verso il sidecar, **il freno** dall'altra parte;
  - la sua ruota sente il terreno da sola: su un cordolo si alza solo lei. L'oro nella barchetta la tiene giù;
  - quattro marce, con la spinta che manca mentre si cambia. Chi guida si sporge dalla parte che si alza, e lo vedono tutti.
- **Il sidecar si usa** [chiesto da Phil, 31 dicembre; i dettagli: proposta], su tutte le moto (della banda, delle villette, da
  rubare, del colpo): **un posto solo, o una persona o una cosa pesante**.
  - Il primo che sale guida, il secondo si siede nel sidecar (E, a moto ferma, anche di giorno). Se chi guida scende, lui resta
    seduto; per guidare scende e risale.
  - Con la roba pesante in mano, E la lega con due cinghie: tutto tranne il motocoltivatore. Si riprende con E a moto ferma, e la
    vedono tutti. Non cade nelle botte.
  - All'alba vale se la moto è al garage, dentro o davanti; se no è persa. La moto rubata per il colpo, consegnata, lascia in
    magazzino quello che portava.
  - Il peso tiene giù la ruota del sidecar e toglie un po' di spinta.
  - Nel colpo in banca il sidecar è per l'oro o per uno: con l'oro dentro non ci si siede, con uno seduto non si carica.
- **Lo scooter** tiene la guida sua (impennate, cadute).
- **Contro i muri** (`vehicles/probe.ts`) scooter, moto, furgone e auto da rubare strisciano: si prova la scatola intera, e
  una posa dentro a un muro non si accetta mai. Da dove si è entrati si può sempre uscire.

**Il traffico sul ponte di Navi:** chi va a Navi fa una corsa sola (quartiere, ponte, piazza e ritorno), filobus e pullmino
compresi, e poggia sull'impalcato. Prima le corse finivano in mezzo al ponte e lì ne cominciavano altre. Col ponte alzato non
partono. I fili del filobus finiscono ancora al bordo del quartiere [da fare].

I mezzi si guadagnano con la progressione (vedi sotto). Il mezzo della banda è la "nave": tutto ciò che non
torna col mezzo (o in braccio) alla base è perso.

### Controller [deciso da Phil che si gioca anche col controller; i tasti: proposta di Davide]

Gamepad API del browser, niente librerie: `client/src/base/gamepad.ts` legge il controller e lo traduce negli stessi
tasti della tastiera, così il resto del gioco non cambia. Nomi dei tasti come sul controller Xbox (su quello
PlayStation: A = croce, B = cerchio, X = quadrato, Y = triangolo).

Disposizione rifatta il 31 dicembre [chiesto da Phil: «più intuitivi», e tutto mappato; quali pulsanti: proposta]:

| Controller               | A piedi                                                       | In macchina                             |
| ------------------------ | ------------------------------------------------------------- | --------------------------------------- |
| levetta sinistra         | camminare (piegata poco si va piano)                          | sterzo, dolce vicino al centro          |
| levetta sinistra premuta | correre, finché non ti fermi o la ripremi                     | raddrizza la macchina (R)               |
| levetta destra           | guardarsi intorno: piano vicino al centro, svelta in fondo    | guardarsi intorno                       |
| levetta destra premuta   | torcia (F)                                                    | –                                       |
| RT                       | sparare, lanciare (il clic)                                   | gas, quanto lo premi                    |
| LT                       | posare (G); con la 9mm in mano, mirare                        | freno, quanto lo premi; da fermi, retro |
| A                        | saltare                                                       | freno a mano                            |
| B                        | accucciarsi (un colpo e ci resti, oppure tienilo)             | clacson                                 |
| X                        | prendere e usare (E); con la 9mm e niente davanti, ricaricare | scendere (E)                            |
| Y                        | borse                                                         | visuale (V)                             |
| LB / RB                  | il Forte solleva, nel colpo si ricarica (R) / l'arma (Q)      | marcia giù / marcia su                  |
| croce su                 | torcia (F)                                                    | fari (L)                                |
| croce giù                | la ruota                                                      | la ruota                                |
| croce a sinistra         | a terra (Z)                                                   | finestrino, tenuta (F)                  |
| croce a destra           | di giorno pronto (P), nel colpo fischio (C)                   | radio (T)                               |
| Back / Start             | mappa / pausa (in pausa Start rientra)                        | uguale                                  |

- **La ruota:** croce giù tenuta, si sceglie con la levetta destra e si lascia; con un colpetto resta aperta (A fa, B chiude).
  Ci sono solo le cose che si possono fare adesso: sigaretta, la spesa dello Sputnik, mappa, a terra; in macchina la canzone,
  alzare e abbassare l'auto della fuga, raddrizzare.
- **Marce col controller:** RT va sempre avanti e LT frena, e da fermi va indietro; fermandosi si torna in prima. Vale per tutti,
  ma salire e scalare resta a mano (RB, LB): il cambio automatico è solo dell'Autista.

**Dal 31 dicembre si gioca tutto senza mouse** [chiesto da Phil, che gioca su Steam Deck; come: proposta]:

- **Pannelli** (lavagna, bacheche, armadio, negozi, officina, foglio dell'alba, borse): la levetta sinistra muove un
  puntatore, A clicca (tenuto, trascina), B chiude, X gira la roba, LB e RB girano il manichino, la levetta destra scorre.
- **Di giorno** la croce a destra è «sono pronto» (P); il capo la tiene premuta e si esce. Di notte resta il fischio.
- **Menu:** anche con la levetta sinistra. Il passeggero nella fuga ha RB per l'arma e RT per sparare dal finestrino.
- **Le scritte** mostrano i pulsanti appena si tocca il controller, e tornano ai tasti appena si tocca la tastiera.
- **Quale controller:** l'ultimo toccato, se il browser ne vede più d'uno; anche uno che il browser non riconosce, se è
  disposto come fa Linux. In Comandi la prima riga dice cosa vede il browser.
- **Steam Deck:** il browser (o Discord) va avviato da Steam con il layout «Gamepad». Con quello da tastiera e mouse Steam
  manda tasti veri: si cammina con le frecce, e il gioco dice di cambiare layout. Col controller, se il browser lascia andare
  il mouse il gioco non va più in pausa.

Restano solo da tastiera: il link delle canzoni da scrivere e U (YouTube nel browser). Dentro Discord il controller funziona solo se la finestra di Discord lo lascia leggere: se non lo vede, il gioco
va avanti con tastiera e mouse.

### Menu, impostazioni e lingue [voluti da Phil, 24 dicembre; come: proposta]

- **Menu:** titolo e voci a sinistra, il quartiere che gira a destra. La lingua si cambia dall'angolo in alto.
- **Lingue:** italiano, inglese, spagnolo di Spagna. Chi apre il gioco la prima volta trova quella del suo browser, se c'è,
  se no l'inglese. Ognuno ha la sua, anche nella stessa stanza.
- **Impostazioni** in quattro schede (gioco, comandi, video, audio), uguali dal menu e dalla pausa; valgono subito e restano
  salvate nel browser. Con tutto com'è all'inizio il gioco si vede e si sente come prima.
- L'effetto VHS non si regola e non si toglie [deciso: Phil, 24 dicembre].
- I tasti per ora non si cambiano: le scritte a schermo li citano per nome.

### Dev hour [proposta di XVII, 17 dicembre]

In basso a destra del menu iniziale (solo lì) c'è il tasto «dev hour»: chiede una password e, se è giusta, accende
gli aiuti per chi sviluppa fino a che non si ricarica la pagina:

- **N, noclip:** si vola dove si guarda attraverso muri e pavimenti, SPAZIO sale, CTRL scende, SHIFT va più veloce;
- **F7, il menu** [chiesto da Phil, 25 dicembre]: si apre in partita sopra al gioco e si sceglie coi numeri, senza lasciare
  il mouse. **1** riporta davanti alla banca tutti quanti, l'auto della fuga e la moto, durante il colpo: chi è su un mezzo
  scende, chi è dentro la banca esce. **2** comincia il colpo da zero già lì: preparazioni fatte, un ruolo libero a chi non
  ne ha, e una notte normale a metà si lascia perdere senza conti. **3** e **4** sono F9 e F8. Per provare
  gli acquisti [chiesto da Phil, 26 dicembre; quali voci: proposta], e il menu resta aperto: **5** mette 10.000 lei in cassa,
  **6** alza di un grado, **7** dà il garage dopo, **8** dà tutti gli achievement, **9** sblocca tutto (almeno 200.000 lei, ultimo
  grado, capannone, achievement, furgone aggiustato, auto della fuga e moto in vendita). 6, 7 e 9 solo di giorno. Restano nel
  salvataggio: per provare conviene usarne uno a parte;
- **F8, giorno/notte** [chiesto da Phil, 25 dicembre]: da qualunque punto della mappa, per tutta la banda. Di giorno parte
  la notte senza «pronti» (chi non ha un ruolo ne prende uno libero); di notte arriva l'alba coi conti di sempre. A metà
  del colpo si torna di giorno e basta: niente premi né perdite, e le preparazioni restano;
- **F9, colpo pronto** [chiesto da Phil, 25 dicembre]: tutte le preparazioni fatte, facoltative comprese. Se alla banda
  manca il grado per il colpo, glielo dà. Resta nel salvataggio della banda.

Quello che c'è nel menu lo fa il server (`server/src/room/dev.ts`), che controlla la password.
La password sta nel codice del client, quindi chiunque apra il gioco la può leggere: è un cancello leggero, non una
protezione. Il movimento lo decide il client: il noclip lo usa solo chi l'ha acceso, ma gli altri lo vedono passare nei
muri. Codice: `client/src/ui/devHour.ts` e `characters/player.ts`.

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

**I civili si muovono come persone** [24 dicembre, ordine di Phil: tutti, non solo quelli di Navi]: passo con ginocchia e
bacino, soste, saluti, sguardi; chi sta fermo respira, parla a turno e gesticola. Anche lo Zio Tolea, **col modello di
sempre** [deciso da Phil]. Di notte dorme chino sul bancone e russa [chiesto da Phil, 1 gennaio]. Quanto spesso e quali gesti: [proposta]. Codice: `client/src/npc/acting.ts`.

### Filtro VHS diegetico [deciso]

L'immagine è la registrazione della videocamera: bassa risoluzione, sbavature di colore, rumore, disturbi di
traccia, data e ora **199x** in sovrimpressione, REC lampeggiante. I disturbi possono reagire al gioco (urti,
cadute, milizia vicina) [proposta].

**240 righe per tutti, e non si scelgono** [deciso: Phil, 24 dicembre]. Resta l'opzione «Disturbo negli urti», per chi è
infastidito dagli strappi dell'immagine.

### Luci e ombre [ordine di Phil, 24 dicembre; il come: proposta]

- **Le ombre sono vere:** il sole e la luna, la torcia, i fari, le lampade ferme più vicine (quattro con la grafica alta,
  due con la media, nessuna con la bassa). Prima la luce passava attraverso muri e pavimenti. Dove una lampada non arriva
  resta un po' del suo rimbalzo, mai nero pieno. Quelle dei mezzi si rifanno a ogni
  fotogramma, il resto venti volte al secondo; oltre i 50 metri ce n'è una mappa più grossa, così non spuntano dal nulla.
- **La plastilina di un mezzo è attaccata al mezzo:** la grana viaggia con la macchina e con la moto, e l'occhio di chi
  sta seduto segue l'abitacolo a pochi millimetri. Prima, in corsa, il cruscotto tremava.
- **La torcia parte dalla mano**, così le cose fanno ombra anche per chi la tiene, e rischiara un poco la stanza attorno.
- **I fari sono un cono** e si fermano ai muri; a fari accesi il cruscotto fa un filo di luce.
- **Il cielo:** sole, luna, stelle che tremano, nuvole di plastilina; la foschia si accende dalla parte del sole.
- **La videocamera:** angoli e sotto le cose più scuri, chiari che non si bruciano, diaframma che si apre e si chiude da solo
  (di notte pochissimo: il buio resta buio). Sempre niente bloom e niente aloni.
- **La polvere** si vede dove la luce la prende: in casa tanta, fuori qualche granello.

Idea [aperto]: a fine notte un breve **"nastro dei momenti migliori"** (cadute, fughe) da rivedere tutti insieme.

## Libreria degli asset [deciso: gli asset si salvano per riusarli; forma della libreria: proposta]

Tutti i modelli stanno in `client/src/assets/` come definizioni riusabili, con colori e varianti; la lista
completa (fatti, spostati, da spostare) è in `docs/assets.md` e la galleria in `/assets.html`. Gli interni del
garage, le giostre, il mercato e le persone sono ancora da spostare.

**Modelli in Blender** [deciso, 14 dicembre 2026]: ogni modello si può fare in Blender o in codice, come preferisce chi lo
fa. (Prima valeva solo per i personaggi.) Lo stile non cambia, plastilina sotto VHS. La base dei personaggi è
`blender/pupazzo/`, già nel gioco (`client/src/assets/pupazzo.ts`).

## Stile: plastilina sotto VHS [deciso]

Riferimento: `docs/stile/1-plastilina.jpg` e la pagina `client/style-test.html` (tasto 1).

- **Tono crudo** [deciso: Phil, 24 dicembre]: la Moldavia degli anni '90 non è ricca. Tutto è usato, rattoppato, sporco,
  arrangiato con quello che c'era; niente negozi eleganti, niente cose nuove e lucide se non per un motivo preciso.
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

### Interfaccia [ordine di Phil, 24 dicembre: rifatta; il come: proposta]

Due mani sole. Ciò che sta sopra alla partita, il menu e le impostazioni li scrive la **videocamera** (carattere a puntini
nostro, riquadri neri, la scelta al negativo). Ciò che si apre o si prende in mano è **carta da garage**: lavagna, sughero,
cartone, quaderno, nastro adesivo. I tasti nei suggerimenti sono cappucci (`ui/keys.ts`).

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
- **Notte:** 8 minuti e 45 reali, dalle 01:00 alle 06:00 [deciso da Phil] sull'orologio della videocamera; avvisi al 75% e al 92%.
  Il capo chiude la notte dalla lavagna quando tutti i liberi sono alla base; chi resta fuori perde ciò che porta.
- **Vendita:** il ricettatore paga il 70% del valore della roba depositata e si tiene il 30% [deciso da Phil, 1 gennaio; prima 60 e 40]. Il riepilogo dell'alba lo dice: valore, sconto
  per la roba già vista, quota dello Zio Tolea [chiesto da Phil, 26 dicembre].
- **Serrature:** socchiusa 0,5 s, chiusa 4 s, blindata 9 s. Scassinatore ×0,45; Forte ×0,55 sulle blindate
  (×0,85 sulle altre); Fred ×1,4 ma il 12% delle porte chiuse «era aperta»; grimaldelli a livelli (vedi «Upgrade a livelli»).
- **Ingombri:** la roba «in braccio» (TV, tappeto, ecc.) rallenta a ×0,65 e non si corre; il Forte va a ×0,95
  e corre lo stesso. L'Autista corre ×1,15 a piedi.
- **Inventario:** si parte con le sole tasche; le borse si comprano (vedi «Roba personale»).
- **Negozio della banda:** ora a livelli, vedi «Upgrade a livelli».
- **Appartamenti:** 40 aperti (un portone per palazzo, 5 piani × 2), arredamento e bottino da seed;
  il bottino cambia ogni notte, le serrature no. Metà circa con un inquilino che dorme.

## Domande aperte

- I valori qui sopra vanno provati giocando: sono un primo tentativo.
- Il movimento è ancora deciso dal client (va bene finché si gioca fra amici).
