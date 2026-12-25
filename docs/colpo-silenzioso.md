# Il colpo, più lungo e più difficile da fare in silenzio

Chiesto da Phil il 24 dicembre 2026: «ripensa bene lo stealth, è troppo facile». **[deciso]** l'ha detto Phil,
**[proposta]** è da confermare. Vale insieme a `docs/colpo-banca.md`: dove dicono cose diverse vince questo. I numeri
stanno in `shared/src/heist.ts` e `server/src/heist.ts`, e sono tutti da tarare giocando.

## Cosa non andava

- Si stendevano tutte le guardie una alla volta, e poi la banca era vuota.
- Un corpo nel sacco spariva dal mondo: nessuno lo vedeva più.
- Una telecamera rotta era una telecamera in meno, gratis.
- Tre piante sole: dopo tre colpi si sapeva dov'era tutto.
- Dopo il quadro dell'allarme restava solo da aspettare il trapano.

## L'idea

**Stendere una guardia costa, evitarla no.** Ogni guardia ha il cercapersone, e la centrale crede a tre risposte sole. Con
cinque, sei o sette guardie in giro si decide _chi_ togliere di mezzo, e le altre si aggirano o si attirano col fischio. Quello che si lascia in giro (corpi, sacchi, telecamere rotte, il trapano) parla da solo.

## Le regole del silenzio

- **Cercapersone** [deciso: 3 al massimo, poi allarme; Phil, 25 dicembre, prima 2]. Suona poco dopo che una guardia è a terra. Si tiene premuto E sul
  corpo per rispondere. Se scade, allarme. Le risposte valgono per tutta la banda, non a testa [proposta]. Al quarto la
  centrale non ci crede più: suona l'allarme, qualunque cosa si faccia.
- **I sacchi si vedono** [deciso], da guardie e telecamere, come i corpi. Il sacco serve a **spostarlo** [proposta]: in
  spalla si va piano e non si porta il trapano. Si posa dove nessuno passa, o si chiude in un **cassone** (tre per banca, uno
  a testa): lì non lo trova nessuno. Un corpo senza sacco resta dov'è.
  A bordo schermo resta scritto quante risposte avanzano e quanto sono sospettose.
- **Le telecamere vedono corpi e sacchi** [deciso]: il ventaglio per terra diventa rosso come quando vede voi.
- **Le telecamere rotte si notano** [deciso]. L'operatore ai monitor vede lo schermo nero dopo qualche secondo e manda
  qualcuno; anche chi passa e la vede va a guardare. La prima mette tutti sul chi vive, la seconda è allarme [proposta].
- **L'operatore** [proposta]: una guardia fissa nella sala monitor. Per spegnere le telecamere bisogna occuparsi di lui o
  attirarlo fuori. Spente dall'Hacker restano spente; dagli altri ripartono dopo due minuti e mezzo.
- **Il trapano e le porte aperte si vedono** [proposta]: chi li trova chiama. La porta corazzata si può riaccostare dietro
  di sé.
- **Le guardie non si arrendono** [deciso: Phil, 25 dicembre]: se vedono un'arma puntata addosso chiamano, e poi sparano. Di
  spalle non se ne accorgono: prenderle da dietro resta.
- **Una guardia presa si vede** [proposta]: se una collega la vede tenuta ferma, chiama.
- **Occhi migliori** [proposta]: vedono più lontano, capiscono prima, si voltano mentre camminano. I giri non sono più un
  anello fisso: ognuna ha la sua zona e sceglie ogni volta la stanza dopo. Staccare l'allarme non spegne più le telecamere.
- **Il sospetto** [proposta]: ogni cosa strana trovata (una telecamera rotta, un telefono che nessuno alza) rende tutti più
  attenti, fino a tre tacche. Si legge a schermo.

## La banca

**Una pianta nuova a ogni colpo** [deciso: più casuale]. Non ci sono più piante scritte a mano: il seme le compone, uguale per
server e giocatori. Più del doppio di prima (34 × 40 metri, sedici stanze). Fuori non cambia niente.

- **Davanti**: atrio e sportelli, sempre al centro. Ai lati quattro stanze sorteggiate.
- **In mezzo**: il corridoio, poi uffici, direzione e due stanze piccole in ordine sorteggiato, col disimpegno in mezzo.
- **Dietro il cancello**: il corridoio di sicurezza, le cassette, la sala conta, l'anticamera e il caveau, anche loro in
  ordine sorteggiato.
- Stanze nuove: sala monitor, locale tecnico, bagni, sala conta, disimpegno, corridoio di sicurezza.
- Mobili, porte in più, telecamere, quadro, leve, biglietti, chiavi e cassoni cambiano posto.
- Il gioco controlla ogni pianta prima di usarla: se a qualcosa non si arriva, ne fa un'altra.

## Il giro, passo per passo

1. **Dentro**, dalla porta davanti o dal retro.
2. **Il cancello a sbarre** [proposta]: con la tessera (ce l'ha il capoguardia, e ce n'è una copia in un cassetto),
   scassinato, o sfondato facendo rumore.
3. **La porta corazzata**, col trapano [deciso, c'era già].
4. **I raggi** nell'anticamera [proposta]: si spengono tirando **due leve** in due stanze diverse entro 45 secondi, da soli si
   fa in tempo. Oppure si passa quando ogni raggio si spegne per un attimo. Toccarli è allarme.
5. **Il caveau**, col trapano. Il codice, che accorcia il lavoro, ora sta su **due mezzi biglietti** [proposta].
6. **L'oro, il samovar**, e le **cassette di sicurezza** [proposta]: sei da forzare, facoltative. Dentro c'è in tutto un carico
   in più a testa; alcune sono vuote. È un extra: non occupa il borsone [deciso: Phil, 24 dicembre].
7. **Fuori**, come prima.

Ogni ostacolo si supera anche da soli e senza il ruolo giusto: ci vuole solo più tempo [deciso].

## Imprevisti [proposta]

Due su tre per ogni colpo, in momenti a caso:

- **Il telefono squilla**: qualcuno deve alzare. Se nessuno risponde una guardia va a vedere, e il sospetto sale.
- **La ronda**: un milite entra dalla porta davanti, fa il giro e se ne va. Non si tiene sotto tiro: ci si nasconde.
- **Va via la luce**: per quaranta secondi telecamere cieche e guardie che vedono meno. È il momento buono.

## Se parte l'allarme

Come prima [deciso]: si può finire lo stesso, ed è più dura. I raggi si spengono, il cancello si apre, i cercapersone non
contano più.

## Modelli nuovi

Cassone, leva, colonnina dei raggi, tessera, cercapersone, armadio elettrico, banco conta. Stanno in `blender/banca/banca.py`
con gli altri.

## Lasciato fuori, per ora

Ostaggi e clienti di notte, un'uscita dal tetto, travestimenti. Da pensare con Phil.
