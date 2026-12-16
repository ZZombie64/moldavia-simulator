# Giacche coi dettagli, scarpe e cappelli rifatti, due cappelli nuovi

- **Chi:** Phil, con Claude
- **Ramo:** `giacche-dettagli`
- **Cosa cambia per chi gioca:** ogni giacca ha i suoi dettagli: tuta con cappuccio, cerniera e coste; pelle con
  revers e tasche a cerniera; bomber con coste grosse, fodera arancione e tasca sulla manica; cappotto con revers
  larghi e taschino; Navi con cerniera e tasche sul petto. Si tingono col colore scelto nell'armadio. Scarpe nuove:
  tomaia tonda, suola bianca, lacci, calzino scuro sotto i jeans (le tre scarpe dell'armadio cambiano solo la tomaia).
  Cappelli rifatti appoggiati sulla testa (non galleggiano più) e due nuovi in fondo all'armadio: basco (70 lei) e
  cappello da pescatore (50 lei), prezzi [proposta] in `docs/design.md`.
- **File toccati:** `blender/pupazzo/vestiti/` (`dettagli.py` e `scarpe.py` nuovi, `capi.py`, `rifai.py`),
  `pupazzo-base.glb` (36 463 vertici), `client/src/assets/catalog/persone/persone.ts` (cappelli), `shared/src/gear.ts`
  (due cappelli in fondo, gli indici vecchi non si spostano), `docs/design.md`, `docs/assets.md`, README del pupazzo.
- **Lavoro di altri:** i cappelli in `persone.ts` (fatti prima in codice) sono stati riscritti con le stesse forme e
  colori; nessun pezzo del codice del gioco che sceglie i vestiti è cambiato.
- **Provato:** foto in Blender in piedi e accucciato; nella galleria (`/assets.html`) un pupazzo per ogni cappello e
  ogni giacca, con le scarpe dei tre colori; typecheck e build.
- **Non provato:** comprare i cappelli nuovi dall'armadio in partita con due schede; il cappuccio in prima persona.
