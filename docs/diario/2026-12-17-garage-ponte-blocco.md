# 2026-12-17 · garage-ponte-blocco

**Chi:** Phil con Claude

## Cosa ho fatto

Phil: nel garage, attorno alla rampa del ponte, si resta bloccati su qualcosa.

- La causa: la pedana (alta 10 cm) e la rampa del ponte stanno su un corpo cinematico, perché il ponte si alza. Il
  controller di chi cammina sale da solo i gradini bassi solo sui corpi fissi: provato con due gradini uguali da 10 cm
  in strada, quello fisso si scavalca, quello cinematico no. Così ci si piantava al piede della rampa e contro il
  bordo della pedana.
- `garage/carLift.ts`: la stessa pedana e la stessa rampa anche su un corpo fisso a terra. Col ponte tutto giù si
  usano quelle fisse, appena si muove tornano quelle che salgono.

## Parti di altri che ho toccato

- `garage/carLift.ts` (mio, con una riga di fred per le lingue, non toccata).

## Prove

- `npm run typecheck`, `npm run build`: a posto.
- Mock, una scheda: a piedi su per la rampa, sui fianchi e dal retro della pedana (prima ci si fermava ogni volta);
  ponte alzato con la macchina sopra (sale di 1,1 m) e riabbassato; poi la macchina scende dalla rampa ed esce dal
  portone. Nessun errore in console.
- Non provato con due schede.
