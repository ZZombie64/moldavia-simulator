# L'acquario si spacca

- **Chi:** Davide, con Claude
- **Ramo:** `acquario-rotto`, dalla lista di Phil in `docs/mappa/davide.md` (punto 7)
- **Cosa cambia per chi gioca:** di notte, nelle case che hanno l'acquario (15 su 76), lo si spacca tenendo E 0,6 s
  («TIENI E · spacca l'acquario») oppure sparandoci attraverso. Vetri rotti, acqua per terra e giù dal mobiletto,
  coperchio di traverso, i pesci sul pavimento. Non si guadagna niente: fa rumore (barra VICINI +12, come un colpo
  forte), che sveglia e richiama come gli altri. Resta rotto per tutti fino a fine notte; di giorno è di nuovo intero.
- **Come:**
  - `world/apartments/apartment.ts`: l'acquario non si cuoce più nella casa con gli altri mobili. Resta cotto solo il
    collisore, con la luce; il resto si disegna a parte, come i mobili da frugare (`apt.aquarium`).
  - `client/src/items/aquariums.ts` (nuovo): lo disegna intero o rotto e dice se uno sparo lo attraversa (passa a meno
    di 42 cm dal centro della vasca).
  - Server: `world.tanks` (l'id della casa) e il messaggio `{ t: 'tank', apt }`, in `shared/src/index.ts`. Il server
    lo accetta solo di notte, a porta aperta, da chi non è arrestato né a terra (come per il telefono) e lo rimanda a
    tutti. Il rumore lo manda chi l'ha spaccato.
  - Variante `rotto` in `catalog/casa/arredi.ts`. Niente `Math.random`: i pezzi sono a posti fissi.
- **File di altri toccati:**
  - `game/night.ts`: il punto per E, il suggerimento, l'azione tenuta, lo sparo, il messaggio;
  - `main.ts`, `net/net.ts`, `world/apartments/apartment.ts`, `server/src/room.ts`, `server/src/game.ts`,
    `shared/src/index.ts`, `catalog/casa/arredi.ts`.

  Tutte aggiunte; in `apartment.ts` il ramo dei mobili da frugare serve anche all'acquario.

- **Provato,** in due schede di notte:
  - tenendo E davanti all'acquario si rompe: la scritta, il modello rotto, `world.tanks`;
  - l'altra scheda lo vede rotto;
  - chi rientra a notte in corso lo trova rotto;
  - uno sparo nella vasca la rompe e parte il rumore; uno sparo da un'altra parte no;
  - il server rifiuta una casa con la porta chiusa e un id non valido;
  - nessun errore; galleria dei modelli a posto;
  - passano `typecheck`, `build`, `piante` («tutto a posto»).
- **Non provato:** il clic vero del mouse sparando (questa finestra non cattura il mouse: per la prova la pagina
  credeva di averlo catturato); dentro Discord. Botte col corpo o oggetti lanciati non rompono l'acquario: solo E e
  sparo.
