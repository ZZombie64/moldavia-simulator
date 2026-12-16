# Le armi si comprano da Grigore, nel garage aperto

- **Chi:** Davide, con Claude
- **Ramo:** `armi-dal-vicino`
- **Cosa cambia per chi gioca:** il venditore d'armi del garage aperto nel palazzo 12 si chiama Grigore. Guardandolo,
  di giorno, E apre il suo listino: vende le armi che prima si compravano all'armadio del covo, cioè la doppietta
  (stesso prezzo e stesso grado). Di notte non vende. All'armadio del covo la doppietta non si compra più: se non ce
  l'hai c'è scritto «da Grigore», se ce l'hai la scegli come prima per la notte.
- **File toccati:** nuovo `shared/src/armsDealer.ts` (nome, posto, distanza, cosa vende); `shared/src/index.ts`;
  `server/src/room.ts` (`buyGear`: le armi solo vicino a Grigore, come i vestiti da Franciscu); nuovo
  `client/src/market/arms.ts` (il listino); `client/src/game/night.ts` (si guarda, si apre, si chiude come il
  negozio di vestiti); `client/src/items/wardrobe.ts` (scheda ARMI senza acquisto); `client/src/style.css` (`#arms`
  con gli stili degli altri pannelli); `client/src/world/garage/open.ts` (controlla all'avvio che Grigore stia dove
  dice shared); `docs/design.md`.
- **Lavoro di altri:** `buyGear`, l'armadio e gli stili dei pannelli (di Phil e FredXVII): righe aggiunte, nell'armadio
  cambia solo il pulsante d'acquisto della doppietta. Il resto dell'armadio e la scelta dell'arma restano uguali.
- **Provato:** typecheck, build; copione sul server (al covo rifiutata, da Grigore comprata a 900 lei, la scelta
  dell'arma al covo funziona, gli attrezzi si comprano ancora al covo); in gioco (mock) la scritta su Grigore, il suo
  listino e la scheda ARMI dell'armadio.
- **Non provato:** comprare davvero dal listino in gioco (la banda di prova non ha soldi né il grado), con due schede.
