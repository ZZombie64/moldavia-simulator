# Il terreno pesa meno

- **Chi:** Phil, con Claude
- **Ramo:** `terreno-leggero`
- **Cosa cambia per chi gioca:** niente da vedere; il gioco fa meno fatica a ogni passo di fisica.
- **File toccati:** `client/src/world/city/terrain.ts`: le lastre piatte che si calpestano si uniscono nei rettangoli più
  grandi possibili, anche sotto i rialzi (lì si cammina sulla rete dei triangoli). Da 948 lastre a 277.
- **Lavoro di altri:** il pezzo delle lastre per righe, scritto per la mappa vecchia, è sostituito.
- **Provato:** quota del suolo misurata dall'alto in 85.556 punti, prima e dopo: uguale (scarto massimo 1 mm). Un passo di
  fisica, misurato senza browser, scende da circa 4,9 a 4,1 ms (due misure per parte). Tipi e compilazione.
- **Non provato:** nel gioco, dentro Discord, su un PC lento.
- **Da sapere:** quasi tutto il resto del peso sono i circa 3700 urti di muri e mobili delle case.
