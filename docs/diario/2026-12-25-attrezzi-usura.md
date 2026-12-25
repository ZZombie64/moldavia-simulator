# Gli attrezzi si consumano

**Ramo:** `attrezzi-usura` (parte da `paga-colpo`) · **Chi:** Phil con Claude

- **Tutti tranne le pinze** [deciso: Phil]. Usi [proposta]: piede di porco 12, chiave a tubo 10, tagliavetro 8,
  stetoscopio 8, scotch 6, salame 3 (`TOOL_USES` in `shared/src/gear.ts`).
- **Quando:** conta solo il lavoro finito, e solo se l'attrezzo è servito. Il piede di porco si consuma su bauli e
  porte blindate, non sulle altre. A Fred il salame non serve, quindi non lo consuma. Chi ha già il ruolo giusto e porta anche
  l'attrezzo fa prima, e lo consuma.
- **All'ultimo uso** l'attrezzo sparisce, anche dalla cintura, e si ricompra intero.
- **Rimetterlo a nuovo** [proposta]: all'armadio (il salame allo Sputnik) si paga solo la parte consumata del prezzo, così
  non conviene mai aspettare che si rompa.
- **A schermo:** barra e usi all'armadio e allo Sputnik, barra sotto ogni attrezzo nella borsa, usi rimasti nella
  scritta di quello che si sta per fare, avviso all'ultimo uso e quando si rompe.
- **Salvataggi vecchi:** gli attrezzi già comprati partono nuovi.
- **Prove:** `server/test/attrezzi.test.ts`. Visti nel gioco: armadio, borsa, chiave a tubo che si rompe sui tubi.
