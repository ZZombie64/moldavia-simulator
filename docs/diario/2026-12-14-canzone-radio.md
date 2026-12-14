# Una canzone nuova alla radio: «Nessuno al terzo piano»

- **Chi:** Phil, con Claude
- **Ramo:** `canzone-radio`
- **Cosa cambia per chi gioca:** l'autoradio e la radio del garage hanno una quinta stazione, con una canzone intera
  («Nobody on the Third Floor» in inglese): rock malinconico col sapore di fine anni Ottanta da queste parti, batteria
  elettronica, basso in ottavi davanti, chitarra pulita col chorus, un filo di synth. È a tempo per tutti, come la
  «Hora de la Botanica». La cassetta viene dopo, al posto 6.
- **Originale:** melodia, giri, riff, arrangiamento e titolo sono composti da zero per il gioco. Niente è preso o
  ricalcato da canzoni, gruppi o artisti esistenti.
- **Il brano:** 132 battute al minuto, sol minore, 88 battute da 4/4, 2 minuti e 40, poi ricomincia. Intro, strofa,
  strofa che sale, ritornello, ponte di chitarra, strofa, strofa che sale, ritornello, stacco, ritornello, finale. Strofa
  Gm Dm Cm Gm Eb Bb Cm Dm; ritornello Eb Bb F Gm Eb Cm Dm Gm; stacco Cm Eb F Re maggiore (due battute l'uno). Niente
  voce: sintetizzata rischiava di far ridere e non c'era modo di giudicarla a orecchio; la sua parte la fa una chitarra
  bassa.
- **File toccati:**
  - `client/src/audio/ballad.ts` (nuovo): note, strumenti (corde e tamburi calcolati una volta sola, alla prima
    accensione) e chi li suona. Si ferma e si scollega quando si cambia stazione.
  - `client/src/audio/sfx.ts`, `createRadio`: la stazione 5, e l'entrata a tempo che valeva solo per la 4 ora vale per
    tutte le canzoni (`SONGS`).
  - `shared/src/index.ts`: `RADIO_STATIONS` è 5, `RADIO_TAPE` segue; nella tabella inglese dei nomi la cassetta era al
    numero 5 scritto a mano, ora usa `RADIO_TAPE`.
  - `docs/design.md`: la riga della radio, segnata [proposta].
- **Lavoro di altri:** `sfx.ts` è di Phil e FredXVII, i nomi nelle due lingue di FredXVII: le altre quattro stazioni
  suonano come prima. Server, macchina e garage usano già le costanti e non sono cambiati.
- **Provato:** typecheck, build, controllo. La radio vera resa offline in un browser, un giro intero più l'inizio del
  secondo: volume medio alla pari con la hora e l'estrada (-24,5 dB contro -24,8 e -24,4), picco in uscita -9,8 dB,
  picco all'altoparlante -3,2 dB (la hora -4,5); nessun silenzio dentro il brano; il giro riparte senza schiocchi e
  uguale al primo; entrando in tre punti a metà va a tempo al campione; al massimo 26 sorgenti insieme (la hora 40), e al
  cambio di stazione non ne resta nessuna. Tutte le note della melodia sono in scala (il fa diesis dello stacco è voluto). In modalità mock con due browser,
  uno in italiano e uno in inglese: la stazione si prende dal garage e dalla macchina, il nome è giusto nelle due
  lingue, i colpi arrivano insieme (scarto massimo 13 ms), dopo la quinta si torna a spenta.
- **Non provato:** nessuno l'ha ancora ascoltata, le misure non dicono se piace: lo decide Phil. Dentro Discord, di
  notte, la macchina sentita da fuori mentre gira, il passaggio dalla quinta alla cassetta. La prima accensione costa
  circa 20 ms di calcolo sul PC di Phil; su uno lento può essere un piccolo scatto.
