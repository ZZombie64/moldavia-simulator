# 2026-12-17 · garage-blender · Phil (con Claude)

## Cosa ho fatto

Phil: «zio Tolea rimane uguale di forma e faccia ma rifagli i vestiti» e «rifai tutto il garage bene con lo stesso
stile però».

- `blender/garage/garage.py` (nuovo, con `blender/persona/fredkit.py` come gli altri modelli della mappa): un
  costruttore per ogni modello del garage, disegnato in coordinate del gioco. Si lancia senza aprire Blender, anche
  per un solo id, e con `--foto` fa le foto.
- **Lo Zio Tolea:** testa, naso, baffi, occhi e mani con gli stessi numeri di prima, e il corpo a uovo uguale. Vestiti
  nuovi: fufaica trapuntata col collo di pelo e i bottoni, la maglia a righe nello scollo, le maniche fino alle mani,
  calzoni e scarponi, la coppola a spicchi con la visiera; lo sgabello a quattro gambe.
- **L'arredo:** banco col pannello forato e gli attrezzi, morsa, cassetta aperta e radio da campo; lavagna con la
  cornice, il portagessi e la lampada a braccio (la luce vera resta in codice); bancone fatto con la porta coricata e
  tutta la sua roba; la merce dello Zio con la mensola sul muro dietro di lui; scaffalatura con gomme, latte e
  marmitta; tavolino col panno verde; calendario e gagliardetto; armadio coi vestiti, le grucce e la valigia;
  carrello, compressore, cavi e mucchio di rottami.
- **I pezzi che si muovono:** ponte (pedana bugnata `pezzo_piano`, forbici `pezzo_forbice-a/b` col perno a 4,5 cm, le
  guide per terra), colonnina, saracinesca a doghe ondulate col «13» a spruzzo fuori, pulsantiera, interruttore, neon
  e lampadina (`pezzo_acceso`/`pezzo_spento`).
- Stessi id, ingombri, scatole d'urto (`col_`), punti (`punto_piano`) e perni di prima; nel catalogo il `build` di
  ognuno ora è `k.model(…)`. Restano in codice lo sporco, le strisce, i manifesti, l'intonaco, le ragnatele, la bacheca
  dei trofei e la roba che sta anche in città (`docs/assets.md`).

## Parti di altri che ho toccato

- `client/src/assets/catalog/citta/garage.ts` (scritto da Phil): il `build` di 19 modelli, tolti `YELLOW` e
  `GARAGE_DOOR` rimasti senza uso. `LIFT_BAR` resta (lo usa `carLift.ts`).
- `client/src/assets/catalog/persone/persone.ts`: lo Zio Tolea, tolti `C` ed `EYE_WHITE` rimasti senza uso.
- `docs/assets.md`: un paragrafo nel garage.

## Provato

- In mock: il garage di giorno con tutto al suo posto, lo Zio Tolea che vende («E · Uncle Tolea…»), il ponte che sale
  con le forbici che si aprono e la macchina sopra, l'officina, la saracinesca che scende, la luce che si spegne.
  Nessun errore nuovo in console (quelli di «modello non trovato» erano del caricamento prima di riavviare Vite).
- Foto dei modelli in Blender. `npm run typecheck`, `npm run build`, `npm run piante`.

## Non provato

- Due schede insieme. Le saracinesche degli altri garage della città (`city.ts` usa lo stesso modello) le ho viste solo
  in foto. Di notte, con la luce spenta, solo una foto.
