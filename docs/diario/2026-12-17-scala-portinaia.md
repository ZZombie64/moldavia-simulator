# La scala con la portinaia: i modelli

- **Chi:** XVII (fred), con Claude
- **Ramo:** `scala-portinaia`
- **Cosa cambia per chi gioca:** ancora niente: ci sono i modelli della guardiola e della portinaia, la scala nel
  gioco la monta Phil (`docs/persone-nuove.md`, punto 7).
- **File toccati:**
  - `blender/scale/guardiola.py` e `blender/guardiola-portinaia/`: la guardiola a vetri (1,2 × 1 × 2,2), varianti
    `luce-accesa` e `luce-spenta` (la lampada da tavolo e la stufetta). Banco col registro, telefono a disco, lampada,
    radiolina, piantina; dietro la tavoletta delle chiavi, la mensola col bollitore, il golf appeso; sul vetro santini,
    calendario e il foglio dei numeri (`piatto_santini`). Porta sul fianco -z come `pezzo_porta` (perno sul cardine);
    vetri su `vetro_finestre` e `vetro_porta`. Urti: muro dietro, davanti, fianchi, banco, tetto; la porta no.
    Punti `punto_sedia` (a terra sotto il sedile) e `punto_telefono` (sulla cornetta).
  - `blender/persona/portinaia.py` e `blender/portinaia/`: la portinaia, fatta con `persone.py` (stessi perni
    `gamba-s/d`, `braccio-s/d`) più il pezzo `testa` col perno al collo. Varianti `seduta` (sedile a 0,45, l'anca 8 cm
    sopra come fa il gioco, origine a terra sotto l'anca, braccia un poco avanti) e `in-piedi` (la vestaglia è
    `pezzo_gonna`). Colori `pelle`, `maglia` (golf), `sotto` (vestaglia), `fazzoletto` nel catalogo.
  - `client/src/assets/catalog/citta/scalaPortinaia.ts`, `client/src/assets/index.ts`: le due voci.
  - `docs/assets.md`, `docs/persone-nuove.md`.
- **Lavoro di altri:** nessuno toccato; `persone.py` e `arsenale.py` usati come sono.
- **Provato:** anteprime in Blender (la portinaia seduta dentro la guardiola su `punto_sedia`: ci sta, le mani non
  entrano nel banco); in `/assets.html` tutte e quattro le varianti. `npm run typecheck`, `npm run build`.
- **Non provato:** nel gioco (non c'è ancora la scala). Seduta, il grembo della vestaglia è una forma sola: se il
  gioco la fa alzare va usata la variante `in-piedi`.
