# Avvio più veloce

- **Chi:** Phil, con Claude
- **Ramo:** `avvio-veloce`
- **Cosa cambia per chi gioca:** la prima volta si scaricano 21 MB di modelli invece di 92, dalla seconda niente. Il
  quartiere si costruisce in 5–6 secondi invece di 24 (misurato su un computer veloce). Mentre si aspetta il menu dice a che
  punto è. Alla vista non cambia niente.
- **File toccati:** `client/modelli.ts` e `client/src/assets/modelFiles.ts` (nuovi: i pacchetti compressi), `blender.ts`,
  `pupazzo.ts`, `vite.config.ts`; `client/public/_headers` (nuovo: il browser tiene i file); `world/batch.ts` (la geometria
  fusa si scrive in un passaggio, con normali e colori in byte e senza uv); `world/navi/collina.ts`, `world/city/roads.ts`,
  `world/city/terrain.ts` (stessi numeri, molti meno conti); `main.ts` (il messaggio); `render/clay.ts` (colori a quattro
  numeri).
- **Lavoro di altri:** il terreno di Navi e le strade: stesse formule, cambia solo quanto lavoro fanno.
- **Provato:** quote di Navi uguali su 299.694 punti, strade uguali su 65.632; foto di quartiere, vigne, garage, banca dentro
  e fuori; galleria degli asset; gioco costruito e in sviluppo.
- **Non provato:** su un computer lento e su una connessione lenta vera.
