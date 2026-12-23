# Prove automatiche della notte e del colpo

**Chi:** Phil (con Claude) · **Ramo:** `prove-automatiche`

## Cosa cambia per chi gioca

Niente. Per chi ci lavora: `npm run prove` fa giocare al server vero, con giocatori finti e l'orologio accelerato, una
notte e un colpo in banca. Ci mette 4 secondi, e GitHub la lancia su ogni pull request.

Cosa controlla:

- **notte**: si parte solo tutti pronti; si vende quello che è in garage e si perde il resto; la cauzione e la banda che si
  scioglie; la milizia al massimo tre volte; chi si sveglia; la linea che cade; i messaggi storti;
- **colpo**: senza setup non parte; le cinque foto; il giro in silenzio fino ai soldi in cassa; sparo, squadra, compagno
  rialzato, morte e setup persi; la guardia che ti vede; 150 banche in cui si arriva a piedi dappertutto.

## File toccati

- `server/test/` (nuovo: `banco.ts`, `notte.test.ts`, `colpo.test.ts`), `server/tsconfig.json`, `package.json`
- `.github/workflows/cloudflare.yml`, `CLAUDE.md`, `README.md`, `docs/ARCHITETTURA.md`

## Scelte da confermare [proposta]

- Se una prova non passa, la pull request risulta rossa.

## Provato

- Sei giri insieme, tutti passati. Nessuna libreria nuova.

## Non provato

- Le prove guardano solo il server: quello che si vede e si tocca (porte, mira, zaino, auto) resta da provare a mano.
