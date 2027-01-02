# Il primo caricamento pesa la metà

- **Chi:** Phil, con Claude
- **Ramo:** `caricamento-leggero` (sopra `giro-roba-pesante`)
- **Cosa cambia per chi gioca:** la prima volta si scaricano 19 MB di modelli invece di 40, e il menu è pronto prima: con
  una rete da 20 Mbit, su questo PC, da 32–39 secondi a 23.
- **File toccati:** `client/modelli.ts` (i modelli si comprimono con meshoptimizer), `client/src/assets/modelFiles.ts`,
  `blender.ts`, `pupazzo.ts` (si leggono, e ogni pacco si apre appena arriva), `client/src/main.ts` (la grafica si
  accende e l'orizzonte si disegna mentre si scarica), `server/test/modelli.test.ts` (nuovo), `client/package.json`
  (`meshoptimizer`, solo per la build: c'era già, lo portava Three.js)
- **Lavoro di altri:** nessuno; i `.glb` in `blender/` non cambiano
- **Provato:** tutti i 1175 modelli, triangolo per triangolo (posto, verso, colore, ossa); nel gioco garage, Sputnik e
  strada a confronto con la versione di prima; i tempi a memoria vuota
- **Non provato:** dentro Discord, su Steam Deck e sul telefono. Chi ha già giocato riscarica tutti i modelli una volta
- **Perché non a pezzi:** dimezzando il peso non serve far comparire le cose in ritardo. Quello che resta (circa dieci
  secondi) è costruire il quartiere, ed è sparso su tutto
