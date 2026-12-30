# Il porto e le navi

Come si gioca, com'è costruito e dove passa chi. Che il porto ci sia e che si faccia adesso è **[deciso da Phil, 30
dicembre]**; dove non è scritto altro, regole, numeri e percorsi sono **[proposta]**. Riassunto e storia in
`docs/design.md`, «Il porto e le navi».

## In breve

Si paga il ponte (500 lei), si arriva al molo di Navi e si sceglie quanto osare. Quattro colpi, dal più facile al più
difficile, tutti nella stessa notte se si fa in tempo prima delle 4:30:

| Posto                | Chi guarda                             | Come si entra                        | Cosa c'è                                                  |
| -------------------- | -------------------------------------- | ------------------------------------ | --------------------------------------------------------- |
| **Rimorchiatore**    | nessuno, ma si vede dalla chiatta      | passerella, o si salta a bordo       | bussola, timone, vodka o radio in timoneria               |
| **Chiatta**          | il vecchio marinaio, sveglio, che gira | a bordo libera; casetta: lucchetto 1 | in stiva casse di sigarette e vodka; caviale in casetta   |
| **Nave da crociera** | un guardiano in coperta, uno di sotto  | passerella o rete; corridoio: 1      | sedici cabine (roba in nove), bussola e timone in plancia |
| **Torre**            | il capitano, che sonnecchia in ufficio | porta blindata: 2                    | la cassaforte del porto                                   |

La differenza dalle case: qui **chi fa la guardia è sveglio e cammina**. Non si aspetta che si addormenti: si impara il suo
giro. Il battello e il pontone per ora restano chiusi.

## La regola delle guardie

1. **Il giro è fisso** e lo dice l'orologio della notte: uguale per tutti i giocatori, senza messaggi di rete.
2. **Vede davanti a sé**, con un cono: 9 metri in piedi, 3 accucciati, mai attraverso i muri, le casse o la mastra della
   stiva. Se gli si sta dietro non vede.
3. **Sente.** Un rumore forte vicino (corsa sulla lamiera, porta scassinata male, roba che cade) lo ferma: si gira da
   quella parte e guarda per sei secondi, poi riprende il giro da dove l'aveva lasciato. La pausa la tiene il server, così
   il giro resta uguale per tutti.
4. **Se vede qualcuno** corre alla sirena: nove secondi, come la portinaia. In quel tempo lo si può ancora fermare; a terra
   non chiama. Poi la sirena suona, la milizia arriva e la **lancia della guardia accende il faro** e gira davanti alle navi.
   La lancia è solo scena: non vede e non insegue.
5. **Le guardie non sparano e non arrestano:** quello lo fa la milizia.

Sulla lamiera i passi fanno rumore come sulle scale di legno: piano se si va accucciati.

## La pianta

Le navi hanno la prua a nord e il fianco destro al molo. Coordinate del mondo; il molo è a quota 0, l'acqua a −1,2.

```
 NORD  z −235 ┌──────────────┐
              │ torre        │  capitano, cassaforte
       −224   │ [pontone]    │  chiuso
       −214   │ scaletta     │◄─ si risale dall'acqua
              │ ┌──────────┐ │
       −212   │ │ NAVE DA  │ │
         …    │ │ CROCIERA │═╪═ passerella (z −184)
       −162   │ └──────────┘ │
       −159   │ rete         │◄─ si risale
       −142   │ [battello]   │  chiuso
       −126   │ scaletta     │◄─ si risale
       −117   │ rimorchiatore│
       −107   │ scaletta/rete│◄─ si risale
        −92   │ CHIATTA      │═ passerella, o dal bordo
        −76   │ lancia       │  ferma; con l'allarme gira
        −58   ╞══ PONTE ═════╡  giù fino alle 4:30
        −28   │ pontile      │  la barca col motore (z −30)
 SUD          └──────────────┘
      lago ◄── x 300 ──► molo, strada (x 322), magazzini
```

## I percorsi

### Dei ladri

| Da      | A                | Strada A (veloce)                      | Strada B (di nascosto)                                |
| ------- | ---------------- | -------------------------------------- | ----------------------------------------------------- |
| molo    | chiatta          | passerella a metà nave                 | da prua, dietro il telone, mentre lui è a poppa       |
| coperta | stiva            | scaletta di poppa (E), davanti al giro | si cala dal bordo della mastra, a prua, senza scala   |
| molo    | nave da crociera | passerella, la vede chi è in coperta   | rete sul fianco del lago: a nuoto dalla scaletta      |
| coperta | cabine           | porta di poppa, serratura 1            | porta di prua, serratura 1, più lontana dalla scala   |
| coperta | salone e plancia | scala di poppa, poi dentro al salone   | nessuna: chi sale in plancia ha una sola via d'uscita |
| Navi    | quartiere        | ponte, fino alle 4:30                  | barca rubata dal pontile (z −28), a qualunque ora     |

Ogni nave ha **due vie d'uscita**: la passerella e l'acqua. Buttarsi salva la pelle ma fa perdere quello che si ha in mano.

### Delle guardie

Punti nel sistema della nave (x verso prua, z verso il molo); fra parentesi i secondi di sosta.

- **Marinaio della chiatta**, 1 m/s, un giro di poco più di un minuto: poppa, a fumare (14) → fianco del molo → prua
  (8) → fianco del lago → poppa. Passa sul bordo largo 80 cm attorno alla stiva e guarda dentro solo dalle soste.
  Finestra per la stiva: da quando lascia la scaletta a quando arriva a prua e si gira.
- **Guardiano di coperta della crociera**, 1,1 m/s: passerella (12) → fianco del molo → prua (6) → fianco del lago →
  poppa (8) → passerella. Il fianco del lago è scoperto per mezzo giro: è il momento della rete.
- **Guardiano di sotto della crociera**, 0,9 m/s: corridoio avanti e indietro, soste ai due capi (10 e 10). Le cabine sono
  il nascondiglio: ci si infila in una porta e si aspetta che passi.
- **Capitano della torre**: seduto, sonnecchia e si sveglia a turni come la portinaia.

### Della milizia

La milizia di Navi arriva sulla strada del molo e **sale a bordo dalla passerella**, mai dall'acqua. I punti sono nel
grafo di `world/nav.ts`: molo → passerella → coperta → porte → corridoio. In stiva scende dalla scaletta. Chi scappa in
acqua o in barca le scappa facilmente: un inseguimento sull'acqua non c'è.

## La barca rubata

La barca di lamiera col fuoribordo, al pontile a sud del ponte.

- La guida uno, gli altri si siedono: **quattro posti**. Per cinque servono due viaggi, il ponte o una nuotata.
- Porta **quattro oggetti pesanti** sul fondo; quello che si ha addosso resta addosso.
- È lenta (circa 7 m/s) e il motore si sente da lontano.
- Si accosta al **pontile della spiaggetta**, sulla riva del quartiere (z 100): una quarantina di secondi di traversata.
  Quello che resta sulla barca all'alba è perso; la barca torna al suo posto.
- La corrente che di notte ferma chi parte dal quartiere non ferma la barca.

## Il bottino

Le casse pesano e si portano a mano: o si fa la catena fino alla macchina sul molo, o si riempie la barca. Quello che c'è lo
decide il seme della notte, uguale per tutti; i valori stanno in `shared/src/items.ts`.

## Dove sta il codice

| Cosa                                         | File                                         |
| -------------------------------------------- | -------------------------------------------- |
| posti, porte, roba (come municipio e chiesa) | `shared/src/places.ts`                       |
| giri delle guardie, scalette, ponti, barca   | `shared/src/harbour.ts`                      |
| guardie che camminano, vedono, vanno giù     | `client/src/game/porters.ts`                 |
| rumori sentiti, allarme, barca               | `server/src/room/harbour.ts`                 |
| scalette, sirena, lancia col faro            | `client/src/game/harbour.ts`                 |
| porte e cassaforte                           | `client/src/npc/places.ts`                   |
| la barca (mezzo «barca»)                     | `client/src/vehicles/sidecar.ts`, `glide.ts` |
| prove                                        | `server/test/porto.test.ts`                  |
| la milizia a bordo                           | `client/src/world/nav.ts`                    |
| i modelli                                    | `blender/navi/navi.py`                       |

## L'ordine dei lavori (fatti tutti il 30 dicembre)

1. Modelli: la scala della plancia (oggi finisce contro il tetto), la passerella inclinata, le porte che si aprono.
2. Posti, porte e bottino su rimorchiatore, chiatta, crociera e torre.
3. Guardie che camminano: giro, vista, orecchio, sirena.
4. La milizia a bordo e il faro della lancia.
5. La barca rubata e il pontile della spiaggetta.
6. Prove in due: salire, farsi vedere, scappare in acqua, tornare in barca.

## Restano fuori per ora

Battello e pontone da derubare; campana di bordo, oblò e storione da prendere; il cambio della guardia delle due; il motore fuoribordo da rubare; la fabbrica.
