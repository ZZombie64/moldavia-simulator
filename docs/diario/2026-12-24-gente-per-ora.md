# La gente cambia con l'ora, e niente più corteo davanti alla banca

**Chi:** Phil (con Claude) · **Ramo:** `gente-per-ora`

## Cosa cambia per chi gioca

- **Davanti alla banca di Navi** al massimo circa sette persone insieme: erano ventotto attorno al cambio turno, che ora è di
  quattordici operai alla spicciolata, sette di notte.
- **Le strade seguono l'orologio**, in tutte e due le città: spesa al mattino, calo a pranzo, ragazzi dopo scuola, pieno verso le
  18, poca gente dopo le 20 e di notte. Prima dalle 9 alle 17 c'era sempre la stessa gente.
- **Niente mucchi né strade vuote**: chi passeggia prende la via più scarica nelle sue ore.
- Anche panchine, domino, giochi, banchi e pescatori hanno le loro ore; i bambini e il domino si sentono solo se ci sono.
- Nessuno sparisce sotto gli occhi: chi ha finito il giro se ne va quando siete lontani.

## File toccati

- `client/src/npc/hours.ts` (nuovo), `client/src/npc/life.ts`, `client/src/npc/navi.ts`, `client/src/main.ts`
- `docs/mappa/gente-quartiere.jpg`, `docs/mappa/gente-navi.jpg` (mappe di calore, prima e dopo), `docs/design.md`

## Lavoro di altri

Nessuno: `controllo` non segnala righe di altri.

## Scelte da confermare [proposta]

- Tutti gli orari, e quanta gente c'è a ogni ora.
- Il cambio turno da trenta a quattordici operai.

## Provato

- Mappe di calore ora per ora delle due città, prima e dopo; l'incrocio della banca guardato nel gioco alle 10:30, 12:36, 15:12 e 18.
- Chi è vicino non sparisce quando finisce la sua ora.

## Non provato

- Una giornata intera giocata, e in più persone. Le mappe contano chi sta per strada, non chi è dentro gli edifici.
