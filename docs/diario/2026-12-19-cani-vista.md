# Il cane di casa ti vede o ti sente solo in casa sua; via il nonno del capanno

- **Chi:** Davide, con Claude
- **Ramo:** `cani-vista`
- **Cosa cambia per chi gioca:**
  - Il cane di un appartamento si sveglia solo se:
    - sei nel suo appartamento e abbastanza vicino (le distanze di prima: 3 m, 1,5 accucciato, 4,5 di corsa);
    - oppure ti vede: entro 7 m, davanti al muso, senza muri in mezzo.
  - Prima bastava esserci vicino anche dal pianerottolo, attraverso il muro.
  - Il cane alla catena delle villette è come prima.
  - Il nonno che dormiva nel capanno delle villette non c'è più: non si poteva colpire né sollevare. Dorme sempre in
    casa con gli altri.
- **File toccati:**
  - `client/src/items/traps.ts`: `DOG_SIGHT`, `DOG_FOV`, `sees`; il caso `cane` guarda `inApt` o la vista,
    tranne alla catena. `createTraps` prende `blocked` (il controllo dei muri degli abitanti).
  - `client/src/game/night.ts`: passa `sightBlocked` alle trappole.
  - `shared/src/items.ts`: `GUARD_ODDS` = 0 (il codice del nonno di guardia resta, spento).
- **Lavoro di altri:** la trappola del cane è di Phil (prima il controllo era solo la distanza); `createTraps` ha un
  parametro in più, facoltativo.
- **Provato:** typecheck e build. Nel browser, di notte:
  - Fuori dall'appartamento, a 2–3 m dal cane col muro in mezzo, girato dall'altra parte: 7 cani su 8 non si
    svegliano.
  - Dentro casa a 1,8 m: si sveglia (2 su 2).
  - In casa a 4,5 m, senza muri: si sveglia quando si gira verso di me (2 su 2).
- **Non provato:** con due schede.
- **Da capire:** uno degli 8 cani si è svegliato col muro in mezzo. Era subito dopo un teletrasporto da un altro
  piano; la vista da tutti i punti lì vicino risulta bloccata e non sono riuscito a ripeterlo.
