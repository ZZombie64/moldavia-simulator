# Lo Sputnik, il minimarket sul viale

- **Chi:** Davide, con Claude
- **Ramo:** `minimarket-sputnik`, partito da `palazzi-girati` (va unito dopo #18 e #19)
- **Cosa cambia per chi gioca:** sul viale, fra il palazzo 7 e il chiosco, c'è lo Sputnik: un padiglione basso con le
  vetrine accese, la tenda rossa e l'insegna col satellite. Dentro scaffali, frighi, cassette e il bancone con Filipp
  Rotonov. Di giorno, guardandolo e premendo E, si comprano coi soldi della cassa alette di pollo (10 lei), acqua (5) e
  acquamelone (10); tutti vedono l'avviso di chi ha comprato. Di notte è chiuso. Fuori angurie, cassette, una panchina,
  una bici e un cassonetto; il piazzale di cemento arriva al marciapiede e lì non ci sono più siepi. Sulla mappa di carta
  è il rettangolo turchese, con la sua voce in legenda.
- **Deciso da Phil** (me l'ha confermato Davide): il negozio, la merce e i prezzi; il nome Sputnik al posto di una catena
  vera. **[proposta]**: cosa fa la roba comprata (per ora niente, resta nella spesa di ognuno, `pantry` nella banda).
- **File toccati:** nuovi `shared/src/market.ts` (posto, merce, prezzi), `server/src/market.ts` (classe `Market`, come
  `Garage`: di giorno, al bancone, coi soldi), `client/src/market/market.ts` (il cartellino), `world/city/market.ts`
  (l'edificio), `assets/catalog/negozi/negozi.ts` (l'insegna). Cambiati: `shared/src/index.ts` (messaggio `grocery`,
  `pantry`), `server/src/room.ts` e `index.ts`, `game/night.ts` (E sul cassiere, pannello), `world/city/city.ts` (lo
  Sputnik nei muri, nel terreno, niente siepi davanti), `terrain.ts` (`Footprint`), `game/mapModel.ts` e
  `client/index.html` (mappa e legenda), `style.css` (il cartellino usa lo stile dell'armadio), `docs/design.md`,
  `docs/assets.md`.
- **Lavoro di altri:** `night.ts`, `room.ts`, `mapModel.ts`, `style.css`, `index.html` di Phil: solo aggiunte, tranne
  il selettore dei pannelli in `style.css` che ora vale anche per `#market`. I modelli di fred (`catalog/citta/`) non li
  ho toccati: l'insegna sta in una cartella nuova, `catalog/negozi/`. Il padiglione è fatto a muri come i palazzi e il
  cassiere è una `persona` qualsiasi: se fred ne fa i modelli, prendono il loro posto.
- **Provato:** `typecheck`, `build`, `piante`; galleria degli asset. Di giorno: la scritta sul cassiere, il cartellino
  con i tre prezzi, due acquisti (cassa da 100 a 85, spesa salvata), E chiude; da lontano il server risponde «Bisogna
  essere al bancone», un prodotto inventato viene ignorato. Due schede: stessa posizione dello Sputnik, stessa cassa e
  spesa; di notte «chiuso» sia a schermo sia dal server. Mappa di carta e legenda. L'impronta della città cambia, ma
  solo attorno al negozio: 179 pezzi su 198 identici, quote diverse in 135 punti su 35.721.
- **Non provato:** dentro Discord; la milizia che insegue attorno allo Sputnik; il bancone usato è quello del
  ricettatore, con sopra autoradio e orologi: va bene per ora, ma un bancone da negozio vero sarebbe meglio.
