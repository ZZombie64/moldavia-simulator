# Roba moldava: cappelli, bottino, pelliccia della nonna

- **Chi:** Phil, con Claude
- **Ramo:** `roba-moldava`
- **Cosa cambia per chi gioca:**
  - due cappelli nuovi: quello della festa col nastro tricolore e il fazzoletto della nonna;
  - coppola rifatta (chi l'ha comprata la tiene);
  - maglietta a righe da comprare: strisce rosse, così non si confonde con quella di partenza;
  - tre oggetti nuovi da rubare: flauto di Pan, camicia ricamata, brocca di terracotta;
  - pelliccia della nonna rifatta; rubata, portata in base e venduta dà un achievement e si sblocca da indossare;
  - molto di rado in una casa c'è un attrezzo della cintura: chi lo trova se lo tiene;
  - soffiate: fra i vicini svegli non esce più il «palazzo 0».
- **File toccati:** `blender/pupazzo/vestiti/` (`premi.py`, `grado.py`, `capi.py`) e `blender/bottino/bottino5.py` coi loro
  glb; `shared/src/` (`items.ts`, `gear.ts`, `trophies.ts`, `index.ts`); `server/src/room/` (`loot.ts`, `shops.ts`,
  `dawn.ts`); nel client il catalogo, `puppet.ts`, `loot.ts`, `homes.ts`, `tips.ts` e `guide.ts` (un attrezzo trovato non
  spunta i passi della prima notte).
- **Il palazzo 0:** le villette non hanno un numero sul muro, e nella riga dei vicini svegli diventavano 0. Ora si legge il
  loro nome.
- **Lavoro di altri:** nessuno
- **Provato:** `server/test/moldave.test.ts` (quanto sono rari gli attrezzi, chi li prende, la pelliccia venduta e quella persa, i
  nomi dei vicini svegli); nel gioco in due, i vestiti sui cinque ruoli visti dall'altro giocatore, gli oggetti nelle
  case, l'attrezzo preso che sparisce anche per l'altro, la pelliccia dalla camera all'alba con l'achievement.
- **Non provato:** dentro Discord; in più di due; gli attrezzi trovati in una partita vera, senza cercarli apposta.
