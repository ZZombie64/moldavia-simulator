# Il palazzo 11 rifatto in Blender

- **Chi:** Phil, con Claude
- **Ramo:** `luci-palazzo11`
- **Cosa cambia per chi gioca:** il palazzo della banda non è più una scatola dai colori pieni. È un palazzo a pannelli
  col catrame nei giunti; la bandiera è vernice a rullo stinta, col cemento che spunta e le colature; lo stemma è
  dipinto. Sul viale i balconi sono chiusi ognuno a modo suo, sul cortile ce n'è una colonna nel blu e una nel rosso. Ci
  sono il tubo del gas, i pluviali, le tettoie storte, il tetto rattoppato. I cartelli 11 accesi sui muri sono diventati
  targhe di lamiera, non accese; sul tetto il numero resta acceso.
- **File toccati:** `blender/palazzo-11*/` e `blender/stemma-moldavo/` (modelli e script), `world/city/base.ts` (dove va
  ogni pezzo), `world/city/building.ts` (solo i rami `b.base`), `catalog/citta/citta.ts`, `docs/assets.md`
- **Lavoro di altri:** nessuno. Restano com'erano urti, percorsi, altezze, luci, piantina e il sorteggio della città
- **Provato:** nel gioco, dalle viste fisse del menu: cortile, facciata, saracinesca, portoni, viale, fianchi e tetto a
  mezzogiorno; cortile e viale anche al tramonto e di notte; saracinesca chiusa, a metà e aperta. Impronta della città
  prima e dopo: urti, percorsi, altezze, luci e piantina identici, 25 mila triangoli in più su 9,66 milioni. Typecheck,
  build e `npm run piante`
- **Non provato:** camminare in partita dentro e fuori dal garage, `npm run prove`, Discord e telefono. Da rifinire
  qualche faccia quasi sovrapposta che può sfarfallare: davanzali, architrave della saracinesca, orlo del tetto, retro
  dei balconi, marciapiede accanto alla lastra
