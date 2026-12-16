# 2026-12-16 · semafori-lampeggianti · XVII (con Claude)

## Cosa ho fatto

- Il giallo dei semafori lampeggia di notte, dalla lista di fred (`docs/persone-nuove.md`, «La città»).
- `world/city/arredo.ts` (di Phil): i semafori gialli mettono la luce (`luce_giallo` del modello) in un `StaticBatch`
  a parte, `blink`, che `buildStreetFurniture` restituisce. Il semaforo spento e girato resta com'era.
- `world/city/city.ts`: `blink` diventa un gruppo suo; a ogni fotogramma (in `updateMatrixWorld`) è acceso fisso di
  giorno e di notte si accende e si spegne (0,8 s e 0,8 s). Giorno e notte li sa già `setMarketOpen`, che il gioco
  chiama col cambio di fase.

## Parti di altri che ho toccato

- `arredo.ts` (Phil) e `city.ts` (Davide): solo il giallo dei semafori, il resto uguale.

## Provato

- In mock: due semafori gialli; di giorno sempre accesi, con `setMarketOpen(false)` si accendono e si spengono.
- `npm run typecheck`, `npm run build`, `npm run controllo`.

## Non provato

- Una notte vera guardata a occhio.
