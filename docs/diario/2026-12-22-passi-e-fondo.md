# Passi più morbidi, rumore di fondo più basso

- **Chi:** Phil, con Claude
- **Ramo:** `passi-e-fondo`
- **Cosa cambia per chi gioca:** i passi sono rifatti da zero: suola morbida, tacco e punta, senza lo schiocco di legno né la
  ghiaia. Forti meno della metà e più radi (uno ogni 1,2 m camminando e 1,75 correndo; prima uno ogni 0,75 sempre). Quelli
  di chi abita in casa restano più forti dei propri, perché dicono dov'è. Grilli, foglie, viale e lago molto più bassi
  (8-9 dB in meno; il soffio continuo 8-12), e dentro casa ancora meno
- **Quanto rumore si fa per la milizia e chi dorme:** non cambia, è un conto a parte
- **File toccati:** `suoni/effetti.py`, `suoni/genera.py`, `suoni/kit.py`, `client/src/audio/suoni/`,
  `client/src/audio/sfx.ts`, `client/src/game/night.ts`
- **Sistemato strada facendo:** il generatore non era ripetibile: undici suoni (abbaio, borsa, vetro…) cambiavano di
  un soffio a ogni giro. Ora due giri danno file identici; quei suoni sono usciti in una variante nuova della stessa ricetta
- **Provato:** volumi misurati prima e dopo sui file, e i passi contati in gioco dentro, fuori e di corsa
- **Non provato:** a orecchio (Claude non sente: il giudizio è di Phil)
