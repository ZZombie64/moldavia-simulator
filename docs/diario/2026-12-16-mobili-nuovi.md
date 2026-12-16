# Dieci mobili nuovi in Blender

- **Chi:** fred (XVII), con Claude
- **Ramo:** `mobili-nuovi`
- **Cosa cambia per chi gioca:** nelle case ci sono dieci mobili nuovi del 1996: divano letto coi braccioli di legno,
  letto a castello, box del bambino coi giocattoli, scaffale di ferro dello sgabuzzino (ruota, latte di vernice), e
  sei che si frugano tenendo E come gli altri: scrivania del bambino (cassetto e piano), specchiera dell'ingresso (due
  cassetti), mobile bar (lo sportello a ribalta con le bottiglie), congelatore a pozzo (fra i pacchi gelati), banco
  dello sgabuzzino (cassetto dei chiodi, pannello degli attrezzi) e mobile basso della cucina (cassetto delle posate,
  ante). Siccome le stanze si riempiono a sorteggio, le case cambiano un po' rispetto a prima (stesso seme per tutti).
- **File toccati:**
  - `blender/casa/mobili2.py` (nuovo) e i glb in `blender/<id>/`.
  - `catalog/casa/arredi.ts`: le dieci voci.
  - `shared/src/items.ts`: i sei mobili da frugare in `DRAWER_FURNITURE`; `items/drawers.ts`: dove sta la roba a mobile
    aperto, dove si guarda per frugare, il nome nel suggerimento (in due lingue).
  - `world/apartments/furnish.ts`: i mobili nuovi nelle liste delle stanze (soggiorno, cucina, camera, cameretta,
    officina, corridoio).
  - `docs/assets.md`, `docs/persone-nuove.md`.
- **Lavoro di altri:** `furnish.ts`, `arredi.ts`, `drawers.ts`, `items.ts`: solo righe aggiunte. Il nome
  `banco-lavoro` era già preso (il banco di `esterni.ts`, nelle piante e nel garage): il mio si chiama
  `banco-sgabuzzino`, quello vecchio non è toccato.
- **Provato:** galleria `/assets.html`, tutti e dieci con le varianti; `npm run piante` «tutto a posto» (lo scaffale
  degli attrezzi nel corridoio chiudeva la strada a un baule: nel corridoio non va, solo nello sgabuzzino). In mock,
  di notte: i mobili nuovi da frugare ci sono nelle case, si aprono col messaggio del server, e aperti si vedono
  (mobile della cucina in `a1-2-R`).
- **Non provato:** frugare tenendo E a mano davanti a ognuno; la roba dentro ognuno guardata da vicino; due schede.
- **Dopo:** il coperchio aperto del congelatore stava 7 cm dentro il muro e un graffio del piano del banco sporgeva
  dietro (la misura del mobile era 17 cm più profonda): sistemati tutti e due.
