# Modelli della mappa, giro 4: recinti, strade e pezzi dei negozi (righe A)

- **Chi:** XVII, con Claude
- **Ramo:** `modelli-recinti` (parte da `modelli-verde`)
- **Cosa cambia per chi gioca:** niente per ora: sono modelli nuovi, in galleria, pronti per chi monta la mappa.
- **Cosa c'è** (tutti in Blender, `blender/<id>/`, righe in fondo a `catalog/citta/esterni.ts`):
  - `steccato` da 2 m (`intero`, `storto`, `assi-mancanti`), `cancello` (`pedonale` 1 m, `carraio` 3 m,
    `scardinato`; l'anta è un pezzo, `tag anta`, col perno sul cardine), `muro-cemento` a pannelli coi rombi
    (`intero`, `scritto` con scarabocchi senza lettere, `rotto` col buco per passarci).
  - `ponticello` (`strada`: 12 m sul fosso e 8 di carreggiata, con cordoli e ringhiera; `passerella` di assi da 6 m),
    `tubi-calore` fasciati (`dritto` 6 m, `angolo`, `arco` che passa a 5 m sopra la strada, `rotto` con l'erba verde
    dove scalda), `cordolo` da 2 m (`sano`, `rotto`, `interrato`).
  - `insegna-negozio` col disegno e niente scritte (pane, chiave, forbici, croce, pesce, gomma, boccale, busta,
    bilancia), `serranda-negozio` (`sana`, `ammaccata`, `scritta`), `vetrina-negozio` (`piena` di roba, `vuota`
    impolverata, `rotta` col cartone).
- **Come si mettono:** i pezzi lunghi corrono lungo z, come la ringhiera, e si mettono uno dopo l'altro (steccato e
  cordolo ogni 2 m, muro ogni 3, tubi ogni 6). Insegna, serranda e vetrina hanno il retro contro il muro (x 0), il
  davanti verso +x e l'origine in basso.
- **Misure cambiate:** il ponticello è 12 × 8 invece di 12 × 14 (8 m bastano per due corsie e i marciapiedi); l'arco
  dei tubi è un pezzo da 12 m.
- **File toccati:** le nove cartelle in `blender/`; righe nuove in fondo a `catalog/citta/esterni.ts` (non in
  `assets/index.ts`, che sta cambiando Davide); `docs/assets.md`.
- **Lavoro di altri:** nessuno.
- **Provato:** typecheck, build; tutte le varianti in galleria.
- **Non provato:** passarci sopra in macchina (ponticello) e a piedi (passerella); le scatole d'urto in gioco.
