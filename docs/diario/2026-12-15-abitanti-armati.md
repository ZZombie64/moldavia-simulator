# Abitanti armati, rari, che possono spararti (lavoro 10)

- **Chi:** Davide, con Claude
- **Ramo:** `abitanti-armati`
- **Cosa cambia per chi gioca:** di rado chi abita la casa ha una vecchia pistola o un fucile da caccia. Se ti vede
  ti punta, prende la mira per un secondo e mezzo con una frase sua («Fermo! Non ti muovere!») e poi spara: se ti
  prende sei morto per la notte, con funerale e la schermata «SPARATO». Dietro un mobile o un muro, nell'armadio o
  lontano non ti prende; se manca riprende la mira (3 colpi al massimo). Puntargli la pistola gli fa alzare le mani;
  steso o morto, l'arma gli cade e si ruba. Lo sparo alza l'allarme. Numeri in `docs/design.md` ([proposta]).
- **File toccati:**
  - `shared/src/items.ts`: `armed` in `rollApartment`, con un generatore suo (il resto delle case resta com'era);
    l'arma è anche fra gli oggetti della casa, `carried`. Due oggetti nuovi, `pistolaVecchia` e `fucileCaccia`.
  - `shared/src/index.ts`: modo `mira`, messaggi `resShot` (client: preso o no; server: a tutti).
  - `server/src/room.ts`: `aimAt`, `resShot` (controlla che chi lo dice sia il bersaglio e che la mira sia durata),
    `dropGun`; `spot` manda in mira chi è armato; dopo le mani in alto torna a mirare; l'arma in mano non si prende.
  - `client/src/npc/residents.ts`: l'arma in mano, la posa della mira, chi è mirato guarda se il colpo lo prende.
  - `client/src/game/night.ts`: lampo, botto e sangue dello sparo per tutti; la schermata «SPARATO».
  - `client/src/items/loot.ts`: l'arma non sta in casa finché non cade.
  - `client/src/assets/catalog/oggetti/bottino.ts`: i due modelli.
- **Lavoro di altri:** `client/src/ui/screens.ts` (di FredXVII): nel riassunto della notte «Saltati in aria» diventa
  «Morti», perché adesso si muore anche sparati. `gunfx.ts` di Phil solo usato, non cambiato.
- **Provato:** typecheck e build; quanto è raro (script su 400 notti); sul server con uno script: mira, sparo troppo
  presto o detto da un altro (rifiutati), mancato e nuova mira, mani in alto, colpo che uccide, arma a terra e rubata.
  In gioco con due schede e una casa armata apposta (trucco poi tolto): il nonno col fucile vede Pavel, mira e
  spara, Pavel finisce «SPARATO» e la banda legge la riga; lo stesso con Ion. Posa e arma guardate nella galleria
  (il fucile era capovolto, corretto).
- **Non provato:** in gioco, l'abitante steso che perde l'arma e il furto dell'arma (provati solo sul server, il
  browser è stato chiuso a metà); lo sparo visto dall'altra scheda (la scheda in secondo piano non gira).
