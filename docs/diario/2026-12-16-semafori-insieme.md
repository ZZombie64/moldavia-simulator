# Il giallo dei semafori lampeggia uguale per tutti

- **Chi:** Phil, con Claude
- **Ramo:** `semafori-insieme`
- **Cosa cambia per chi gioca:** di notte il giallo dei semafori lampeggia nello stesso momento per tutti i
  giocatori. Prima andava con l'orologio di ogni computer, quindi due giocatori lo vedevano accendersi in momenti
  diversi.
- **Come:**
  - `life.now()` dà l'ora del server, la stessa che usano passanti e traffico (`setClock`);
  - la città la riceve con `city.setClock`, in `main.ts`.
- **Lavoro di altri:**
  - il lampeggio l'ha fatto fred stasera (PR 112): ho cambiato solo da dove prende l'ora, e il suo commento che
    diceva «uguale per tutti»;
  - nel server ho corretto il nome del file nel commento dell'ascensore di fred: `shared/src/elevator.ts`, non
    `lift.ts`.
- **Provato:** typecheck e build.
- **Non provato:** a schermo, con due schede.
