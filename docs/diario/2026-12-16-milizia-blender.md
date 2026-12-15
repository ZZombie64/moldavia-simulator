# 2026-12-16 · milizia-blender · XVII (con Claude)

## Cosa ho fatto

- Il milite rifatto in Blender dal foglio di riferimento che ha mandato XVII (la parte «Props / Equipment» no, come
  chiesto): `blender/persona/milite.py`, esportato in `blender/milite/`.
  - Divisa blu scuro con quattro bottoni d'oro, tasche con le patte, mostrine rosse col filetto d'oro, camicia azzurra e
    cravatta, cinturone con la fibbia e la fondina sul fianco destro, riga rossa sui pantaloni, polsini rossi, stivali.
  - Berretto a piatto largo con la fascia rossa, la visiera nera e la stella d'oro; baffi neri, sopracciglia folte,
    naso grosso.
  - In mano tiene ancora la torcia: di notte il milite fa luce, e il gioco lo usa.
- È una persona come quelle di `persone.py` (stessi perni e misure, usa le sue funzioni): cammina con gambe e braccia
  vere (`gamba-s/d`, `braccio-s/d`) invece dei piedi e delle mani staccati del pupazzo di prima.
- `catalog/persone/persone.ts`: `milite` ora fa `k.model('milite')` coi colori della divisa (`MILITE`); `persona` ha la
  variante `milite`, che serve al ragdoll.
- `npc/militia.ts`: quando va a terra il milite cade come le persone (`{ person: 'milite' }`), con la sua divisa,
  invece del pupazzo in tuta blu.

## Parti di altri che ho toccato

- `npc/militia.ts` (Phil/Davide): solo il colore del ragdoll (`UNIFORM`), il resto uguale.
- `persone.ts`: la funzione `person` (di XVII) prende anche `milite`, come già faceva per Filipp.

## Provato

- In galleria (`/assets.html`) il milite si vede intero e con le misure giuste; i pezzi che il gioco muove ci sono
  (in piedi gambe e braccia, a terra anche busto e testa).
- `npm run typecheck`, `npm run build`, `npm run controllo`.

## Non provato

- Il milite che cammina e cade durante una notte vera (non ho fatto arrivare la milizia in mock).
