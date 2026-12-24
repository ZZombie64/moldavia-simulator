# Le armi dei civili armati

**Chi:** Phil (con Claude) · **Ramo:** `civili-armati`

## Cosa cambia per chi gioca

- **Pistola nuova**, sul tipo della PMM russa: compatta, carrello tondo, ponticello grande, guance marrone-rosse.
- **Fucile nuovo:** doppietta da caccia con cani esterni, legno chiaro, ottone e cinghia rossa.
- **Si vede che è armato:** in giro tiene l'arma davanti al petto (prima pendeva lungo la gamba) e la canna ogni tanto
  luccica. Quando vi punta la porta alla spalla, la canna segue la vostra testa e il luccichio diventa rosso.
- **Avviso a schermo:** sotto il segnale compare «ARMATO»; se vi sta mirando, il riquadro rosso si riempie fino allo sparo.
- Il fucile a terra non è più lungo due metri.
- Le guardie dell'ufficio NAVI usano la stessa pistola e la stessa presa.

Non cambiano quanti sono armati, il tempo di mira (1,6 s) e il danno.

## File toccati

`client/src/npc/civilGun.ts` (nuovo), `client/src/npc/residents.ts`, `office.ts`, `client/src/game/shedGuards.ts`,
`night.ts`, `client/src/assets/catalog/oggetti/bottino.ts`, `client/src/items/itemModels.ts`, `client/index.html`,
`client/src/style.css`, `blender/bottino/armi_civili.py`, `blender/bottino-pistolaVecchia/`,
`blender/bottino-fucileCaccia/`, `docs/assets.md`, `docs/design.md`.

## Lavoro di altri

Gli abitanti armati e il nonno del capanno sono di Davide: cambia solo come si vedono. Il nonno del capanno resta spento;
nel suo codice la mira era girata di lato di un quarto, corretta.

## Scelte da confermare [proposta]

- In mano le armi erano più grandi del vero: tolto lo stesso giorno, vedi `2026-12-24-armi-misura.md`.
- La scritta «ARMATO» compare già quando un armato comincia a notarvi.

## Provato

Nel gioco, in due villette: pistola e fucile in giro e puntati, di fronte e di lato, l'avviso, lo sparo che uccide.

## Non provato

Le guardie dell'ufficio NAVI con la presa nuova, l'arma raccolta da terra, e in più persone.
