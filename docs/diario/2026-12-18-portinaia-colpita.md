# La portinaia si colpisce

- **Chi:** Davide, con Claude
- **Ramo:** `portinaia-colpita` (lavoro 18 della lista di Davide: «non si colpisce ancora»)
- **Cosa cambia per chi gioca:** l'Armato con un'arma vera stende la portinaia nella guardiola: giù dalla sedia,
  ragdoll, la scritta «La portinaia giù dalla sedia». A terra non ti vede più e non chiama; se aveva già alzato la
  cornetta e non aveva finito il numero, la milizia non arriva. Ai piombini urla e basta, come gli altri.
- **Come:** `shared` un colpo nuovo (`ShotHit` «porter», per palazzo) e un corpo nuovo («portinaia»); `room.ts` lo
  controlla (palazzo valido, lei ancora viva), la uccide, ferma il numero a metà, e `porter` non accetta più chiamate
  da una portinaia a terra. `game/porters.ts` ha `targets`, `rag`, `drop` (il ragdoll è una nonna del quartiere: il
  modello della portinaia non è a pezzi); `night.ts` e `items/lift.ts` la collegano come gli invitati della festa.
- **Lavoro di altri:** la guardiola è di fred (`catalog/citta/scalaPortinaia.ts`), non l'ho toccata: il vetro è solido
  e ferma i colpi, la porta no. Si colpisce dalla porta, sul fianco verso il portone.
- **Provato:** typecheck, build. Nel gioco, con una banda di prova con la rivoltella e la notte con il palazzo aperto:
  dal vetro il colpo si ferma; dalla porta la stende (corpo morto sul server, modello seduto nascosto, ragdoll dentro
  la guardiola). Una seconda scheda entrata dopo la vede a terra, e una chiamata mandata da lì viene rifiutata.
- **Non provato:** il colpo mentre sta facendo il numero (la milizia che non arriva): c'è una portinaia sola a notte
  e il palazzo si apre di rado; il codice è due righe in `room.shot`.
