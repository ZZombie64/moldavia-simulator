# Il cancello delle villette col lucchetto

- **Chi:** Davide, con Claude
- **Ramo:** `villette-cancello` (lavoro 17, colpo 3 delle villette: la roba del cortile con la macchina)
- **Cosa cambia per chi gioca:** davanti a ogni villetta, nel buco dello steccato, c'è il cancello carraio di fred
  chiuso con catena e lucchetto. Chi ha le pinze (2,5 s) o lo Scassinatore (4 s) lo taglia tenendo E; da lì è aperto
  per tutta la banda fino alla notte dopo e la macchina entra in cortile. La notte della festa è spalancato. Chi non
  può tagliarlo legge cosa serve.
- **Come:** `game/villaGates.ts` (cancello chiuso e aperto, un muro invisibile, scritte); messaggio `gate` in
  `shared/src/index.ts` e `WorldState.gates`, deciso in `room.gate` (solo di notte, villette sole, una volta). La milizia
  il cancello lo attraversa (`passable` nuovo e facoltativo in `MilitiaDeps`, usato da `passThrough`).
- **Lavoro di altri:** `npc/militia.ts` (Phil): una riga in `passThrough` e il campo facoltativo; senza cancelli
  tutto come prima. Il resto è codice mio (`night.ts`, `net.ts`, `room.ts`, `game.ts`).
- **Provato:** typecheck, build. Nel gioco: la scritta davanti al lucchetto, E tenuto fino in fondo, il cancello si
  apre; un cancello chiuso ferma chi ci cammina contro; seconda scheda entrata dopo: vede lo stesso cancello aperto;
  il Forte senza pinze legge che servono le pinze o lo Scassinatore.
- **Non provato:** la macchina che entra davvero in cortile e arriva al capanno, la milizia che lo attraversa, il
  cancello spalancato la notte della festa.
