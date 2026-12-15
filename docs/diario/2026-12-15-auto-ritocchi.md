# Auto, torcia, borse e oggetti: ritocchi chiesti da Phil

- **Chi:** Phil, con Claude
- **Ramo:** `auto-ritocchi`
- **Cosa cambia per chi gioca:**
  - Marmitta: di partenza è la bucata (più rumore, meno spinta e meno giri); quella di serie è il primo acquisto, 300
    lei. Le bande che avevano comprato la bucata adesso hanno la «di serie» (si salvano per id).
  - Molle di serie più morbide e meno barre antirollio: in curva si corica di più (fino a ~11° prima del fine corsa,
    prima 8°) e dondola. Hanno più corsa, così da ferma sta alla stessa altezza e non tocca terra.
  - Officina: vernice nuova 100 lei, togliere il materasso 50 (rimetterlo gratis). Col materasso la macchina prende
    un po' più d'aria (+12%): un filo più lenta.
  - Visuale da fuori (V): dietro la macchina, gira dopo di lei in curva, si allontana un po' con la velocità e non
    entra più nei muri e nei soffitti (si avvicina davanti all'ostacolo). Si vede il proprio pupazzo al volante.
  - Prima persona in macchina: l'altezza degli occhi segue i sobbalzi con un po' di ritardo (al massimo 12 cm sotto
    e 4 sopra, per il tetto).
  - Torcia: in macchina si spegne da sola (F lì gira il finestrino, non la torcia più); di partenza è più fiacca e
    corta (forza 0,55, 13 m), le pile comprate si sentono di più. Spenta in macchina vale anche per la milizia e per
    chi dorme (`torchOn()` in `night.ts`).
  - Borsone a quadri un filo più piccolo (65 × 38 × 28 cm).
  - Oggetti nelle borse grandi quasi come quelli veri (prima 11 cm per casella: un anello era grande come un
    orologio da tavolo) e prezzi ritoccati (`size` e `value` in `shared/src/items.ts`).
  - Lista per XVII: pedoni rifatti e qualcuno in più, anche quelli che dormono, walkman nuovo, molle dietro al posto
    giusto, freno a mano vero nell'abitacolo (`docs/persone-nuove.md`, riga nella tabella di marcia).
- **File toccati:** `shared/src/carParts.ts`, `shared/src/garage.ts`, `server/src/garage.ts`,
  `client/src/garage/workshop.ts`, `client/src/vehicles/car.ts`, `client/src/game/night.ts`,
  `client/src/characters/player.ts`, `shared/src/items.ts`, `client/src/items/inventory.ts`,
  `client/src/assets/catalog/oggetti/borse.ts`, `docs/design.md`, `docs/tabella-di-marcia.md`.
- **Lavoro di altri:** pezzi dell'auto, officina e guida sono di XVII: tenuti com'erano, cambiati solo il pezzo
  di partenza della marmitta, le molle di serie e i prezzi. Le misure delle borse sono di XVII (`borse-piu-piccole`):
  cambiato solo il borsone, su richiesta di Phil.
- **Provato:** typecheck, build a parte; in prova (una scheda): numeri della macchina coi pezzi di serie, la cassa
  vuota non paga vernice e materasso, la macchina guidata resta a 0,68 m da ferma (senza la corsa in più scendeva
  piano fino a 0,43), visuale da fuori dentro il garage.
- **Non provato:** guida vera in strada (i tasti finti non muovono la macchina senza il puntatore bloccato), quanto
  si corica in curva, inventario con gli oggetti nuovi in mano, due schede. «Qualcosa che vola davanti alla
  macchina in aria»: non trovato, né sul ponte né dal posto di guida; da chiedere a Phil dove si vede.
