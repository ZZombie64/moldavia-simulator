# La portinaia vede solo l'androne, e russa

- **Chi:** Davide, con Claude
- **Ramo:** `portinaia-androne`
- **Il problema (segnalato da Davide):** al palazzo 10 era impossibile entrare senza farsi scoprire. Verificato: da
  sveglia la portinaia ti vedeva in piedi dal marciapiede, attraverso il portone aperto, fino a 9 m; e da fuori non si
  capiva quando sonnecchiava (25 secondi sveglia, 50 no). Si arrivava al portone e una volta su tre ti aveva già
  visto.
- **Cosa cambia per chi gioca:** vede solo chi è già dentro il palazzo (`city.inBuilding`); quando sonnecchia russa
  piano ogni 3,2 s (`sfx.snore`, si sente fino a 12 m): dal portone si sente quando entrare. Da sveglia la soglia le
  sta a 1,5 m e ti vede anche accucciato: si aspetta che russi.
- **File:** `game/porters.ts` (dipendenze `indoors` e `snore`), `game/night.ts` (le passa), `audio/sfx.ts` (`snore`).
  A terra non russa e non vede.
- **Provato:** typecheck, build; nel gioco, la notte col palazzo aperto: griglia dei punti visti da sveglia (prima la
  strada fino a 9 m, ora solo l'androne), 19 s sveglia sul marciapiede senza essere visto, russa ogni 3,2 s, e
  entrando mentre russa si sale al primo piano senza chiamate.
- **Non provato:** come suona il russare a orecchio (il suono è sintetizzato, l'ho solo visto partire).
