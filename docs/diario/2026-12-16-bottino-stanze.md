# Il bottino nelle stanze giuste, messo bene

- **Chi:** XVII (fred), con Claude
- **Ramo:** `bottino-stanze` (sopra `bottino-nuovo`)
- **Cosa cambia per chi gioca:** la roba in giro per casa sta dove ha senso: cetriolini e vodka in cucina, televisore
  in soggiorno o in camera, l'anello in camera o in bagno, il trapano in officina, nel corridoio o nello studio. Niente
  più cetriolini in bagno. E niente più roba mezza affondata nel piano dei mobili.
- **File toccati:**
  - `shared/src/items.ts`: `RoomKind`, `ITEM_ROOMS` (le stanze di ogni oggetto, in ordine) e `ROOM_NEAR` (dove va
    se lì non c'è posto, mai in bagno per ripiego).
  - `client/src/world/apartments/apartment.ts`: ogni `LootSpot` ha la sua stanza (quella della pianta che lo
    contiene, se no la più vicina).
  - `client/src/items/lootSpots.ts` (nuovo): `pickSpot`, la scelta del posto. Prima stava dentro `placeItems` in
    `items/loot.ts`, che ora la chiama. Il tipo di posto preferito (`PREFER`) è lo stesso di prima.
  - `apartmentPlans.ts` usa `RoomKind` da shared.
  - `scripts/controlla-piante.ts`: nuovi controlli. Segnala la roba affondata nel piano, quella dentro un mobile
    (un pezzo a meno di 10 cm sopra) e quella a terra davanti a una porta o all'ingresso. Conta su 12 notti quanta
    roba finisce nella stanza giusta.
- **Lavoro di altri:** alzati 23 posti per la roba nelle piante di Phil e Filippo (`apartmentPlans.ts`,
  `apartmentPlans2.ts`). Erano 2–8 cm sotto il piano vero del mobile: tavolini 0.47 → 0.53, cassettiere 0.9 →
  0.93/0.98, librerie 1.51 → 1.57, scrivanie 0.76 → 0.82. Anche il radiogrammofono in `furnish.ts`, 0.81 → 0.83.
  Cambia solo l'altezza, i posti restano dov'erano.
- **Provato:**
  - `npm run piante`: 76 case, tutto a posto.
  - Su 12 notti, 1924 oggetti nella stanza giusta e 90 in una vicina: trapano 43, cetriolini 21, pelliccia 17, il
    resto 1–3.
  - typecheck e build.
  - In gioco (mock, di notte): il barattolo di cetriolini sul frigo in cucina, nella famiglia; si può prendere.
- **Non provato:** le dieci piante nuove del ramo `piante-nuove`, che non è ancora in `main`. Quando si uniscono va
  rilanciato `npm run piante`, perché anche lì possono esserci posti affondati.
- **Dopo:** `main` ha preso `piante-nuove` (#117), così la PR andava in conflitto su `famiglia` in
  `apartmentPlans2.ts`. Ho tenuto la scrivania del bambino di #117 col suo posto per la roba. Coi controlli nuovi le
  dieci piante nuove avevano 15 posti affondati nel piano dei mobili (in `ripostiglio` uno di 18 cm, gli altri 3–6
  cm): li ho alzati in `apartmentPlans3.ts`. `npm run piante`: 76 case, 20 piante, tutto a posto; 1901 oggetti nella
  stanza giusta e 113 in una vicina.
