# Davide: da dove partire

> **Cambio del 14 dicembre:** A e B sono fatti. Da **C a G la mappa la fa Phil**: non cominciare quei lavori e non toccare
> `client/src/world/city/` e `client/src/world/nav.ts` senza sentirlo. Resta tuo il minimarket Sputnik.

## Fatto: Navi sul lago (18 dicembre, da Davide)

Ramo `navi-lago`. A est del quartiere un lago, il viale ci passa sopra con un ponte (campate fisse e il levatoio di
fred) e di là c'è **Navi**: il porto con le navi ormeggiate, i pontili, la piazza, i blocchi operai e le case basse,
tutto chiuso per ora. Codice in `client/src/world/navi/` (misure e terreno in `layout.ts`, costruzione in
`navi.ts`); i pezzi nuovi in `assets/catalog/navi/porto.ts`. Cosa resta: «Nel gioco: il lago e il primo pezzo di
Navi» in `docs/design.md`.

## Prossimi: due design, le villette e la città di Navi (17 dicembre, da Phil)

Prima di scrivere codice, due documenti di design. Le cose che decidi le segni in `docs/design.md` (tu decidi da
solo le cose su cui lavori: [deciso da Davide] o [proposta], come preferisci). Un ramo e una pull request per punto.

11. **Le villette: un paio di modi per rapinarle** (ramo `villette-design`). Sulla mappa ci sono già sei piccole
    villette (`"tipo": "casetta"` in `client/src/world/city/pianta.json`, a est del quartiere, `docs/mappa/README.md`).
    Oggi sono chiuse. Pensa almeno **due colpi diversi** per entrarci, che non siano «come un appartamento ma più
    piccolo». **Nelle villette c'è sempre più di una persona** [deciso da Phil, 17 dicembre]: una famiglia (i nonni, i
    genitori coi figli, il figlio grande che torna tardi), mai uno solo come negli appartamenti. Qualche spunto, da
    prendere o buttare:
    - la casa con l'orto, il pollaio e il cane alla catena in cortile, la cantina con le
      damigiane e i barattoli, il denaro nel materasso o nella stufa;
    - il cancello, il recinto, la finestra della cantina a filo dell'erba, il tetto basso del capanno;
    - la famiglia divisa per la casa: chi dorme di sopra, chi russa davanti alla TV, chi esce in cortile a fumare; di
      giorno qualcuno è fuori (all'orto, al mercato) ma in casa resta sempre qualcuno;
    - roba pesante fuori (motocoltivatore, bicicletta, la moto col sidecar) che si porta via solo con la macchina.
      Per ognuno: come si entra, chi c'è, cosa si ruba, cosa va storto, che modelli servono (li fa fred: scrivili nella
      sua lista, `docs/persone-nuove.md`, sotto «Da fare»).
      **Fatto il 17 dicembre** (ramo `villette-design`): «Le villette» in `docs/design.md`, tre colpi (dalla cantina, la
      festa in cortile, la roba del cortile con la macchina); i modelli nella lista di fred.
12. **Navi, una nuova espansione della mappa** (ramo `navi-design`). Una città moldava **inventata**, Navi, oltre al
    quartiere di oggi: ci si arriva in macchina. Fanne il design: dov'è rispetto a Chișinău, com'è fatta, chi ci
    abita, cosa si ruba, come si sblocca, e soprattutto **qualcosa che la renda unica e diversa** dal nostro
    quartiere di blocchi (un'idea forte, che cambi come si gioca lì, non solo palazzi di un altro colore). Gioco
    originale: niente nomi, luoghi o idee presi da giochi esistenti. Guarda anche «Mappa: Chișinău a tier» in
    `docs/design.md`, per non pestarlo. Alla fine una pianta di massima e la lista dei modelli per fred.
    - **Il ponte** [deciso da Phil, 17 dicembre]: Navi sta di là da un fiume, e ci si passa solo su **un ponte**, che
      è **sempre alzato**, tranne le notti in cui la banda **paga lo Zio Tolea** per farlo abbassare. Da decidere nel
      design: quanto costa, se si paga di giorno per la notte dopo, cosa succede se all'alba si è ancora di là (il
      ponte si rialza?), se si può tornare indietro in un altro modo (a nuoto, in barca, lasciando la macchina).
      **Fatto il 17 dicembre** (ramo `navi-design`): «Navi, la città sull'acqua» in `docs/design.md`: una città fatta di
      navi ormeggiate insieme, col ponte pagato allo Zio Tolea; pianta di massima e modelli nella lista di fred.

## Prossimo: le villette, da rapinare davvero (17 dicembre, da Phil)

17. **Le villette nel gioco** (un ramo per colpo, per esempio `villette-cantina`, `villette-festa`,
    `villette-cortile`). Il design è tuo («Le villette» in `docs/design.md`), i modelli li ha consegnati fred
    (`client/src/assets/catalog/casa/villette.ts`, elenco in `docs/assets.md`, «Le villette»: casetta, botola,
    finestrella della cantina, stufa, televisore, damigiane, steccato, cancello, capanno, pollaio e galline, cane alla
    catena, motocoltivatore, sidecar, tendone, tavolate, banda, cuscino del regalo, invitati e musicisti; la famiglia
    in `blender/persona/gente_villette.py`). Oggi le sei casette (`"tipo": "casetta"` in `pianta.json`) sono chiuse:
    vanno aperte e montate, con dentro sempre la famiglia [deciso da Phil], e i tre colpi che hai pensato. Comincia
    dal colpo della cantina, poi la festa, poi la roba del cortile con la macchina.
    - Le piante e l'arredo: come per gli appartamenti (`world/apartments/`), e prima del commit `npm run piante`.
    - Bottino, nascondigli dei soldi, chi c'è in casa e le notti della festa: deterministici con `rollApartment` (o
      uguale), così tutti vedono la stessa cosa.
    - Attenzione: `client/src/world/city/` è della mappa. Se per aprire le casette serve cambiare lì (pianta, porte,
      cortili), sentilo con Phil.
    - **Fatto il 17 dicembre** (ramo `villette-cantina`): il colpo della cantina. Le casette sono aperte e arredate
      coi modelli di fred (`world/apartments/villa.ts`), con la famiglia che si sveglia a catena, la finestrella, la
      botola, la stufa, il televisore e il cane (`game/villas.ts`). In `world/city/` solo due righe: `city.ts`
      chiama `buildVilla` per le casette e `terrain.ts` scava la terra sotto la casa per la cantina. Restano la festa
      (`villette-festa`) e il cortile con la macchina (`villette-cortile`).
    - **Fatto il 17 dicembre** (ramo `villette-festa`): la festa di nozze (`game/party.ts`), una notte su quattro in
      una delle quattro villette sulla strada sterrata, col tendone sul prato davanti al cancello. Resta il cortile
      con la macchina (`villette-cortile`).
    - **Fatto in parte il 18 dicembre** (ramo `villette-cortile`): davanti al capanno il motocoltivatore e una
      damigiana, che si prendono con la casa chiusa. Restano il lucchetto del cancello, la moto col sidecar da guidare
      via e il nonno di guardia nel capanno (vedi `docs/design.md`, colpo 3).
    - **Fatto il 18 dicembre** (ramo `villette-cancello`): il cancello col lucchetto (`game/villaGates.ts`), si taglia
      con le pinze o dallo Scassinatore e resta aperto per tutti.
    - **Fatto il 18 dicembre** (ramo `villette-nonno`): il nonno di guardia che dorme nel capanno, a volte con la
      doppietta (`game/shedGuards.ts`).
    - **Fatto il 18 dicembre** (ramo `villette-fari`): L accende e spegne i fari della macchina; i fari accesi sulle
      finestre di una villetta svegliano il padre.
    - **Fatto il 18 dicembre** (ramo `villette-sidecar`): la moto col sidecar da guidare via e vendere alla base
      (`vehicles/sidecar.ts`). Con questo il colpo 3 è tutto nel gioco.

## Subito: sistemare le villette (17 dicembre, da Phil)

20. **Le villette del colpo dalla cantina, da sistemare** [Phil, 17 dicembre] (ramo `villette-sistemate`), prima della
    festa e del cortile. Phil le ha provate:
    - **Arredate male.** L'arredo dentro la casetta (`client/src/world/apartments/villa.ts`) va rifatto bene: mobili
      al loro posto e contro i muri giusti, niente che si compenetra o blocca i passaggi, stanze che si capisce cosa
      sono (cucina, camera, la stanza della stufa, il soggiorno col televisore), come le piante degli appartamenti.
      Prima del commit `npm run piante`.
    - **Il cane sul retro è immortale e ha un modello suo.** Deve essere **lo stesso cane degli appartamenti**: stesso
      modello (`assetMesh('cane', …)`, non `cane-cortile`) e stesso comportamento, cioè la trappola `cane` di
      `client/src/items/traps.ts` (si colpisce, si stende, muore, diventa ragdoll, il Forte lo prende in braccio, Fred
      lo calma, si investe). Della villetta resta solo la catena: abbaia e morde nel suo cerchio. Lo stato (vivo,
      steso, morto) lo decide il server, uguale per tutti.
    - **Poco bottino.** Una famiglia di 3–6 persone ha più roba di un appartamento: più cose da rubare in casa e in
      cantina (`rollApartment`/`rollFamily` in `shared/src/items.ts`, deterministico), con i nascondigli dei soldi del
      design (materasso della nonna, stufa, scatola dei bottoni, dietro l'icona) e la roba della cantina (damigiane,
      conserve, salame).
      **Fatto il 17 dicembre** (ramo `villette-sistemate`): arredo rifatto, il cane in cortile è la trappola `cane`
      alla catena, più roba in casa e in cantina coi quattro nascondigli dei soldi.

21. **La festa di nozze, da sistemare** [Phil, 17 dicembre] (ramo `villette-festa-sistemata`). Phil l'ha provata
    (`client/src/game/party.ts`):
    - **Animazioni banali.** Invitati, banda, sposi e padrini si muovono poco e tutti uguali. Servono gesti diversi:
      chi brinda, chi mangia, chi chiacchiera in gruppo, chi fuma in disparte, la banda che suona davvero, gli
      ubriachi che barcollano, la hora con il cerchio che gira e si stringe. Movimenti uguali per tutti (dal seme e
      dall'ora della notte, non `Math.random`).
    - **Sono antiproiettile.** Alla festa nessuno si colpisce: invitati, sposi, padrini e banda devono prendere i colpi
      come gli altri abitanti (stesi, morti, ragdoll), e uno sparo deve far scoppiare il caos (urla, fuggi fuggi, chi
      reagisce).
    - **Il regalo non si può prendere di nascosto.** C'è sempre qualcuno accanto al cuscino delle buste, quindi l'unico
      modo è la rissa. Ci deve essere una vera occasione: il padrino che si allontana a ballare la hora, il brindisi
      dove tutti guardano gli sposi, chi va in casa a prendere altro vino, un buco nei turni di guardia. Momenti che si
      possono vedere e aspettare, uguali per tutti.
    - **Fatto il 18 dicembre** (ramo `villette-festa-sistemata`): gesti diversi per ognuno, la hora che gira e si
      stringe, invitati che si colpiscono (morti, ragdoll, caos), il brindisi e la hora dei padrini per prendere il
      regalo di nascosto. Vedi `docs/design.md`, «Sistemata il 18 dicembre».

22. **Il cane della villetta, ancora da sistemare** [Phil, 17 dicembre, dopo la PR 163] (ramo `villette-cane`). Phil
    ha provato: **adesso il cane è dentro la villetta**. Deve essere così:
    - **solo fuori**, in cortile alla catena davanti alla cuccia: mai in casa, né all'inizio né dopo (il cane della
      trappola `cane` degli appartamenti si mette nel punto `dog` della casa: nella villetta quel punto va in cortile,
      o il cane non va nelle trappole di dentro);
    - **non immortale**: Phil ha provato dopo la PR 163 e **il cane fuori è ancora immortale**. Deve colpirsi,
      stendersi, morire e diventare ragdoll come i cani degli appartamenti: provalo sparandogli e colpendolo, fuori
      alla catena;
    - **il modello vecchio**, quello dei cani degli appartamenti (`assetMesh('cane', …)`), non `cane-cortile`.
      Prova da dentro e da fuori, e con due schede: il cane dev'essere nello stesso posto e nello stesso stato per tutti.
    - **Fatto il 18 dicembre** (ramo `villette-cane`): era già così dalla PR 163, che forse non era ancora online quando
      Phil ha provato (prima c'erano proprio un cane della trappola in casa e un `cane-cortile` immortale fuori). Provato
      di nuovo nel gioco: i sei cani delle villette sono tutti in cortile (x < −4, fra la cuccia e il capanno), col
      modello `cane`; un colpo di pistola lo stende morto e fa da ragdoll fuori dal muro; nella seconda scheda il cane
      morto è nello stesso punto (10 cm) e quelli vivi girano alla catena con lo stesso orologio.

23. **Villette: la roba grossa della cantina non esce, e sono tutte uguali** [Phil, 17 dicembre] (ramo
    `villette-varie`).
    - **La roba da trascinare in cantina resta in cantina.** Damigiane e le altre cose grosse che si prendono con
      le mani (grab) non si riescono a portare fuori: dalla finestrella non passano, e la botola o la scala per la
      cucina non le lascia salire. Ci deve essere una strada vera per portarle fuori, per esempio su per la botola
      fino alla porta di casa (che si apre col chiavistello), o una porta della cantina che dà sul cortile. Provalo
      portando una damigiana dalla cantina fino al baule della macchina.
    - **Tutte le villette sono uguali dentro.** Le sei villette devono avere **piante e arredi diversi**: stanze in
      posti diversi, una con la soffitta abitata, una con la cucina grande, una più povera e una più ricca, la cantina
      in un altro punto, nascondigli dei soldi in posti diversi. Almeno tre piante, scelte per casa in modo
      deterministico, come le piante degli appartamenti. Prima del commit `npm run piante`.
    - **Fatto il 18 dicembre** (ramo `villette-varie`): la damigiana sale dalla botola con chi la tiene e il
      chiavistello si tira con la roba in mano; quattro piante (solita, ricca, povera, rovesciata) scelte dal numero del
      palazzo, con mobili e roba diversi. Vedi `docs/design.md`, «Diverse dentro». **Resta:** soffitta abitata, cucina
      grande e cantina altrove vogliono una casetta nuova di fred; il giro completo fino al baule non l'ho potuto
      provare fino in fondo (la pagina di prova andava a 1 fotogramma al secondo e la damigiana scivolava di mano alle
      porte): da provare a mano.
    - **Sistemato il 18 dicembre** (ramo `villette-damigiana`): la roba trascinata che resta incastrata nello stipite
      mentre chi la tiene è già passato (indietro più di 1,4 m, e fra gli occhi e la mano non c'è un muro) si sfila e
      torna in mano, invece di cadere a 3 m (`items/grab.ts`). Provato: la damigiana dalla cantina, su dalla botola
      e attraverso le tre porte fino a quella di casa senza cadere (prima cadeva alla prima). Il pezzo fino al baule non l'ho chiuso: trascinandola fa rumore e il padre si
      sveglia e ti stende (è il gioco, ma ferma la prova).
    - **Per le altre cose** (soffitta abitata, cucina grande, cantina altrove) serve una casetta nuova: sono le
      sei villette nuove di Filippo (`docs/filippo.md`), non più le tre casette di fred [deciso da Phil, 21 dicembre].

## Poi: i tre tipi di scala e Navi da rifare (17 dicembre, da Phil)

I modelli delle scale li ha consegnati fred (PR 147–149). Tutti e due toccano `client/src/world/city/`, che è della mappa: prima di
cominciare, senti Phil su cosa cambi lì, così non vi pestate i piedi.

18. **I tre tipi di scala nel gioco** (un ramo per tipo: `scala-portinaia`, `scala-crollata`, `scala-ballatoio`).
    Come si giocano: «Tipi di scala» in `docs/design.md` [deciso da Phil: questi tre]. **Tre palazzi, uno per tipo**
    [Phil, 17 dicembre]: prendi tre condomini aperti che oggi hanno la scala normale a due rampe e dai a ognuno uno dei
    tre tipi; gli altri restano come sono. Non il 19 (chiocciola e ascensore) né l'11 (la base). Un'idea, se ti va: la
    crollata su un palazzo alto (il 18, nove piani: sopra la barricata le case ricche), la portinaia su un altro alto
    (il 10), il ballatoio su uno basso da cinque piani (il 16). Il tipo sta nella pianta (`pianta.json`), fisso. I
    modelli:
    - **la portinaia**: `guardiola-portinaia` e `portinaia` (`catalog/citta/scalaPortinaia.ts`). Dorme e si sveglia a
      turni, se ti vede chiama la milizia dal telefono della guardiola;
    - **la scala crollata**: `rampa-crollata`, `barricata-rottami`, `cartello-pericolo` (`scalaCrollata.ts`). Si passa
      solo se il Forte sfonda la barricata o da fuori per i balconi; la milizia non sale finché la barricata è in piedi;
    - **il ballatoio**: `ballatoio`, `scala-esterna`, `facciata-ballatoio` (`scalaBallatoio.ts`). Le porte si vedono
      dalla strada, si scappa saltando giù, la roba si cala in strada.
      Turni, sfondare la barricata e chi ti vede: deterministici o decisi dal server, uguali per tutti. Prima del commit
      `npm run piante`.
    - **Fatta la portinaia il 18 dicembre** (ramo `scala-portinaia`), al palazzo 10: guardiola, turni, chi vede, la
      chiamata alla milizia (`game/porters.ts`). Restano la crollata e il ballatoio.
    - **La portinaia si colpisce dal 18 dicembre** (ramo `portinaia-colpita`): un colpo d'arma la stende (ragdoll,
      corpo dal server); a terra non vede e non chiama, e se stava chiamando la milizia non arriva. Dal vetro no (è
      solido nel modello di fred): dalla porta della guardiola.
    - **Sistemato il 18 dicembre** (ramo `portinaia-androne`): entrare senza farsi vedere era impossibile (ti vedeva
      dalla strada dal portone aperto, e non si capiva quando dormiva). Ora vede solo dentro l'androne e russa quando
      sonnecchia.
    - **Fatta la crollata il 18 dicembre** (ramo `scala-crollata`), al palazzo 18: rampa crollata, barricata che sfonda
      il Forte, macerie a mani vuote, milizia ferma, case più ricche sopra (`game/barricades.ts`). Resta il ballatoio.
    - **Fatto il ballatoio il 18 dicembre** (ramo `scala-ballatoio`), al palazzo 16: nicchie aperte sul ballatoio,
      scala esterna, salto giù e roba calata in strada (`game/galleries.ts`). Non usata la facciata gialla di fred
      (servirebbero case con la porta sulla facciata). Con questo il lavoro 18 è finito.
19. **Navi: rifare il design, è una città e non navi** [Phil, 17 dicembre] (ramo `navi-design-2`). Il design
    di prima («Navi, la città sull'acqua» in `docs/design.md`) è **bocciato**: «Navi» era solo il **nome** della città,
    non vuol dire che sia fatta di navi. Navi è una cittadina moldava inventata, sulla terraferma, di là dal fiume, con
    **qualcosa che la renda unica e diversa** dal nostro quartiere di blocchi (un'idea forte che cambi come si gioca
    lì, non solo palazzi di un altro colore), come chiedeva il punto 12. Resta deciso **il ponte** sempre alzato che
    si abbassa le notti in cui la banda paga lo Zio Tolea (quella parte del design vale ancora). Rifai: com'è fatta,
    chi ci abita, cosa si ruba, la pianta di massima e la lista dei modelli per fred. **Navi ha un porto con navi
    rapinabili** [deciso da Phil, 17 dicembre]: al molo sul fiume ci sono navi ormeggiate su cui si sale e si ruba
    (cabine, stiva, ponte, chi fa la guardia a bordo). Per quelle ci sono già i modelli di fred
    (`client/src/assets/catalog/citta/navi.ts`), e del vecchio design si possono riprendere le idee di bordo. Gioco
    originale:
    niente nomi, luoghi o idee presi da giochi esistenti. Il codice viene dopo il design, e tocca
    `client/src/world/city/`: sentilo con Phil.
    **Fatto il 17 dicembre** (ramo `navi-design-2`): «Navi, la città dei turni» in `docs/design.md`: la città vive coi
    turni della fabbrica del cognac, e le case si svuotano e si riempiono con la sirena; il porto con le navi di fred;
    pianta di massima e modelli nella lista di fred.

## Prossimo: la milizia, percorsi, armadi e arresto in macchina (17 dicembre, da Phil)

Tre lavori sulla milizia (`client/src/npc/militia.ts`, `patrol.ts`, `sightCone.ts`; arresti e chiamate li decide il
server). Come funziona oggi: «Milizia più sveglia» in `docs/design.md`. Un ramo e una pull request per punto, e
quello che decidi nei dettagli lo segni lì.

13. **Rifare come le guardie seguono i percorsi** (ramo `milizia-percorsi`). Oggi gli agenti si incastrano, tagliano
    gli angoli, girano a vuoto. Vanno rifatti i percorsi a piedi e in macchina, perché: vadano dritti al punto
    lungo strade, scale e appartamenti senza piantarsi nei muri o negli spigoli; non si blocchino uno contro l'altro
    o contro la roba per terra; quando ti inseguono tengano il passo e prendano le scale e le porte giuste.
    **Anche dentro gli edifici** [Phil]: su per le scale, sui pianerottoli, attraverso le porte degli appartamenti e
    da una stanza all'altra, senza perderti appena giri un angolo o cambi piano. Attenzione:
    `client/src/world/nav.ts` è della mappa (vedi in cima), se va cambiato sentilo con Phil.
    **Fatto il 17 dicembre** (ramo `milizia-percorsi`): gli agenti a piedi passano attraverso colleghi e volanti
    (prima si incastravano lì); provati l'inseguimento su per le scale e dentro casa. `nav.ts` non è cambiato.
14. **Nell'armadio non ti vedono** [deciso da Phil] (ramo `milizia-armadi`). Gli armadi in cui nascondersi ci sono
    già negli appartamenti (`hide` in `client/src/world/apartments/apartment.ts`). Se sei dentro, la milizia (e gli
    abitanti) **non ti vede**, **a meno che non ti abbia visto entrarci**: in quel caso viene ad aprire l'armadio e ti
    arresta. Da decidere: per quanto tempo «ricorda» di averti visto entrare, cosa fa se sente rumore vicino
    all'armadio, se più gente nello stesso armadio vale.
    **Fatto il 17 dicembre** (ramo `milizia-armadi`): chi ti ha visto entrare se lo ricorda 45 s, apre l'armadio e
    arresta anche gli altri che ci sono dentro; il rumore non c'entra (dentro non se ne fa).
15. **Arresto in macchina con la barra** [deciso da Phil] (ramo `milizia-barra`). Oggi basta stare fermi accanto a
    loro 2 secondi. Al suo posto: quando la milizia ti insegue in macchina, a schermo c'è una **barra dell'arresto**
    che si riempie se il fuoristrada ti sta di fianco (o ti chiude) e tu sei fermo o vai piano; quando è piena
    arrestano tutti quelli in macchina. Se riparti e acceleri la barra si svuota. Da decidere: velocità sotto cui si
    riempie, quanto ci mette, quanto vicino devono stare, se due fuoristrada la riempiono più in fretta. La barra
    deve essere uguale per tutti (la decide il server o il capo, non ogni client per conto suo); testi in due lingue.
    **Fatto il 17 dicembre** (ramo `milizia-barra`): entro 7 m e sotto i 4 m/s, piena in 3 s (+60% per ogni volante
    in più), si svuota in 1,5 s ripartendo; la tiene il capo e passa negli snapshot della milizia.

16. **Ragdoll che urtano sé stesse** [Phil, 17 dicembre] (ramo `ragdoll-corpo`). Oggi il corpo non influenza sé
    stesso: braccia, gambe e testa passano attraverso il busto e fra loro, perché in
    `client/src/characters/ragdoll.ts` i pezzi stanno in un gruppo che urta il mondo ma non sé stesso (`GROUPS`,
    «urtano il mondo ma non fra loro»). Vanno fatti urtare fra loro, tranne i pezzi attaccati dallo stesso giunto
    (busto-braccio, braccio-avambraccio…), che altrimenti tremano o esplodono; e i giunti con limiti veri (gomito e
    ginocchio che piegano da una parte sola, collo e spalle che non girano a 360°). Da tenere: la caduta deve
    restare uguale su ogni schermo (spinta e giro decisi da chi colpisce, `landed` per allinearsi), e
    `HELD` (in braccio al Forte non urta chi lo porta). Vale per persone e cani.
    **Fatto il 17 dicembre** (ramo `ragdoll-corpo`): i pezzi si urtano fra loro (non quelli dello stesso giunto) e i
    giunti hanno i limiti per asse; braccia e gambe sono un pezzo solo, quindi gomiti e ginocchia non ci sono.

## Prima: abitanti armati, rari (15 dicembre, da Phil)

I randagi investiti (8) e i trofei (9) sono uniti in `main`. Il prossimo, su un ramo suo (`abitanti-armati`):

10. **Ogni tanto chi abita la casa ha un'arma, e ti spara.** Molto raro: la sorpresa che non ti aspetti, non una cosa di
    tutte le notti.
    - **Chi e quanto spesso:** lo decide `rollApartment` in `shared/src/items.ts`, accanto a `resident` e `awake`
      (per esempio un campo `armed`). Deterministico, col suo `rnd()`, niente `Math.random`, così tutti vedono lo
      stesso abitante armato. Il numero lo proponi tu a Phil: per partire, più o meno una casa abitata su 60–80, un po'
      di più nelle case ricche e coi gradi alti della banda.
    - **Che arma:** una vecchia pistola o un fucile da caccia, un modello nuovo nel catalogo
      (`client/src/assets/catalog/`), in mano al posto della scopa o della bottiglia (`npc/residents.ts`, dove le
      mettono in mano).
    - **Come si comporta** (`client/src/npc/residents.ts`, che oggi fa nonna, nonno e ubriaco): sveglio, ti punta e
      **si vede che prende la mira** per un attimo (un secondo o più, con una frase sua nelle due lingue), così chi è
      sveglio fa in tempo a buttarsi dietro un mobile, scappare o puntargli contro la sua arma. Poi spara.
    - **Il colpo uccide:** chi è preso è fuori per la notte, **morto** come chi salta su una mina (`takeOut(id, by,
true)` in `server/src/room.ts`, con funerale). Lo decide il **server**: il client che simula l'abitante dice chi
      ha preso (come `whack` per la scopa del nonno), il server controlla che l'abitante sia armato, sveglio e vicino, e
      poi lo toglie di gioco. Effetti dello sparo da `client/src/combat/gunfx.ts`.
    - **Rumore:** lo sparo fa salire l'allarme e sveglia la casa e il pianerottolo, come gli spari della banda.
    - **Si ferma** come gli altri abitanti: steso, legato, o tenuto sotto tiro. Steso, l'arma gli cade e si può
      rubare.
    - **Uguale per tutti:** chi è armato, dove mira e chi colpisce passano dal server; niente cose tirate a caso solo
      da un client.
    - **Design:** segnalo in `docs/design.md` come [proposta], con la rarità che scegli.
    - **Prova:** due schede, con una casa dove l'abitante è armato (fallo uscire apposta in locale per provare, poi
      togli il trucco): l'altra scheda vede la mira e lo sparo nello stesso momento, e chi è preso finisce morto con
      il funerale nel riassunto della notte.

## Fatto: i cani si investono (15 dicembre, da Phil)

Sputnik, vodka, controller, hardbass e acquario (qui sotto, da 1 a 7) sono tutti uniti in `main`. Il prossimo, su un
ramo suo (`cani-investiti`):

8. **I randagi si possono investire, e volano via.** Oggi la macchina della banda butta a terra i passanti e la milizia,
   ma ai cani randagi passa attraverso. Se li prendi in corsa devono essere **sparati via**: un bel volo nella
   direzione della macchina, più lungo e più alto di quello dei passanti (sono leggeri), poi ragdoll a terra.
   - **Come vanno a terra i passanti, da copiare:** chi guida controlla in `client/src/main.ts` (giro su
     `life.standing()` con `lifeCar.hit(w.feet)`) e manda `{ t: 'walker', i, push }`; il server lo rimanda a tutti
     (`walker` in `server/src/room.ts`, solo se chi lo manda è al volante) e ogni client fa `street.runOver` in
     `client/src/npc/streetBodies.ts`, che mette il ragdoll e lo rialza dopo `RUN_OVER` secondi.
   - **I randagi:** stanno in `client/src/npc/life.ts` (`strays()` quelli in piedi, `fellStray` e `raiseStray`), e
     `streetBodies.ts` sa già metterli a terra quando gli spari (`bodyKey('randagio', …)`, ragdoll del cane).
   - **Da fare:** lo stesso giro per `life.strays()`, con una spinta più forte (per esempio la velocità della
     macchina per 1,5 e in alto 4–6); un messaggio nuovo in `shared/src/index.ts` (o `walker` con il tipo, se viene
     più semplice), la rotta in `room.ts` con lo stesso controllo del volante, e in `streetBodies.ts` un `runOver`
     per i randagi. Un guaito e il botto (`sfx.crash`), `car.bump` più leggero che per una persona.
   - **Uguale per tutti:** il volo lo decide chi guida e passa dal server, come per i passanti: niente `Math.random`
     per la spinta. Di notte il botto fa rumore come gli altri investimenti.
   - I cani da guardia nelle case (`client/src/items/traps.ts`) non c'entrano: in macchina lì non si entra.
   - **Prova:** due schede, una guida e investe un randagio; l'altra lo vede volare nello stesso posto e ricadere.

## Fatto: la bacheca dei trofei e gli achievement (15 dicembre, da Phil)

Su un ramo suo (`trofei`), quando i randagi investiti (8) sono uniti.

9. **Achievement della banda, e la bacheca dei trofei nel garage.**
   - **Uno sblocca, sbloccano tutti.** Gli achievement sono della banda, non del giocatore: stanno nella banda
     (`GangState` in `shared/src/index.ts`, per esempio `trophies?: Record<TrophyId, number>` con l'ora in cui è
     arrivato) e restano fra le notti. Il reset della banda li porta via? Chiedilo a Phil.
   - **Li decide il server.** Ogni cosa da contare (`server/src/room.ts`: colpi, investimenti, arresti, vendite,
     acquisti) la conta il server, mai il client; quando una soglia è passata manda a tutti un messaggio nuovo (per
     esempio `{ t: 'trophy', id, by }`) e lo salva nella banda. I numeri che valgono «in una notte» si azzerano a
     ogni notte (come `alarm`); quelli «in tutto» stanno nella banda.
   - **Quando arriva:** a tutti, in basso a destra, un cartellino con **icona e nome** (e sotto, piccolo, chi l'ha
     sbloccato) che entra, resta qualche secondo ed esce; un **suono** suo (sintetizzato in `client/src/audio/sfx.ts`,
     come gli altri). Se ne arrivano due insieme, uno dopo l'altro.
   - **La bacheca:** un modello nuovo nel garage (`client/src/assets/catalog/`, mettila dove c'è posto in
     `client/src/world/garage/`), un pannello di sughero o una vetrinetta con le coppe. Di giorno, E guardandola: la
     lista di tutti gli achievement, quelli presi con icona, nome, data e chi; quelli da prendere in grigio, col nome
     e una riga su come si prendono. Sulla bacheca, per ogni achievement preso, una coppa o una medaglia che si vede.
   - **Icone:** una per achievement, disegnata (anche a quadretti come le scritte dello Sputnik), niente marchi o icone
     prese da altri giochi.
   - **Testi:** nome e descrizione nelle due lingue (`L('…', '…')`). I nomi scelti da Phil sono in inglese: in italiano
     restano uguali, la descrizione si traduce.

   **Quelli decisi da Phil:**

   | Nome                                     | Come si prende                                                               |
   | ---------------------------------------- | ---------------------------------------------------------------------------- |
   | «Grandma I need to sell your television» | rubare il televisore in una casa dove abita la nonna                         |
   | «Grandpa will be back in 30 seconds»     | uccidere il nonno con la doppietta                                           |
   | «What happen to dog man?»                | sparare a 10 cani (randagi o da guardia, in tutto)                           |
   | «See the shoes, now see the money»       | comprare un paio di scarpe al negozio di vestiti                             |
   | lancio della nonna (nome da proporre)    | il Forte lancia la nonna da un balcone                                       |
   | Sputnik (nome da proporre)               | comprare qualcosa allo Sputnik                                               |
   | vestiti (nome da proporre)               | comprare un vestito qualsiasi da Franciscu                                   |
   | pirata della strada (nome da proporre)   | investire almeno 10 persone (in tutto)                                       |
   | «uno scappa» (nome da proporre)          | chiudere una notte con un solo membro che scappa e almeno un altro arrestato |
   | soldi in una notte (nomi da proporre)    | tre gradini, per esempio 1000, 5000 e 10000 lei portati a casa in una notte  |
   | acquario (nome da proporre)              | spaccare un acquario in una casa (vedi il lavoro 7)                          |

   **Proposti da Claude [proposta, da far vedere a Phil]:**

   | Nome                      | Come si prende                                                                 |
   | ------------------------- | ------------------------------------------------------------------------------ |
   | «Primo colpo»             | la prima notte che si porta a casa qualcosa                                    |
   | «Pieno come un uovo»      | tutti e cinque nella berlina insieme                                           |
   | «Nessuno ha visto niente» | chiudere una notte con almeno 500 lei rubati senza che l'allarme arrivi a metà |
   | «Mixtape di quartiere»    | mettere una cassetta vostra nell'autoradio                                     |
   | «Termosifone in spalla»   | rubare un termosifone (quando fred li ha fatti)                                |
   | «Cliente affezionato»     | vendere 50 oggetti allo Zio Tolea (in tutto)                                   |

   **Chiesti da Davide (decisi da lui):**

   | Nome                       | Come si prende                                                                         |
   | -------------------------- | -------------------------------------------------------------------------------------- |
   | «Gimme some damn cookies»  | comprare i biscotti allo Sputnik                                                       |
   | «Homerun»                  | lanciare un bambino da un balcone (almeno 3 m più in alto) a 50 m o più in orizzontale |
   | Homerun raro (nome aperto) | lo stesso, con un bambino raro di una culla (qualunque dei rari)                       |

   **Fatto il 15 dicembre** (ramo `trofei`): vedi il diario `docs/diario/2026-12-15-trofei.md`.
   - **Prova:** due schede; una fa la cosa, tutte e due vedono il cartellino e sentono il suono nello stesso momento;
     la bacheca lo mostra a tutti e due, anche dopo aver ricaricato la pagina.

## Fatto il 15 dicembre: Sputnik, vodka, controller, hardbass e acquario (15 dicembre, da Phil)

La mappa nuova è fatta e unita in `main`. Prima il minimarket, sulla tua pull request 21 (ramo
`minimarket-sputnik`), poi la vodka, il controller, la stazione hardbass e l'acquario da spaccare.

1. **Aggiorna il ramo da `main`.** Oggi la pull request non si unisce: nel posto dove l'avevi messo, sul viale a
   (−27, 15,5), ora c'è un'altra cosa. Il vecchio aggancio in `client/src/world/city/city.ts` va rifatto sulla città
   nuova: i negozi stanno in `client/src/world/city/pianta.json` (cerca `"nome": "Alimentari"` per vedere com'è fatto
   un negozio) e si disegnano dai file in `world/city/`.
2. **Mettilo dove vuoi.** Scegli tu il posto sulla mappa nuova, purché sia su una strada e non sopra case, cortili o
   altri negozi. Prima di dire che è fatto, lancia `node scripts/pianta-citta.mjs` (deve dire «nessun problema") e
   `npm run piante`.
3. **Dagli un'utilità.** Oggi alette, acqua e acquamelone si comprano ma non servono a niente. Proponi a Phil cosa
   fanno, per esempio:
   - mangiare e bere rimette in forze (corsa più lunga, ci si rialza prima da una botta);
   - l'acquamelone si regala o si lancia;
   - lo Sputnik compra la roba rubata più piccola, a meno dello Zio Tolea, oppure vende sigarette e pile.

   Scrivi l'idea in `docs/design.md` come [proposta] e falla decidere a Phil prima di scrivere il codice.

Poi, un ramo e una pull request per lavoro:

4. **La vodka da rubare** (ramo `vodka`). Un oggetto nuovo nel bottino, come il cognac: tipo e numeri in
   `shared/src/items.ts` (`ItemKind`, `ITEMS` con forma, prezzo, `size` per le borse, colore e quanto spesso si trova;
   per i mobili dove compare guarda dove sta `'cognac'` più sotto nello stesso file). Il modello lo fai tu in
   `client/src/assets/catalog/oggetti/bottino.ts`, come gli altri oggetti: bottiglia alta di vetro chiaro, tappo
   rosso, etichetta bianca. Niente marchi veri. Si deve vedere in casa, nelle borse e in mano, e lo Zio Tolea la
   deve comprare.
5. **Il controller** (ramo `controller`). Si gioca anche col controller (Gamepad API del browser, niente librerie
   esterne): levetta sinistra per camminare, destra per guardare, grilletti per sparare e prendere. In macchina:
   gas, freno, sterzo e freno a mano. Tasti per E (usare), inventario, accovacciarsi e saltare. I tasti oggi stanno in
   `client/src/characters/player.ts` (camminare), `client/src/vehicles/car.ts` (guida) e `client/src/game/night.ts`
   (tutto il resto): meglio un file nuovo `client/src/ui/gamepad.ts` che legge il controller e lo traduce negli
   stessi comandi, invece di cambiare ogni posto. Va provato anche dentro Discord. Scrivi in `docs/design.md` quali
   tasti hai scelto.
6. **La stazione 3 in hardbass moldavo** (ramo `radio-hardbass`). Oggi la stazione 3 della radio della macchina è
   «Vorbe», uno che parla. Diventa una canzone hardbass originale: cassa dritta veloce (intorno ai 150 bpm), basso
   che rimbalza, synth stridulo e, se vuoi, voce gridata senza parole vere. Niente pezzi o campioni di canzoni
   esistenti. Si fa come la 5: gli strumenti si calcolano nel codice, niente file. Guarda `client/src/audio/ballad.ts`
   (la canzone della 5) e `createRadio` in `client/src/audio/sfx.ts`: la 3 deve andare a tempo per tutti come la 4 e
   la 5 (tabella `SONGS`). Il nome sul quadro sta in `RADIO_NAMES` in `shared/src/index.ts`. Volume uguale alle altre
   stazioni.
7. **L'acquario si spacca** (ramo `acquario-rotto`). Nelle case c'è già l'acquario (modello `acquario` in
   `client/src/assets/catalog/casa/arredi.ts`, messo da `client/src/world/apartments/furnish.ts`). Si deve poter
   rompere, con una botta o uno sparo: il vetro va in pezzi, l'acqua finisce a terra e i pesci restano sul pavimento.
   Non si guadagna niente: fa solo rumore. Di notte il rumore sveglia chi dorme e attira la milizia, come una
   bottiglia rotta (il rumore si manda al server, guarda `makeNoise` e `{ t: 'noise' }` in
   `client/src/game/night.ts`). Che sia rotto lo decide il server e lo devono vedere tutti, anche chi entra dopo:
   come per porte e mobili, niente `Math.random` per cose che gli altri devono vedere uguali. Il modello rotto lo fai
   in `arredi.ts` (una variante dell'acquario).

Come sempre: diario, `npm run controllo`, pull request senza unirla. Il resto di questa pagina, da qui in giù, è la
storia dei lavori A e B: ti serve solo come guida al codice.

Ciao Davide. Tu fai il **codice della mappa nuova**: palazzi che si possono girare, strade curve, stradine, cortili diversi.
I modelli (lampioni, alberi, negozi…) li fa fred. Le scelte di gioco le fa Phil. Cosa vuole Phil dalla mappa è in
[README.md](README.md): leggilo per primo, bastano dieci minuti.

## 1. Preparare il PC (una volta sola)

1. Dai a Phil il tuo nome utente di GitHub e accetta l'invito che ti arriva per email: il progetto è privato.
2. Installa Git, Node e GitHub CLI, poi chiudi e riapri il terminale:

   ```powershell
   winget install Git.Git
   winget install OpenJS.NodeJS.LTS
   winget install GitHub.cli
   ```

3. Entra con il tuo account e scarica il progetto:

   ```powershell
   gh auth login
   gh repo clone ZZombie64/moldavia-simulator
   cd moldavia-simulator
   npm install
   copy .env.example .env
   npm run dev
   ```

   Se PowerShell non lascia partire `npm`, scrivi `npm.cmd` al suo posto.

4. Apri in due schede `http://localhost:5173/?name=Davide&auto=autista&room=prova` e
   `http://localhost:5173/?name=Bo&auto=forte&room=prova`: se vedi il quartiere, sei a posto.

Discord e le sue chiavi non ti servono: la versione vera la accende solo Phil.

## 2. Cosa dire a Claude

Apri la cartella del progetto con Claude Code e, la prima volta, accetta di fidarti della cartella: così parte il controllo
prima di ogni commit. Poi incolla questo:

> Sono Davide. Leggi CLAUDE.md, docs/ARCHITETTURA.md, docs/mappa/README.md, docs/mappa/davide.md e le ultime voci di
> docs/diario. Poi fai il lavoro A di docs/mappa/davide.md, su un ramo nuovo partito da main aggiornato. Alla fine scrivi
> il diario e apri la pull request, senza unirla.

Quando la pull request è unita, apri una chat nuova e incolla lo stesso testo con il lavoro dopo (B, C…).

## 3. I lavori, in ordine

Uno alla volta, **un ramo e una pull request per lavoro**. Il gioco deve funzionare dopo ognuno. La pull request la unisce
Phil. Da A a D la mappa resta quella di oggi; cambia solo con E.

| Lavoro | Cosa                                                | Ramo                | La città deve restare uguale?       |
| ------ | --------------------------------------------------- | ------------------- | ----------------------------------- |
| A      | Palazzi scritti nei dati, con nome e numero         | `palazzi-nei-dati`  | sì, impronta identica               |
| B      | Palazzi che si possono girare                       | `palazzi-girati`    | sì, impronta identica               |
| C      | Asfalto, marciapiedi e lampioni lungo strade storte | `asfalto-curvo`     | a occhio sì, l'impronta può variare |
| D      | La milizia in macchina segue l'asfalto              | `milizia-su-strada` | sì, tranne i percorsi (`paths`)     |
| E      | La pianta nuova: strade, stradine, terreno, cortili | `pianta-nuova`      | no, ma Phil ha già detto sì         |
| F      | Edifici da usare, chiusi, coi loro punti            | `edifici-da-usare`  | no                                  |
| G      | Roba malmessa, una zona alla volta                  | `sporco-<zona>`     | no                                  |

I negozi veri vengono dopo, quando Phil ha deciso cosa vendono.

### Come si controlla che la città sia uguale

```powershell
npx tsx scripts/impronta-citta.ts prima.json
```

Lancialo su `main` appena aggiornato, **prima** di toccare il codice, e di nuovo alla fine con `dopo.json`: stampa una riga di
numeri, e devono essere gli stessi. Dice se sono cambiati forme (`city`), urti (`cols`), percorsi (`paths`), altezze del
terreno (`heights`), luci o mappa di carta (`map`). I due file non vanno nel commit: cancellali.

### A. Palazzi scritti nei dati

Oggi `layout()` in `client/src/world/city/plan.ts` tira a caso 16 palazzi, quattro per cortile, e il numero esce da una formula.
Devono diventare un elenco, come le strade in `ROADS`.

1. Fai stampare a `layout(mulberry32(CITY_SEED))` i 16 palazzi e scrivili in una tabella con **tutte le cifre**: già un
   millimetro cambia l'impronta.
2. A ognuno dai `id` (`a0`, `a1`, `base`…), `num` (quello che oggi dà `buildingNumber`) e `bi`, il numero interno.
3. `bi` smette di essere la posizione nell'elenco. Oggi lo è in `city.ts` (`wings`, `planBuildings`, `isOpen`), `openTonight`,
   `building.ts`, `mapModel.ts` e `scripts/controlla-piante.ts`.

Trappole:

- **I numeri a caso sono una fila sola.** `buildCity` usa lo stesso `rnd` prima per `layout` e poi per strade, palazzi e cortili.
  `layout` ne consuma **30**: se i palazzi non li tirano più, quei 30 vanno buttati lo stesso, se no cambia tutto il resto.
  Provato: con l'elenco al posto del caso e 30 numeri buttati l'impronta è identica.
- **Gli appartamenti si chiamano col numero interno**: `a0-2-L` è «palazzo 0, piano 2, sinistra». Da lì escono bottino,
  pianta di casa, serrature e sigilli salvati. I sei palazzi da svaligiare restano **0, 1, 8, 9, 12, 13**.
- `buildingNumber(bi)` lo usano anche cartelli, mappa e soffiate: deve leggere il `num` dei dati.

### B. Palazzi che si possono girare

Aggiungi `yaw` ai palazzi **chiusi**, in gradi come in [`pianta.json`](../../client/src/world/city/pianta.json): positivo = orario visto dall'alto. In
Three.js è al contrario: `rotation.y = -yaw * Math.PI / 180`. I palazzi che si aprono, la base e i negozi **non si girano mai**.

Strada consigliata: non toccare tutti i conti di `buildBuilding`. Costruisci il palazzo dritto e centrato in zero, dentro un
`BuildContext` che sposta e gira tutto quello che riceve: forme (`StaticBatch.add` prende già una matrice), urti (`phys.box`
prende già una rotazione) e luci. Con `yaw` 0 usa la strada di sempre, così l'impronta non si muove.

Dove si dà per scontato che i palazzi siano dritti:

| File                        | Cosa cambiare                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------ |
| `world/city/city.ts`        | `inBuilding`: portare il punto nel sistema del palazzo prima di confrontarlo                     |
| `world/city/terrain.ts`     | la fascia piana attorno ai palazzi in `createHeight`, e `inside` in `buildTerrain`               |
| `world/nav.ts`, `buildGrid` | un urto girato blocca tutto il rettangolo che lo contiene: bloccare solo le celle dentro davvero |
| `game/mapModel.ts`          | i rettangoli dei palazzi: `rect` ha già l'ultimo parametro per girarli                           |

La funzione che porta un punto nel sistema del palazzo c'è già in `scripts/pianta-citta.mjs` (`local`). Ne serve **una sola**
nel client, usata da tutti.

Prova: gira per finta un palazzo di 30°, guarda che non si passi attraverso gli spigoli, che un milite ci giri attorno senza
fare giri larghi e che la mappa di carta lo disegni giusto. Poi rimettilo dritto e rifai l'impronta.

### C. Asfalto lungo strade storte

`world/city/streets.ts` disegna ancora tre viali dritti (`AXES`). Deve disegnare quello che c'è in `roadNet`
(`world/city/roads.ts`), che sa già tutto:

- `roadNet.lines[i].at(s, lato)`: il punto a `s` metri dall'inizio, spostato di lato (positivo = destra), con la direzione;
- `roadNet.junctions`: gli incroci; `roadNet.stretches(i)`: i tratti fra un incrocio e l'altro;
- `roadNet.fromEdge(x, z)`: quanto manca al marciapiede, negativo se sei sulla strada.

L'asfalto conviene farlo come una striscia unica per strada, non a scatole: in curva resterebbero spicchi vuoti. Agli incroci
storti serve un pezzo suo. Prova con una strada curva messa per finta in `ROADS`, poi toglila. Alla fine `AXES` sparisce.

### D. Milizia sulla strada

In `world/nav.ts`, `drivePath` cerca la via più corta e basta: con le curve taglia sull'erba e in mezzo ai cortili. Fai costare
di più le celle fuori strada (`roadNet.fromEdge > 0`), **solo per le macchine**. Non vietarle: se scappi nel cortile, la milizia
deve poterti seguire. Occhio a «tira la corda» in fondo a `gridPath`, che raddrizza il percorso e rimetterebbe il taglio.

Prova: inseguimento vero in macchina, di notte, anche contromano e in un cortile. Nessuna auto deve incastrarsi.

### E. La pianta nuova

**Fatto** (ramo `pianta-nuova`). Phil ha detto sì alla pianta il 14 dicembre. `pianta.json` è la mappa del gioco. È il
lavoro grosso: si può dividere in più pull request, ma **si uniscono solo quando il quartiere si gira tutto**.

- `HALF` passa da 160 a 190. Strade in `ROADS`, giri delle auto in `TRAFFIC`, palazzi nell'elenco del lavoro A.
- Stradine: si guidano piano e non hanno marciapiede.
- Terreno, cortili (`courtyards.ts`) e panchine, domino e altalena di `npc/life.ts`: ognuno nel suo posto, presi dai `luoghi` della
  pianta. Oggi sono gli stessi quattro volte.
- **Il garage non si muove di un centimetro**: `GARAGE_AT`, `BASE_ZONE` e `CAR_HOME` in `shared` li usa anche il server.

### F e G

Cosa serve a un edificio «usabile» e come si sporca la mappa è in [README.md](README.md). I modelli arrivano da fred: finché
manca quello giusto, usane uno che c'è già o una scatola di plastilina, e segnalo nel diario.

## 4. Quando consegni

1. `npm run format`, `npm run typecheck`, `npm run piante`, `npm run build`.
2. Due schede: stessa città, stesse auto, stessi palazzi aperti.
3. Una voce nel [diario](../diario/README.md): cosa hai fatto, cosa hai provato e **cosa no**.
4. `npm run controllo`, commit, push, pull request verso `main`. Poi avvisa Phil.

## 5. Per non pestarsi i piedi

- **Tuoi:** `client/src/world/city/`, `client/src/world/nav.ts`, `client/src/world/city/pianta.json`.
- **Da avvisare prima:** `npc/militia.ts`, `npc/life.ts`, `game/mapModel.ts` e tutto quello che sta in `shared/`.
- **Di fred, non toccarli:** `blender/`, `client/src/assets/catalog/citta/` e `catalog/veicoli/`.
- Mai lavorare direttamente su `main`, mai `git push --force`.
- Mai `Math.random` per cose che devono vedere tutti uguali: si usa il seme.
- Se una cosa è segnata [aperto] o non è scritta, chiedi a Phil invece di inventarla.
