# Tabella di marcia

Cosa si fa, in che ordine e chi ci lavora. Le regole del gioco restano in `docs/design.md`; qui c'è solo l'ordine dei
lavori. **[deciso]** confermato da Phil · **[proposta]** da confermare. L'ordine delle tappe è [proposta].

Chi comincia una tappa mette il suo nome e il ramo; chi la finisce la segna fatta nella stessa pull request.

## A che punto siamo (24 dicembre)

Dal 21 dicembre ci lavora soprattutto Phil. **Fatto**, coi dettagli in `docs/diario/`: personaggi e pedoni rifatti, garage,
auto della banda con pezzi e officina, guida nuova, mappa nuova coi modelli esterni, Sputnik e negozi, Navi aperta e viva, il
colpo in banca, la prima notte guidata, le quattro villette, prati e alberi, le prove automatiche.

**Lasciati fuori da Phil**: rivedere la paga del colpo, e cose da comprare a fine gioco.

**Dove i lavori si toccano.** Se si è in due, meglio avvisarsi prima di cambiare uno di questi:

- `items/wardrobe.ts`: l'armadio sta nel garage ma mostra il pupazzo e gli mette i vestiti.
- `vehicles/car.ts`: i compagni seduti in macchina usano il pupazzo seduto.
- `characters/ragdoll.ts`: cadute e corpi lanciati contano sui pezzi del pupazzo. Se cambiano pezzi o proporzioni, va
  riprovato.
- Lo Zio Tolea sta nel garage ma è una persona: il modello lo cambia chi rifà il personaggio, il posto chi fa il garage.

**Grafica rimasta da finire** [Phil, 25 dicembre: «metti il resto nella todo»]: ville e ritocchi a Navi (a metà), cocci e danni
delle auto (a metà), effetti del colpo in banca, modelli del confine, del porto e dell'ufficio.

## Poi

| #   | Tappa                                                                                                          | Perché qui                                                           | Stato                                                                                                 |
| --- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1   | **Auto della banda**: scassata o riverniciata, pezzi che si vedono, guida nuova ([istruzioni](auto/README.md)) | il ponte e il pannello ci sono già                                   | **fatta**; livelli e prezzi: [proposta]                                                               |
| 2   | **Mappa nuova**, poi i **negozi in città, di giorno** ([istruzioni](mappa/README.md))                          | dà un motivo per girare di giorno, e i pezzi dell'auto vengono da lì | **fatta**, con Navi e i negozi; cosa vende chi: [proposta]                                            |
| 3   | **Prova in 5 dentro Discord** e numeri da tarare                                                               | quasi tutti i numeri sono un primo tentativo                         | da fare                                                                                               |
| 4   | **Garage che cresce**: più spazio, lavagna con più soffiate                                                    | dà qualcosa da comprare dopo i primi gradi                           | [deciso] nel design, da fare                                                                          |
| 5   | **Mezzi**: slittino o carrello, poi furgone                                                                    | l'officina adesso c'è                                                | [deciso] nel design, c'è solo la berlina                                                              |
| 6   | **Motorino di Fred**: un mezzo suo, lo guida solo chi ha il ruolo Fred                                         | dà a Fred qualcosa che gli altri non hanno                           | nel gioco dal 15 dicembre (veloce, solo Fred, cade e striscia); come si ottiene, passeggero: [aperto] |
| 7   | **Secondo quartiere** (tier 2) e contatti migliori                                                             | serve un mezzo per arrivarci                                         | [deciso] nel design, da fare                                                                          |

## Lavori sul codice

L'elenco e l'ordine stanno in `docs/ARCHITETTURA.md`, «Struttura e dipendenze». In breve: `night.ts` è cominciato (24 dicembre), poi `room.ts` e
`militia.ts`, uno per volta e mai mentre qualcuno ci sta lavorando. A parte: far controllare al server velocità e muri,
perché oggi il movimento lo decide il client. Va bene fra amici, non se il gioco si apre ad altri.
