# La stazione 3 diventa hardbass

- **Chi:** Davide, con Claude
- **Ramo:** `radio-hardbass`, dalla lista di Phil in `docs/mappa/davide.md` (punto 6)
- **Cosa cambia per chi gioca:** la terza stazione della radio (in macchina e sul frigo del garage) non è più «Vorbe»,
  uno che parlava, ma «Semințe pe asfalt» («semi sull'asfalto»): un hardbass originale a 150 battute, strumentale,
  1 minuto e 42 poi ricomincia. Cassa dritta, basso in levare che rimbalza, un synth stridulo col filtro che apre e
  chiude, battimani, e nella seconda parte forte la banda che grida «hei!» e «oi!» (senza parole). Uno stacco a metà
  senza cassa, col rumore che sale prima che torni tutto.
- **Come:** `client/src/audio/hardbass.ts` (nuovo), fatto come `ballad.ts`: tamburi e grida calcolati una volta con un
  seme fisso, il resto oscillatori; `createRadio` in `audio/sfx.ts` chiama `play()` a ogni sedicesimo e la mette in
  `SONGS`, così entra al punto giusto per tutti come la Hora e la canzone della 5. Il nome sta in `RADIO_NAMES`
  (`shared/src/index.ts`), lo stesso in italiano e in inglese come gli altri titoli. Riga in `docs/design.md`, alla radio.
- **File di altri toccati:** `audio/sfx.ts` (tolto il parlato della stazione 3, che usava `Math.random`; il resto
  uguale), `shared/src/index.ts` (il nome), `docs/design.md` (una riga).
- **Provato:** volume misurato suonandola fuori tempo reale con lo stesso altoparlante della radio (filtri e
  saturazione): nelle parti forti 0,15–0,17 di media, come la canzone della 5 (0,16–0,17); lo stacco più basso, come
  quello della 5. In gioco, la radio del garage sulla 3 in due schede della stessa stanza: la cassa ogni 0,4 s (150
  battute) e nelle due schede allo stesso istante, a meno di 5 ms. Nessun errore. `typecheck`, `build`.
- **Non provato:** sentirla con le orecchie, a lungo: i numeri dicono che c'è e che va a tempo, non se piace. Da
  ascoltare (Phil decide se tenerla); dentro Discord.
