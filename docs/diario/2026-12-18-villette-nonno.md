# Il nonno di guardia nel capanno delle villette

- **Chi:** Davide, con Claude
- **Ramo:** `villette-nonno` (lavoro 17, colpo 3 delle villette)
- **Cosa cambia per chi gioca:** in molte villette il nonno non è sul divano ma dorme sulla branda del capanno, a fare
  la guardia all'orto. Se gli giri attorno (o la macchina si muove in cortile) si sveglia: esce sulla porta, grida,
  l'allarme sale e la famiglia si sveglia a catena. Uno su sette ha la doppietta: mira chi l'ha svegliato e spara
  due colpi; chi resta in vista è morto.
- **Come:** `shedGuard` in `shared/src/items.ts` (seme suo, `…/capanno`; la famiglia non ha più il nonno se è nel
  capanno, gli altri tiri non cambiano), `game/shedGuards.ts` (chi dorme, chi è in piedi, l'ascolto, la mira),
  messaggi `guard` e `guardShot` decisi da `room.guard` e `room.guardShot` (una volta per notte, la mira controllata
  col tempo, al massimo due colpi), effetti dello sparo come per gli abitanti armati.
- **Lavoro di altri:** `rollFamily` in `shared/src/items.ts`: il nonno resta come prima tranne quando è nel capanno.
  `room.setResident` usato così com'è per svegliare la casa.
- **Provato:** typecheck, build, piante. Nel gioco: vicino al capanno di un nonno senza fucile, dopo 3 s si sveglia,
  è sulla porta e la madre e la nonna si svegliano; da un nonno col fucile, rimasto in vista, il colpo arriva e la
  scritta è «SPARATO».
- **Non provato:** il colpo mancato e il secondo colpo, la macchina che lo sveglia, due schede. Il nonno dorme dentro
  il capanno chiuso: non si vede finché non esce.
