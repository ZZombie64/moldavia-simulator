# Il venditore d'armi cambia nome

- **Chi:** Davide, con Claude
- **Ramo:** `nome-venditore`
- **Cosa cambia per chi gioca:** il venditore d'armi del garage aperto nel palazzo 12 si chiama Yevgeny Prigozhin
  invece di Grigore: nella scritta quando lo guardi, nel suo listino, all'armadio del covo e nell'errore del server.
- **File toccati:** `shared/src/armsDealer.ts` (`DEALER_NAME`, cambiato a mano da Davide), commenti in
  `client/src/items/wardrobe.ts` e `server/src/room.ts`, `docs/design.md`.
- **Lavoro di altri:** solo commenti.
- **Provato:** typecheck, build; in gioco (mock) la riga dell'armadio col nome nuovo.
- **Non provato:** due schede.
