# Tabella di marcia

Cosa si fa, in che ordine e chi ci lavora. Le regole del gioco restano in `docs/design.md`; qui c'è solo l'ordine dei
lavori. **[deciso]** confermato da Phil · **[proposta]** da confermare. L'ordine delle tappe è [proposta].

Chi comincia una tappa mette il suo nome e il ramo; chi la finisce la segna fatta nella stessa pull request.

## Adesso, in parallelo

| Lavoro                                                                                                                                                                     | Chi         | File suoi                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| Nuovo modello del personaggio (ramo `pupazzo-in-gioco`), **fatto**                                                                                                         | XVII e Phil | `blender/pupazzo/`, `assets/pupazzo.ts`, `characters/`                                    |
| Garage nuovo (ramo `garage`), **fatto**                                                                                                                                    | Phil        | `garage/`, `world/garage/`, `garage.ts` in `shared` e `server`, `catalog/citta/garage.ts` |
| Auto della banda: modello, pezzi, officina ([istruzioni](auto/README.md))                                                                                                  | XVII        | `catalog/veicoli/`, `garage/workshop.ts`, `garage.ts` in `shared` e `server`              |
| Guida più pesante e molleggiata ([istruzioni](auto/README.md), punto 7), ramo `auto-guida`, **fatto**                                                                      | XVII        | `vehicles/car.ts`: uno per volta                                                          |
| Auto: scassata e materasso (`auto-scocca`); pezzi, officina, Blender (`auto-pezzi`), **fatto**                                                                             | XVII        | `vehicles/car.ts`, `blender/berlina/` e vicini                                            |
| Mappa nuova ([istruzioni](mappa/davide.md)): pianta **fatta**; da fare: negozi veri, roba malmessa zona per zona                                                           | Phil        | `world/city/`, `world/nav.ts`; tocca anche `npc/` e `game/mapModel.ts`                    |
| Mappa nuova: tutti i modelli esterni ([lista](mappa/modelli.md))                                                                                                           | XVII        | `blender/`, `catalog/citta/`                                                              |
| Pedoni rifatti e un paio in più, anche quelli che dormono; walkman nuovo; molle dietro e freno a mano della berlina; vestiti e accessori nuovi ([lista](persone-nuove.md)) | XVII        | `blender/`, `catalog/persone/`, `catalog/oggetti/bottino.ts`                              |
| Sputnik sulla mappa nuova con un'utilità, poi vodka da rubare, controller e stazione 3 in hardbass ([lista](mappa/davide.md))                                              | Davide      | PR 21, `shared/src/items.ts`, `catalog/oggetti/bottino.ts`, `ui/gamepad.ts`               |

**Dove i due lavori si toccano.** Meglio avvisarsi prima di cambiare uno di questi:

- `items/wardrobe.ts`: l'armadio sta nel garage ma mostra il pupazzo e gli mette i vestiti.
- `vehicles/car.ts`: i compagni seduti in macchina usano il pupazzo seduto.
- `characters/ragdoll.ts`: cadute e corpi lanciati contano sui pezzi del pupazzo. Se cambiano pezzi o proporzioni, va
  riprovato.
- Lo Zio Tolea sta nel garage ma è una persona: il modello lo cambia chi rifà il personaggio, il posto chi fa il garage.

## Poi

| #   | Tappa                                                                                                          | Perché qui                                                           | Stato                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1   | **Auto della banda**: scassata o riverniciata, pezzi che si vedono, guida nuova ([istruzioni](auto/README.md)) | il ponte e il pannello ci sono già                                   | [deciso] le categorie; livelli e prezzi: [proposta]                                         |
| 2   | **Mappa nuova**, poi i **negozi in città, di giorno** ([istruzioni](mappa/README.md))                          | dà un motivo per girare di giorno, e i pezzi dell'auto vengono da lì | [deciso] l'idea e la mappa meno simmetrica e la pianta, nel gioco; cosa vende chi: [aperto] |
| 3   | **Debito col boss**: settimana di 5 notti, rata che cresce                                                     | dà uno scopo a ogni notte; oggi i soldi servono solo a comprare      | [deciso] nel design, non c'è nel codice                                                     |
| 4   | **Prova in 5 dentro Discord** e numeri da tarare                                                               | quasi tutti i numeri sono un primo tentativo                         | da fare                                                                                     |
| 5   | **Garage che cresce**: più spazio, lavagna con più soffiate                                                    | dà qualcosa da comprare dopo i primi gradi                           | [deciso] nel design, da fare                                                                |
| 6   | **Mezzi**: slittino o carrello, poi furgone                                                                    | l'officina adesso c'è                                                | [deciso] nel design, c'è solo la berlina                                                    |
| 7   | **Motorino di Fred**: un mezzo suo, lo guida solo chi ha il ruolo Fred                                         | dà a Fred qualcosa che gli altri non hanno                           | [deciso] l'idea; come si ottiene, quanto corre, se porta un passeggero: [aperto]            |
| 8   | **Secondo quartiere** (tier 2) e contatti migliori                                                             | serve un mezzo per arrivarci                                         | [deciso] nel design, da fare                                                                |

## Lavori sul codice

L'elenco e l'ordine stanno in `docs/ARCHITETTURA.md`, «Struttura e dipendenze». In breve: `room.ts`, poi `night.ts`, poi
`militia.ts`, uno per volta e mai mentre qualcuno ci sta lavorando. A parte: far controllare al server velocità e muri,
perché oggi il movimento lo decide il client. Va bene fra amici, non se il gioco si apre ad altri.
