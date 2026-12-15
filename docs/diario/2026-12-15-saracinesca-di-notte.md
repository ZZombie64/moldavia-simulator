# La saracinesca del garage si chiude anche di notte

- **Chi:** Davide, con Claude
- **Ramo:** `saracinesca-di-notte`
- **Cosa cambia per chi gioca:** di notte la saracinesca si abbassa e si alza col pulsante come di giorno. A ogni cambio
  di fase torna su, come prima. Resta il controllo che sotto non ci sia nessuno né la macchina.
- **File toccati:** `server/src/garage.ts` (`shutter`: tolto il rifiuto di notte), `client/src/garage/shutter.ts`
  (`prompt`: tolta la scritta «di notte resta su»), `docs/design.md`.
- **Lavoro di altri:** `garage.ts` e `shutter.ts` (di Filippo e FredXVII): tolta solo la regola della notte. Il motivo
  era far entrare la milizia, ma la milizia nel garage non entra (nessun riferimento al garage in `npc/` né in
  `room.ts`). Il ponte di notte resta vietato.
- **Provato:** typecheck, build, un copione sul server (`Garage.act` di notte).
- **Non provato:** in gioco con due schede.
