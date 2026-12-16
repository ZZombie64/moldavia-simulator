# Filipp Rotonov rifatto in Blender

- **Chi:** Phil, con Claude
- **Ramo:** `commesso-sputnik`
- **Cosa cambia per chi gioca:** il cassiere dello Sputnik ha un look nuovo, preso da una foto di riferimento di
  Phil:
  - capelli castani lunghi e mossi fino a metà schiena, con la riga in mezzo;
  - cappotto nero di lana lungo fin sopra il ginocchio, con le spalle morbide, il colletto alto sul dolcevita, la
    cucitura in mezzo alla schiena e lo spacco;
  - jeans grigi che cadono sulle scarpe;
  - scarpe da ginnastica blu con la suola bianca.

  Sopra il cappotto tiene il grembiule unto di sempre, col laccio al collo, il tascone e il fiocco dietro. Restano la
  faccia stanca, i baffi e la barba sfatta.

- **File toccati:**
  - `blender/filipp-rotonov/filipp.py` (nuovo): fa il `.glb` e il `.blend`. Usa le forme di
    `blender/pupazzo/vestiti/forme.py`.
  - `blender/filipp-rotonov/filipp-rotonov.glb`: 29 000 vertici, 1,7 MB (prima 0,4).
  - `blender/filipp-rotonov/filipp-rotonov.blend` (nuovo).
  - `blender/persona/persone.py`, `blender/persona/README.md`, `docs/assets.md`, un commento in `persone.ts`.
- **Lavoro di altri:** Filipp l'aveva fatto fred in `blender/persona/persone.py`. Da lì ho tolto solo la riga che lo
  esportava, così rilanciando lo script delle persone non si sovrascrive quello nuovo. Il suo `ROTONOV` e
  `x_grembiule` restano. Il modello nuovo tiene i nomi che il gioco usa, cioè `pezzo_gamba-s/d` (coscia e stinco),
  `pezzo_braccio-s/d` e `pezzo_gonna` (falde e grembiule sotto la vita), e le misure delle persone: anca 0,62,
  spalle 1,20, testa 1,53.
- **Provato:** typecheck, build. Foto in Blender da cinque lati, con le facce girate nascoste come nel gioco. Galleria.
  Nel gioco, dietro la cassa dello Sputnik.
- **Non provato:** Filipp a terra (ragdoll) e seduto: oggi non succede, ma i pezzi sono quelli giusti.
