# Il furgone della banda, rifatto da zero (il modello)

- **Chi:** Phil, con Claude
- **Ramo:** `furgone-modello`
- **Cosa cambia per chi gioca:** da solo niente: è il modello del furgone aggiustato, che diventa il terzo mezzo della
  banda (guida e regole stanno in altri rami). Cinque posti veri, vano di carico vuoto, due ante dietro, cofano che si apre
  sul motore, scaffali, portapacchi, alettone, minigonne, paraurti e presa d'aria.
- **File toccati:** `blender/furgone/` (script, `.blend` e `.glb`), `client/src/assets/catalog/veicoli/furgone.ts` (voci e
  misure `VAN_BODY`), `veicoli.ts` (le aggiunge al catalogo), `client/src/characters/sit.ts` (le pose dei cinque posti,
  `'furgone'`), `docs/assets.md`
- **Lavoro di altri:** `sit.ts` e `veicoli.ts`: solo aggiunte. Lo script riusa gli attrezzi della berlina e i cerchi
  dell'auto della fuga senza cambiarli. Il furgone vecchio (`van-armi`) resta per i colpi e il relitto
- **Provato:** il modello coi materiali del gioco (galleria e una pagina di prova): da fuori, da dentro, portelloni e cofano
  aperti, tutti i pezzi, i cinque pupazzi seduti, ruote sterzate e a fine corsa; facce rovesciate cercate con uno script;
  typecheck, piante, build
- **Non provato:** guidarlo, e le mani su leva, radio e manovelle: dipendono dagli altri rami
