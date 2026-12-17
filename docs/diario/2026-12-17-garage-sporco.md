# 2026-12-17 · garage-sporco

**Chi:** Phil con Claude

## Cosa ho fatto

- Rifatti in Blender (`blender/garage/garage.py`) i manifesti del garage (4 varianti), la ragnatela e l'intonaco
  scrostato: ora sono modelli fissi (`k.model`).
- Lo sporco è a pezzi fatti in Blender: `sporco-chiazza` (terra, olio), `sporco-gomma`, `cartaccia` (mozzicone, giornale,
  palla, bottiglia), `sporco-colatura`, `sporco-macchia` (muffa, umido). `sporco-pavimento`, `sporco-muro` e
  `strisce-officina` restano in codice e li spargono col seme di ogni posto, con `n` che funziona come prima.
- `Kit.include` ha l'opzione `scale` (ingrandisce posizioni e misure dei pezzi); senza, fa come prima.
- **Persian**, il gatto persiano bianco dello Zio Tolea, sul bancone: modello `gatto-persiano` (tag `testa`, `coda`),
  `garage/persian.ts` come dispositivo del garage (E · accarezza Persian), `sfx.purr` per le fusa. Spostato il
  posacenere sul bancone per fargli posto. Segnato in `docs/design.md` (Base).

## Parti di altri che ho toccato

- `client/src/assets/kit.ts` (`include`): aggiunta solo l'opzione `scale`, chi la usa già non cambia.
- `client/src/world/garage/open.ts` (garage di Prigozhin) usa `sporco-pavimento`, `sporco-muro`, `ragnatela`: non l'ho
  toccato, i nomi e `n` restano gli stessi, ma lo sporco lì ora ha l'aspetto nuovo.

## Prove

- `npm run typecheck`, `npm run build`, `npm run piante`: a posto.
- Modalità mock, una scheda: garage con lo sporco nuovo, Persian sul bancone, «E · pet Persian» guardandolo e lo Zio
  Tolea ancora raggiungibile guardando il centro del bancone; premuto E, la testa si muove.
- Non provato: due schede, il garage di Prigozhin, di notte.
