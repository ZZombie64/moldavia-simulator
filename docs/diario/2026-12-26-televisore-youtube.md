# Il televisore coi video di YouTube

- **Chi:** Phil, con Claude
- **Ramo:** `televisore-youtube` (sopra a `pronto-tasto`)
- **Cosa cambia per chi gioca:** al televisore gigante, con E, si apre il telecomando: si incolla un link di YouTube e il
  video va sullo schermo per tutti, allo stesso punto. Pausa, 15 secondi avanti e indietro, spegni, e i canali di prima. Chi
  passa davanti copre lo schermo.
- **File toccati:** `client/src/audio/youtube.ts` (il lettore, ora in comune con l'autoradio di `audio/tape.ts`),
  `render/pane.ts` (dove finisce lo schermo del televisore in quello vero), `render/vhs.ts` (il buco nel quadro, a
  profondità), `garage/decor/tvVideo.ts`, `garage/tvRemote.ts`, `garage/decor/tv.ts`, `garage/decor/live.ts`,
  `shared/src/garage.ts` (`TvVideo`, `tvTime`), `server/src/garage.ts`, `server/src/room.ts`, `server/test/garage.test.ts`
- **Lavoro di altri:** nessuno
- **Provato:** in due nel browser: stesso video, un secondo di scarto; di giorno, di notte e di traverso; pausa, avanti,
  indietro, link sbagliato, spegni; da lontano si nasconde e tace; una persona davanti lo copre
- **Non provato:** a velocità piena (nel browser di prova il gioco va a 1-2 fotogrammi al secondo). **Dentro Discord** i
  video di YouTube non partono: resta il bottone che apre il video nel browser, come per l'autoradio
