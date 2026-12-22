# Niente più buchi attorno alle villette di Navi, cani che ringhiano prima, meno motocoltivatori

- **Chi:** Phil, con Claude
- **Ramo:** `recupero-sotto-mappa`
- **Cosa cambia per chi gioca:**
  - attorno alle cinque villette di Navi non si cade più sotto la mappa: sopra le cantine il terreno si toglieva a
    quadrati interi da 4 m, e restavano da 6 a 12 m² di vuoto oltre la terra battuta;
  - chi finisce comunque sotto la mappa torna nel primo posto libero in verticale sopra di lui; se sopra non c'è niente,
    dov'era l'ultima volta che stava in piedi;
  - sfondare la barricata della scala crollata fa molto meno rumore (2 al secondo invece di 8, colpi e crollo più
    bassi): chi dorme sul pianerottolo al massimo si agita;
  - il motocoltivatore sta davanti a circa una villetta su cinque, non più a tutte;
  - i cani, di casa e alla catena, prima ringhiano per 3 secondi stando fermi: chi si allontana in tempo li calma e non
    sveglia nessuno.
- **File toccati:**
  - `client/src/world/navi/navi.ts`: le celle sopra le cantine si dividono in pezzetti da mezzo metro;
  - `client/src/game/rescue.ts` (nuovo), `night.ts`, `client/src/characters/player.ts`: il recupero;
  - `client/src/game/barricades.ts`: il rumore e la scritta;
  - `client/src/items/traps.ts`, `client/src/audio/sfx.ts`: il ringhio;
  - `shared/src/items.ts`: il motocoltivatore; `docs/design.md`: le regole.
- **Lavoro di altri:** come il cane ti scopre (Davide, 19 dicembre) non cambia, cambia solo cosa fa dopo; il
  motocoltivatore era nel colpo del cortile.
- **Provato:** in locale, da solo. Raggi ogni 25 cm attorno alle 11 villette: col terreno vecchio da 105 a 193 punti
  vuoti in ognuna delle cinque di Navi, col nuovo nessuno. Caduto apposta in un buco vero di ognuna delle cinque (col
  terreno vecchio): ogni volta riportato su. Messo sotto la casa, il cortile e la cantina di cinque villette: tornato in
  piedi nella stessa verticale; chi sta in cantina resta lì. Su tutta la mappa raggiungibile nessun pavimento vero
  scambiato per «sotto». Un cane alla catena e uno di casa: si scatenano dopo 3 secondi; quello alla catena si calma
  se ci si allontana dopo 1,5. Motocoltivatore su 300 notti: 21% delle villette, di solito 1–3 su 11.
- **Non provato:** in più giocatori (il ringhio lo vede e lo sente solo chi il cane ha scoperto, finché non si
  scatena); la barricata sfondata per intero col rumore nuovo (fatto il conto sulle soglie del sonno); come suona il
  ringhio, a orecchio.
