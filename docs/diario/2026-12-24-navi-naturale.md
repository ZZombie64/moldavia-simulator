# 24 dicembre 2026: i civili si muovono come persone

**Chi:** Phil (con Claude) · **Ramo:** `navi-naturale`

## Cosa cambia per chi gioca

- **Camminano davvero:** le ginocchia si piegano, le spalle vanno al contrario del bacino, il passo è lungo quanto la strada fatta. Ognuno ha il suo (nonne, operai, bambini…). Vale per chiunque abbia le gambe: anche giocatori, guardie e abitanti.
- **Vanno da qualche parte:** partono piano, si fermano (orologio, sigaretta, due parole), si voltano e poi ripartono. Tengono la destra, salutano, guardano chi passa e guardano te.
- **Navi più viva:** coppie che chiacchierano camminando, gente al chiosco col bicchiere, pescatori sulla banchina, una donna che spazza la piazza, commissioni dai portoni, borse della spesa.
- **Chi sta fermo non è più una statua:** municipio, chiesa, mercati, ufficio, panchine, portinaie, invitati della festa, commessi dei negozi, venditore d'armi, guardiani del ponte e del porto. Respirano, parlano a turno, gesticolano, si girano.
- **Zio Tolea** respira, guarda chi arriva al bancone, annuisce, spiega con la mano, tamburella, fa spallucce. Il modello è lo stesso [deciso da Phil].

## File toccati

- Nuovo `client/src/npc/acting.ts`: orari di chi cammina, turni di parola, gesti, `FIGURES` (chi sta fermo in città), `createTolea`.
- `client/src/characters/wobble.ts`: la camminata; le molle vanno a passi corti, così non scappano con pochi fotogrammi.
- `client/src/npc/`: `life.ts`, `navi.ts`, `places.ts`, `office.ts`, `residents.ts`. `client/src/game/`: `porters.ts`, `party.ts`.
- `client/src/world/`: `city/market.ts`, `city/clothesShop.ts`, `city/city.ts` (`marketOpen`), `garage/open.ts`, `garage/interior.ts`, `navi/navi.ts`: le persone passano da `FIGURES`.
- Catalogo: `borsa-spesa`, `bicchiere-vino`, `canna-da-pesca`; `zio-tolea` ha i nomi dei pezzi (stesso file di Blender).

## Lavoro di altri

Nessun file di Davide o di fred riscritto. Tutto segue ancora l'orologio del server: ogni giocatore vede la stessa scena.

## Scelte da confermare [proposta]

- Quanto spesso si fermano, salutano e vanno in coppia.
- Chi c'è a Navi: chiosco, tre pescatori, la donna che spazza, le commissioni dai portoni.
- I gesti di Tolea.

## Provato

Nel gioco, da solo: passanti nelle due città, coppie, chiosco, pescatori, spazzina, mercato di Navi, ufficio, negozio di vestiti, municipio, venditore d'armi, Tolea. Nessun errore in console. Tutta la vita di strada costa circa 0,7 ms a fotogramma.

## Non provato

Guardati da vicino: portinaie, abitanti di notte, invitati della festa, chiesa, Sputnik, guardiani del ponte e del porto (caricati senza errori). In due giocatori insieme.
