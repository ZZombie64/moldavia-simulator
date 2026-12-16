# I piombini fanno riaddormentare i bambini

- **Chi:** Davide, con Claude
- **Ramo:** `piombini-ninna`
- **Cosa cambia per chi gioca:** un piombino a un bambino (nella culla o già fuori) lo fa andare giù in ragdoll; smette
  di piangere e per il resto della notte non piange più. Niente sangue, non muore. Si può colpire anche il bambino
  ancora nella culla, ma solo coi piombini. Sistemato anche il messaggio inglese dopo aver colpito una persona («no
  harm done», senza genere).
- **File toccati:** `server/src/room.ts` (`naps`, `inCrib`, `bbShot`, `cry`), `client/src/items/cribs.ts` (`targets`
  con i bambini nella culla), `client/src/game/night.ts` (colpo ai bambini, messaggio, `cry` a 0 senza avviso),
  `docs/design.md`.
- **Lavoro di altri:** righe aggiunte in `cribs.ts` (di Davide e Claude, #51) e in `night.ts`/`room.ts`; il server
  manda `cry` con `secs: 0` per fermare il pianto (il client lo gestiva già).
- **Provato:** typecheck, build; copione sul server (il pianto si ferma, il bambino esce dalla culla senza morire, il
  rumore non lo fa più piangere, la pistola vera non tocca i bambini nella culla); in gioco (mock) un piombino al
  bambino che piangeva: ragdoll, pianto finito, «Ninna nanna».
- **Non provato:** due schede.
