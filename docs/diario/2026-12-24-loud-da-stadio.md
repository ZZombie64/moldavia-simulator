# La canzone dell'allarme in versione «da stadio», e la radio delle case più rara

**Chi:** Phil (con Claude) · **Ramo:** `loud-da-stadio`

## Cosa cambia per chi gioca

Quando scatta l'allarme nel colpo in banca suona una versione nuova della stessa canzone: stesso beat e stessa melodia, che però
parte subito, col pianoforte. Poi arrivano i cori, uno stacco e una ripartenza più grossa. Il giro dura 102 secondi (prima 77).

La radio sovietica accesa nelle case è molto più rara: c'è in un palazzo o villetta su dodici, prima in due su tre.

## File toccati

`suoni/colpo_stadio.py` (nuovo), `suoni/colpo.py` (solo il commento in testa), `client/src/audio/musica/colpo-rave.mp3`,
`client/src/audio/heistMusic.ts`, `docs/colpo-banca.md`. Per la radio: `shared/src/items.ts` e `docs/design.md`.

## Lavoro di altri

Nessuno: `controllo` non segnala righe di altri.

## Scelte

Fra tre versioni Phil ha scelto questa, «per ora». Quella di prima si rimette con `suoni/colpo.py`.
Volume nel gioco 0,39 invece di 0,41, così nel complesso suona forte come prima [proposta].

Una radio ogni dodici edifici [proposta]: Phil ha chiesto «molto più rara».

## Provato

Il file è identico all'mp3 mandato a Phil. Misurato: non distorce, il giro si chiude senza scatti. Tipi, build, controllo,
piante e prove. La radio contata su 2000 notti simulate.

## Non provato

L'ascolto dentro una partita vera.
