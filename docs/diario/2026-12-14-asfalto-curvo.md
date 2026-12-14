# Asfalto, marciapiedi e lampioni lungo strade storte

- **Chi:** Phil, con Claude
- **Ramo:** `asfalto-curvo` (lavoro C di `docs/mappa/davide.md`)
- **Cosa cambia per chi gioca:** poco: gli incroci hanno gli angoli tondi, e macchine parcheggiate, lampioni e buche si sono
  spostati. Serve alla mappa nuova: adesso le strade si possono disegnare storte.
- **File toccati:** `world/city/pavement.ts` (nuovo: asfalto, terra e marciapiedi da una griglia tagliata sui bordi delle
  strade), `world/city/streets.ts` (strisce, lampioni, macchine, fili, siepi e fermate lungo le linee), `world/city/roads.ts`
  (strade di terra, `near`), `world/city/plan.ts` (`AXES` non esce più da lì). Guide della mappa: pianta approvata, da C in poi
  la fa Phil.
- **Lavoro di altri:** due righe di Davide in `plan.ts`: `AXES` resta, ma non è più esportato. I suoi palazzi sono intatti. I rami di XVII non toccano questi file; `minimarket-sputnik` tocca solo `city.ts` e `terrain.ts`.
- **Provato:** coi soli asfalti nuovi percorsi, altezze, luci e mappa di carta sono identici a prima; poi percorsi e luci cambiano
  perché si spostano macchine e lampioni. Terreno a quota zero sotto ogni pezzo di strada. Con un viale storto, una strada a T e uno
  sterrato messi per finta: guardati nel gioco, 598 camminate di corsa lungo e attraverso i cordoli (ci si ferma solo contro pali,
  macchine e palazzi), 308 corpi caduti sul marciapiede (nessuno sotto), la macchina della banda sopra i cordoli. Due schede: stessi urti e stesse luci. `npm run piante`.
- **Non provato:** guidare a lungo a mano. La milizia in macchina taglia ancora sull'erba: è il lavoro D.
