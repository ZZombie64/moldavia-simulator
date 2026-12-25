# Le due mappe senza buchi, e le cartine aggiornate

- **Chi:** Phil, con Claude
- **Ramo:** `mappe-piene`
- **Cosa cambia per chi gioca:**
  - **i bordi del quartiere:** a nord, a ovest e a sud il terreno finiva nel vuoto e le tre strade d'uscita si
    interrompevano. Adesso la terra va avanti fin sotto l'orizzonte, le strade continuano, sul limite c'è un recinto
    (muro di cemento o rete) e alle uscite c'è il posto di blocco. Di là non si va, come prima.
  - **la foce del fosso:** fra il terreno del quartiere e quello di Navi restavano fessure da cui si vedeva il vuoto: chiuse.
  - **posti nuovi nel quartiere:** lo sfasciacarrozze dietro all'1, il luna park chiuso dietro al 6, il cortile dietro al
    5, la spiaggetta sul lago, gli orti oltre il fosso, il noceto a ovest.
  - **posti nuovi a Navi:** il sentiero fino alla torre dell'acqua col gazebo in cima, gli orti ai piedi del dosso, il
    cortile dietro al 6, l'orto della scuola, l'aiuola dell'ufficio, i girasoli, un noceto e altri filari sulla collina.
  - **sul molo:** scalette, reti, salvagenti, campana, timone, bussola, fuoribordo, casse di vodka e di sigarette, lo
    storione appeso, il capitano e il vecchio marinaio. Si guardano soltanto: non si rubano, il porto è un colpo a parte
    ancora da fare (`docs/design.md`, «Il porto e le navi»).
  - **le cartine:** quella del quartiere ha i posti nuovi, il recinto e la riva; quella di Navi ha anche il porto con le
    navi, i magazzini, i pontili, il cantiere, le vigne, gli orti e il sentiero della torre. Il tratteggio dei cantieri
    non esce più dal bordo. Legenda nelle tre lingue.
- **File toccati:** `world/city/fuori.ts` (nuovo: oltre il limite), `world/city/angoli.ts` (nuovo),
  `world/navi/prati.ts` (nuovo), `world/city/pianta.json` (sei luoghi, tipo `spiaggia`), `world/navi/layout.ts` (la quota
  fuori dal quartiere; navi, pontili e magazzini come dati), `game/mapModel.ts`, `docs/mappa/pianta-nuova.svg`
- **Si sposta:** siepi, ciuffi d'erba, fiori e qualche albero del quartiere: il loro caso dipende dai posti in pianta.
- **Lavoro di altri:** i modelli del porto sono di fred, rimasti com'erano; la pianta di Navi è di Davide.
- **Restano senza posto:** `figlio-grande` (aspetta la sua meccanica nelle villette), `cassette-posta`,
  `passerella` alzata, `caviale` da solo (roba da rubare), `facciata-ballatoio` e `cane-cortile` (già scartati).
- **Provato:** un controllo automatico di ogni pezzo nuovo contro strade, palazzi e altri pezzi; foto nel gioco
  di ogni posto e delle due cartine; un fotogramma costa 5–8 ms sul PC di Phil; prove, tipi, compilazione e piante
- **Non provato:** in più persone; su un computer lento.
