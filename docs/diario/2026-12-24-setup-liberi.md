# Preparazioni del colpo più libere

**Chi:** Phil (con Claude) · **Ramo:** `setup-liberi`

## Cosa cambia per chi gioca

Phil: «i set up per il colpo sono troppo lineari e guidati».

- **Più strade per ogni preparazione**, ne basta una. Quella più comoda di solito si paga.
  - Armi: il furgone, oppure una cassa di pistole dei contrabbandieri (nel colpo metà delle munizioni di scorta).
  - Auto della fuga: di forza, con l'antifurto che suona, oppure con le pinze addosso, più piano e in silenzio.
  - Trapano: quello nuovo in un cantiere, o quello arrugginito in un altro, più lento e che s'inceppa di più.
  - Sopralluogo: le cinque foto di giorno, oppure di notte le piante della banca in municipio.
  - Silenziatori: il termosifone e una notte d'attesa, oppure 800 lei e si hanno subito.
  - Sacchi: dietro la farmacia o dietro la chiesa di Navi, cambia ogni notte.
- **La lavagna dà voci, non istruzioni.** Due posti possibili, uno solo è vero. Niente più elenco di passi.
- **Niente freccia sul punto.** Il segnale compare solo su quello che si è già visto da vicino o lasciato a terra.
- Le armi si possono cercare ogni notte: se il furgone non gira, la cassa c'è.

## File toccati

`shared/src/heistJobs.ts`, `heist.ts`, `items.ts`, `index.ts`; `server/src/jobs.ts`, `room.ts`, `heist.ts`;
`client/src/heist/jobs.ts`, `client/src/ui/heistBoard.ts`, `client/src/game/night.ts`, `client/src/items/grab.ts`,
i cataloghi `navi/banca.ts` e `oggetti/bottino.ts`. Modelli nuovi in `blender/banca/banca.py`: `trapano-vecchio` e
`bottino-pianteBanca`. Prove in `server/test/colpo.test.ts`.

## Lavoro di altri

Nessuno: il controllo non segnala righe di altri.

## Scelte da confermare [proposta]

- Quali strade ci sono, dove stanno e quanto costano: 800 lei, metà munizioni, trapano 35% più lento, 6 secondi per i fili.
- Le voci con un posto vero e uno falso, e i 20 metri per riconoscere una cosa.
- Le piante del municipio valgono tutte e cinque le foto.

## Provato

- Prove nuove del server: trapano vecchio, cassa, piante col municipio chiuso e aperto, silenziatori pagati o senza soldi,
  auto con e senza pinze fino alla consegna, una voce e un'arma da cercare in 400 notti diverse.
- Nel gioco: la lavagna con le sei schede, le voci a schermo, il segnale che compare solo da vicino, il pagamento al
  tornitore, la cassa presa e posata, le piante prese dopo aver aperto il municipio. Nessun errore.

## Non provato

- Un colpo intero fatto con la cassa e il trapano vecchio, e una partita in due o più.
- La fatica vera di portare a mano la cassa da Navi fino all'auto.
