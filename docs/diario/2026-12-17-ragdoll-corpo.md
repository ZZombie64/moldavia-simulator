# Ragdoll che urtano sé stesse

- **Chi:** Davide, con Claude
- **Ramo:** `ragdoll-corpo`
- **Cosa cambia per chi gioca:** i corpi a terra (persone, agenti, giocatori, bambini, cani) non si attorcigliano
  più: un braccio non passa attraverso l'altro, la gamba o la testa, e collo, spalle e anche non fanno il giro
  completo. Anche due corpi diversi si urtano, invece di passarsi attraverso.
- **File toccati:** `client/src/characters/ragdoll.ts`: `GROUPS` ora include i pezzi dei corpi (0x0002); ogni giunto
  ha `setContactsEnabled(false)` (busto e braccio, uniti, non si urtano); `bend` nei `PartSpec` e `bendLimits`, che
  mette i limiti per asse al giunto sferico passando dall'insieme dei giunti di Rapier (la classe JS del giunto
  sferico non li espone). `HELD` non cambia: in braccio al Forte non urta chi lo porta. `docs/design.md`, «Morti,
  sollevati e lanciati»; `docs/mappa/davide.md` (lavoro 16).
- **Lavoro di altri:** `ragdoll.ts` è di Phil: cambiati solo i gruppi e i giunti; pose, spinte, giro e `landed`
  sono uguali, così la caduta resta la stessa su ogni schermo.
- **Provato:** `npm run typecheck`, `npm run build`. In gioco (mock, una scheda): cinque corpi (uomo, bambino, cane,
  nonna, agente) spinti forte si fermano in 6–8 s senza scatti né esplosioni; sei corpi lanciati violentemente: le
  spalle arrivano a 2,6 rad, le anche a 1,4, la testa a 1,4, il cane sotto 1,2, nessuno al giro completo.
- **Non provato:** due schede; il bambino della culla e il corpo in braccio al Forte. Gomiti e ginocchia non ci sono
  (braccia e gambe sono un pezzo solo nei modelli): per farli servono i modelli a più pezzi.
