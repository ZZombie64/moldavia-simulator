# Bambini lanciati: nebbiolina su ogni superficie, oltre i 5 metri

- **Chi:** Davide, con Claude
- **Ramo:** `bambini-cinque-metri`
- **Cosa cambia per chi gioca:** un bambino lanciato sparisce nella nebbiolina rossa appena sbatte contro qualsiasi
  cosa (muro, terra, mobile, macchina) se è a più di 5 m da dove l'hanno lanciato. Più vicino resta a terra, anche
  contro un muro (prima sparivano solo contro i muri, a qualunque distanza). Sotto la macchina sparisce sempre, come
  prima.
- **Come:** in `client/src/items/lift.ts` la prima botta (`takeThud` oltre 3.5, la stessa che fa il tonfo) a più di
  `KID_MIST_DIST` = 5 m da dove è partito manda `kidMist` con la posizione. Il server (`kidMist`) controlla anche
  l'Homerun da lì (`kidHomerun`, preso da `landed`, che fa lo stesso conto di prima).
- **File toccati:** `client/src/items/lift.ts`, `shared/src/index.ts` (`pos` in `kidMist`), `server/src/game.ts`,
  `server/src/room.ts`, `docs/design.md`.
- **Lavoro di altri:** in `room.ts` il conto dell'Homerun di `landed` è spostato in `kidHomerun`, uguale.
- **Provato:** typecheck, build; in gioco (mock) col Forte: lanciato all'aperto per più di 5 m sparisce; contro il muro
  a 1,6 m resta; lanciato in casa si ferma su un mobile a 4 m e resta.
- **Non provato:** due schede, l'Homerun con la nebbiolina.
