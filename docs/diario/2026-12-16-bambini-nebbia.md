# Bambini lanciati: nebbiolina rossa sotto la macchina e contro i muri

- **Chi:** Davide, con Claude
- **Ramo:** `bambini-nebbia`
- **Cosa cambia per chi gioca:** un bambino già fuori (lanciato, in volo o a terra, per strada o dalla culla) che finisce
  sotto la macchina, o che viene lanciato contro un muro, sparisce nella nebbiolina rossa come quelli investiti per
  strada: niente corpo, torna come gli altri.
- **Come:** messaggio nuovo `kidMist` (`shared/src/index.ts`). Lo manda chi guida (`client/src/main.ts`, con
  `lifeCar.hit` come per gli altri investiti) o chi ha lanciato il bambino (`client/src/items/lift.ts`: se in un passo
  perde più di 9 m/s in orizzontale, e più del doppio che in verticale, ha preso un muro; per terra si perde soprattutto
  quella in verticale). Il server (`kidMist` in `server/src/room.ts`) controlla chi lo dice e mette il corpo `gone`,
  come col colpo d'arma: la nebbiolina la fanno già tutti i client.
- **File toccati:** `shared/src/index.ts`, `server/src/game.ts`, `server/src/room.ts`, `client/src/main.ts`,
  `client/src/items/lift.ts`, `docs/design.md`.
- **Lavoro di altri:** righe aggiunte in `main.ts`, `lift.ts`, `room.ts` (di Phil e Davide); niente tolto.
- **Provato:** typecheck, build; in gioco (mock) il Forte lancia il bambino della culla contro il muro: sparisce
  (corpo `gone`); lanciato verso il pavimento resta a terra. Copione sul server: lo fa sparire solo chi guida o chi
  l'ha lanciato, non gli adulti.
- **Non provato:** l'investimento in gioco con la macchina, due schede; un lancio dal balcone che sfiora la ringhiera
  potrebbe contare come muro.
