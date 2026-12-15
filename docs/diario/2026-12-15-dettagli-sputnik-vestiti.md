# Più dettagli allo Sputnik e al negozio di vestiti

- **Chi:** XVII, con Claude
- **Ramo:** `dettagli-sputnik-vestiti` (da `main`)
- **Cosa cambia per chi gioca:** stessi id, misure e collisori, ma più cose da guardare.
  - **Sputnik fuori:** sul retro la porta di servizio di ferro verde con la sbarra, il lucchetto, la lampada a gabbia
    accesa e lo scalino (ha il suo collisore), il contatore della luce coi cavi che salgono al tetto, la grondaia con
    le staffe e «ЗДЕСЬ БЫЛ ВАСЯ» col pennarello rosso; sul fianco destro il motore del frigo appeso al muro con la
    ventola e la macchia sotto; sul fianco sinistro i manifesti («ПРОДАМ ГАРАЖ», «КУПЛЮ») con le strisce da strappare;
    il numero civico sul pilastro; sul tetto toppe di catrame, sfiato, botola e l'antenna della televisione coi tiranti.
  - **Sputnik dentro:** l'orologio sopra gli scaffali di fondo, il calendario del 1996 dietro Filipp, il regolamento
    col libro dei reclami accanto alla porta, l'estintore, la porta del magazzino con la tenda di strisce di plastica,
    tre strisce di carta moschicida coi moscerini, le canaline della luce e l'interruttore.
  - **Pezzi dello Sputnik:** sull'insegna lo sputnik d'argento con le antenne accanto alla scritta; sulla cassa il
    telefono rosso a disco col filo arricciato.
  - **Negozio di vestiti:** insegna con le lampadine lungo i bordi d'oro (accese); vetrata coi filetti d'oro negli
    angoli, il bollino «ИМПОРТ» e dietro il vetro il cartello rosso «РАСПРОДАЖА» appeso alle catenelle; stender coi
    dischi delle taglie; manichino col cappello a tesa, colletto, cravatta e fazzoletto d'oro; scaffale delle scarpe
    coi cartellini dei prezzi e le scatole impilate sopra; specchio con la sciarpa a righe sull'angolo; bancone con
    calcolatrice, quaderno con la penna, metro da sarto che pende e telefono nero.
- **File toccati:** `blender/sputnik/sputnik.py` e i `.glb`/`.blend` di `sputnik`, `insegna-sputnik`,
  `cassa-bilancia`; `blender/insegna-vestiti/negozio_vestiti.py` e i `.glb`/`.blend` di `insegna-vestiti`,
  `vetrata-vestiti`, `stender-vestiti`, `manichino`, `scaffale-scarpe`, `specchio-negozio`, `banco-vestiti`. Gli
  altri pezzi riesportati uguali li ho lasciati come in `main`.
- **Lavoro di altri:** nessun codice toccato; il guscio del negozio di vestiti (`world/city/clothesShop.ts`) resta in
  codice com'era.
- **Provato:** render in Blender di ogni pezzo; galleria (tutti si caricano); nel gioco in mock il retro dello Sputnik
  (la scritta si legge dritta) e il dentro di giorno con Filipp. Non provato: lo Sputnik di notte e il negozio di
  vestiti dentro al gioco (solo in Blender e in galleria).
