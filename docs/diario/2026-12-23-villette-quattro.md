# Le quattro villette mancanti

**Chi:** Phil (con Claude) · **Ramo:** `villette-quattro`

## Cosa cambia per chi gioca

- Quattro case nuove: il **funzionario** (141 e Navi V4), il **vignaiolo** (139 e Navi V2), la **casa da finire** (138), il
  **meccanico** (136). Come sempre se ne aprono due per notte nel quartiere e due a Navi.
- Dal funzionario il muro si scavalca da una scala lasciata dietro; il garage con la berlina nera si scassina; la
  combinazione della cassaforte è dietro il calendario in cucina, e chi la sa la apre con qualunque ruolo.
- Il vignaiolo dorme nella sua cantina, fra le botti e il vino buono: ogni tanto si sveglia.
- Nella casa da finire si entra dal ponteggio, dal primo piano ancora aperto.
- Dal meccanico c'è l'officina, con un motore da portare via in due mani.
- Roba nuova: batteria 60, cassetta di vino buono 150, generatore 280, motore 340.

## File toccati

- `blender/villette/`: `nuove.py`, `annessi.py` (nuovi), `case.py`, `casa.py`, e i modelli generati
- `shared/src/annexes.ts` (nuovo), `items.ts`, `places.ts`, `index.ts`; `server/src/room.ts`
- `client/src/game/annexes.ts` (nuovo), `villas.ts`, `villaGates.ts`, `porters.ts`, `night.ts`
- `client/src/world/apartments/villa.ts`, `world/city/terrain.ts`, `courtyards.ts`, `world/navi/citta.ts`
- `client/src/assets/catalog/`, `client/src/items/grab.ts`, `scripts/controlla-piante.ts`

## Scelte da confermare [proposta]

- Quale casa sta dove, i prezzi, le serrature (garage buona, le altre normali), i 2,5 s con la combinazione.
- Dentro, le case nuove usano le stanze delle tre che c'erano.
- Sotto le rimesse il prato è spianato, se no la porta restava su un gradino di quasi un metro.
- Non fatti: il cane sciolto, la luce alle 5 dal meccanico, l'asse che cede, la berlina da guidare.

## Provato

- `npm run piante` su tutte e undici le villette, e i controlli di sempre.
- Nel gioco, da solo: le rimesse scassinate, a piedi fino in fondo in garage, cantina e officina; ogni oggetto si riesce a
  puntare; ponteggio e muro nei due sensi; cassaforte col Forte (prima no, dopo il calendario sì); il vignaiolo che si
  sveglia e chiama.

## Non provato

- In due o più giocatori. Il motore e il generatore portati fino al furgone.
