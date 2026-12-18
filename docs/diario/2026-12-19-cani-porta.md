# Il cane di casa non ti vede più dalle scale con la porta chiusa

- **Chi:** Davide, con Claude
- **Ramo:** `cani-porta`
- **Cosa cambia per chi gioca:** passando per le scale (Davide l'ha visto nel palazzo 7) i cani si svegliavano ancora
  prima di entrare. Ora, da fuori dal suo appartamento, il cane ti vede solo se la porta di casa è aperta; dentro casa
  è come prima.
- **Perché succedeva** (dopo `cani-vista`): la vista del cane usava il controllo dei muri degli abitanti, che non
  conta quello che si ha a meno di 30 cm. Così, davanti alla porta, la porta chiusa spariva. In più, dal balcone e da
  certi punti del pianerottolo, ti vedeva attraverso le finestre.
- **File toccati:**
  - `client/src/items/traps.ts`: `sees` da fuori casa vuole la porta aperta (`doorOpen`, parametro nuovo di
    `createTraps`).
  - `client/src/game/night.ts`: al cane un controllo dei muri con margine 0,02 e `loot.isOpen`.
- **Provato:** typecheck e build. Nel browser, nel palazzo 7 (14 appartamenti col cane):
  - Cane in ogni punto di casa e io in ogni punto camminabile fuori (scale, pianerottoli, balconi), porte chiuse:
    prima il cane mi vedeva in 11.634 combinazioni; col solo margine nuovo in 1632; adesso in 0.
  - Con la porta aperta, dal pianerottolo: il cane mi vede e si sveglia.
- **Non provato:** con due schede, e su Discord.
