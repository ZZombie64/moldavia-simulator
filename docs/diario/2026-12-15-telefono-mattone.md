# Il telefonino a mattone, e l'achievement «Pick up the phone baby»

- **Chi:** Phil, con Claude
- **Ramo:** `telefono-mattone`
- **Cosa cambia per chi gioca:** nelle case ricche si può trovare un telefonino a mattone anni '90 (nero, con
  l'antenna e lo schermino verde): 160 lei dallo Zio Tolea, tre caselle in fila nella borsa, raro (peso 2: circa una
  casa su 30). Chi lo prende in mano per primo sblocca per tutta la banda l'achievement «Pick up the phone baby»
  (nome di Phil), con l'icona del telefonino.
- **File toccati:** `shared/src/items.ts` (`cellulare`), `client/src/assets/catalog/oggetti/bottino.ts` (il modello,
  in codice), `shared/src/trophies.ts` (`phone`: icona, nome, descrizione), `server/src/room.ts` (`take`: sblocca
  `phone`, come il televisore della nonna).
- **Lavoro di altri:** `trophies.ts` e il punto di `room.ts` sono di Davide: solo aggiunte, accanto alle sue.
- **Provato:** typecheck, build, `npm run piante`; `rollApartment` su 6000 case: il telefonino esce in 190, tutte
  ricche; in galleria il modello.
- **Non provato:** rubarlo di notte e vedere il cartellino dell'achievement.
