# All'armadio del covo la doppietta non compare finché non ce l'hai

- **Chi:** Davide, con Claude
- **Ramo:** `armadio-senza-doppietta`
- **Cosa cambia per chi gioca:** nella scheda ARMI dell'armadio del covo la doppietta non compare più finché non l'hai
  comprata dal venditore del garage aperto (prima c'era con la scritta «da Grigore»). Resta la riga che dice dove si
  comprano le armi. Chi ce l'ha la vede e la sceglie come prima.
- **File toccati:** `client/src/items/wardrobe.ts`, `docs/design.md`.
- **Lavoro di altri:** solo la scheda ARMI dell'armadio, come per il salame.
- **Provato:** typecheck, build; in gioco (mock) la scheda ARMI senza doppietta.
- **Non provato:** con la doppietta già comprata (si vede come prima, il codice è quello di prima), due schede.
- **Lasciato fuori:** il nome del venditore cambiato a mano in `shared/src/armsDealer.ts` (non da questo lavoro): è
  rimasto com'era nella cartella, fuori dal commit, da decidere con Davide.
