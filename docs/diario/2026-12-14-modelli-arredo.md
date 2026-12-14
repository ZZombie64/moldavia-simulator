# Modelli della mappa, giro 2: arredo di strada (righe A)

- **Chi:** XVII, con Claude
- **Ramo:** `modelli-arredo` (parte da `modelli-cestino`)
- **Cosa cambia per chi gioca:** lampioni del viale, panchine e cassonetti che ci sono già in città sono rifatti in
  Blender, con gli stessi id, varianti e ingombri; si vedono più tozzi e malmessi. Il resto è nella galleria.
- **Cosa c'è:**
  - `lampione` ↻: `acceso`, `rotto` (vetro mezzo staccato e un filo che pende), `storto` (nuovo, piegato e acceso).
    Zoccolo di cemento, fascia di ruggine, cappello di lamiera. La luce vera la mette il catalogo sul punto `luce`
    della testa, così segue anche il palo storto. Circa 120 triangoli.
  - `lampione-cortile` (nuovo), alto 4 m: `palla` di vetro e `cappello` di lamiera accesi (luce più bianca e debole
    di quella del viale), `spento`, `senza-testa` coi fili fuori.
  - `cassonetto` ↻ (colore `colore` come prima): `chiuso` (col sacco sopra), `aperto` e strapieno, `bruciato` col
    coperchio a terra, `senza-ruota` storto su un mattone. Il coperchio è un pezzo (`tag coperchio`) col perno
    sulla cerniera.
  - `panchina` ↻ (colore `assi` come prima): `sana`, `asse-mancante` (un'asse per terra), `cemento` (due blocchi e
    il sedile), `ribaltata` sullo schienale.
- **File toccati:** `blender/lampione/`, `blender/lampione-cortile/`, `blender/cassonetto/`, `blender/panchina/`
  (nuovi); le righe di questi quattro in `catalog/citta/citta.ts` ed `esterni.ts`; `docs/assets.md`.
- **Lavoro di altri:** il catalogo è di Phil, ma cambiano solo le righe di questi modelli. La prima variante resta
  quella di sempre, quindi `streets.ts`, `courtyards.ts` e `building.ts` (di Davide e Phil) non si toccano: chi fa la
  mappa può cominciare a usare `storto`, `aperto`, `asse-mancante` e il lampione da cortile.
- **Provato:** typecheck, build, `npm run controllo`; in galleria tutte le varianti, il coperchio aperto, i lampioni
  accesi.
- **Non provato:** in città di notte (quanto si vedono le luci nuove); urti contro le scatole nuove.
