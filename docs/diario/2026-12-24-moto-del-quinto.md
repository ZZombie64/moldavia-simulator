# La moto del quinto e l'auto a trazione anteriore

**Chi:** Phil (con Claude) · **Ramo:** `moto-del-quinto`

## Cosa cambia per chi gioca

- **In cinque** serve un setup in più: rubare la moto col sidecar. Il quinto carica l'oro nella barchetta e scappa con quella.
- **La moto** è rifatta in Blender e si guida in modo nuovo: accelera, scivola col freno a mano, striscia sui muri, salta il
  ponte, sente salite e discese. Vale anche per quella nel cortile della villetta.
- **L'auto della fuga** ora tira davanti, nel colpo e quando si sblocca. La berlina resta a trazione dietro.
- **Corretto:** i militi dietro le volanti in piazza avevano il mitra ai piedi, dentro l'asfalto, e i loro colpi non arrivavano
  mai. Ora ce l'hanno in mano e fanno male: la piazza è più dura di com'era uscita.

## File toccati

`blender/moto-sidecar/moto.py` (modello), `client/src/vehicles/sidecar.ts` (guida), `client/src/vehicles/car.ts` (trazione),
`shared/src/heist.ts` e `heistJobs.ts` (setup e regole), `server/src/room.ts`, `heist.ts`, `jobs.ts`, `fuga.ts`,
`client/src/heist/*`, la lavagna, `server/test/fuga.test.ts` e `colpo.test.ts`.

## Lavoro di altri

Il vecchio modello della moto in `blender/villette/cortile.py` era di FredXVII: tolto da lì e rifatto a parte. Gli altri modelli
del cortile non sono cambiati.

## Scelte da confermare [proposta]

Sei carichi nella barchetta; 6 secondi per accenderla (3 lo scassinatore); l'oro in moto si perde se la moto non torna; tutti i
numeri della guida.

## Provato

Prove automatiche: furto e consegna, blocco della partenza in cinque, carico, chiodi, blocchi, oro contato e perso. Nel gioco,
con quattro compagni finti: furto, consegna, carico, salto del ponte, lago, blocco leggero, chiodi, caduta dalla sella;
l'auto in curva a gas aperto e chiuso.

## Non provato

Una fuga in cinque con persone vere. Quanto è dura la piazza adesso che i militi colpiscono. I suoni a orecchio.
