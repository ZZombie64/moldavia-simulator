# La banca di Navi rimessa in ordine

**Chi:** Phil (con Claude) · **Ramo:** `banca-in-ordine`

## Cosa cambia per chi gioca

- **Munizioni:** 90 per la pistola 9mm e 210 per la mitraglietta (prima 75 e 180).
- **Scorte segnate:** a sopralluogo completo, durante il colpo medicazioni e munizioni hanno un segno sul posto.
- **Mobili:** niente più mobili a mezz'aria o infilati uno nell'altro.
- **UI del colpo rifatta:** tappe e obiettivi a sinistra, silenzio o allarme e trapano in alto, vita e borsone in basso, compagni a
  destra, segni con la freccia quando sono fuori vista.
- **Sopralluogo:** ora si riescono a fare tutte e cinque le foto; il retro si fotografa anche da fuori, da dietro. Mentre lo si fa
  c'è la lista di cosa manca e dove cercarlo.
- **Esterno nuovo:** portico a quattro colonne, leoni, finestre con le inferriate; dietro la porta di servizio e la serranda.
- **Vetro degli sportelli:** trasparente, i colpi passano dalle due parti e la lastra colpita va in pezzi, per tutti.
- **Cassette di sicurezza:** l'oro è un extra che non occupa il borsone. La stanza è rifatta da capo.
- **Musica in silenzio:** «Wet Concrete Steps» (di XVII, fatta con Suno). Quella dell'allarme non cambia.

## File toccati

`shared/src/`: `gear.ts`, `heist.ts`, `heistPlan.ts`. `server/src/`: `heist.ts`, `room.ts`; `server/test/colpo.test.ts`.
`client/src/heist/`: `bank.ts`, `hud.ts`, `icons.ts` (nuovo), `interior.ts`, `jobs.ts`. `client/src/`: `audio/heistMusic.ts`,
`audio/musica/colpo-stealth.mp3` (nuovo; tolto `colpo-piano.mp3`), `combat/gunfx.ts`, `style.css`, `ui/screens.ts`,
`world/physics.ts`, `world/navi/arredo.ts`, `assets/catalog/navi/banca.ts` e `citta.ts`; `client/index.html`; `suoni/colpo.py`.
Blender: `banca/banca.py`, `banca/cassette.py` e `banca-navi/banca_navi.py` (nuovi), coi loro modelli.
Documenti: `assets.md`, `colpo-banca.md`, `colpo-silenzioso.md`.

## Lavoro di altri

Nessuno: `controllo` non segnala righe di altri.

## Scelte da confermare [proposta]

- Il vetro che si rompe si sente a 9 metri anche col silenziatore; dagli sportelli non si passa nemmeno a vetro rotto.
- Il bonus delle cassette si paga solo se il colpo riesce con almeno un carico o il samovar. È della banda: resta anche se chi
  l'ha trovato cade.
- La disposizione delle banche cambia rispetto a prima, perché cambia l'arredo.
- Il box di lamiera dietro la banca è spostato di qualche metro: copriva la serranda.

## Provato

- Nel gioco: esterno da ogni lato, vetro rotto dalle guardie e da chi gioca, foto del sopralluogo, cassette forzate col bonus,
  trapano che lavora e che s'inceppa, allarme, passaggio della musica, segni di medicazioni e munizioni, stanza delle cassette
  su due banche.
- Arredo misurato su 80 banche e percorsi su 250. Prove automatiche nuove per vetro, bonus, foto del retro e scorte.

## Non provato

- Il colpo intero dall'inizio alla fine e con più persone vere. La giunta della musica in silenzio è misurata, non ascoltata.
- I passi delle guardie nella stanza delle cassette guardati dal vivo.
