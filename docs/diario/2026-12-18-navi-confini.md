# Navi: strade che non sfarfallano e i confini della città

- **Chi:** Davide, con Claude (i modelli dei confini fatti da un agente in parallelo, riletti)
- **Ramo:** `navi-confini`
- **Cosa cambia per chi gioca:**
  - L'asfalto, la piazza e la banchina di Navi non sfarfallano più. Erano a un centimetro dal prato, dentro la
    plastilina che ribolle; ora sono come nel quartiere (`pavement.ts`): l'asfalto sullo strato `decal` a 4 cm, i
    marciapiedi gradini veri da 12 cm col cordolo e la collisione, interrotti agli incroci.
  - Navi non finisce più in una collina su cui si sale: a est il muro della fabbrica col cancello e i capannoni, a
    nord il deposito dei container e la recinzione, a sud due blocchi lunghi, il cantiere e la recinzione, in fondo
    a ogni strada un posto di blocco della milizia; sul lago le chiatte di traverso, sulla riva il canneto. Dietro
    ogni linea un muro invisibile continuo. Le colline fuori salgono piano oltre la recinzione (prima saltavano su di
    due metri appena fuori dalla città).
  - La terraferma di Navi è 20 m più lunga a sud, per i due blocchi; un terzo blocco a nord.
- **File toccati:**
  - `client/src/world/navi/navi.ts`: strade, marciapiedi, piazza e banchina rifatti; chiama `buildBorders`.
  - `client/src/world/navi/confini.ts` (nuovo): i confini.
  - `client/src/world/navi/layout.ts`: `EDGE`, `LAND.z1` 115, tre blocchi nuovi (in fondo all'elenco: i numeri
    degli altri non cambiano), il terreno fuori dalla terraferma.
  - `client/src/assets/catalog/navi/confini.ts` (nuovo): `transenna-milizia`, `new-jersey`, `sbarra-blocco`,
    `garitta-milizia`, `recinzione-rete`, `container`, `cartello-alt`, `cumulo-macerie`; registrati in
    `assets/index.ts` e in `docs/assets.md`.
- **Lavoro di altri:** usati com'erano i modelli di fred (muro di cemento, cancello, canne, chiatta, pontone, magazzino)
  e il fuoristrada e il milite. Niente di altri modificato.
- **Provato:** typecheck, build, `npm run piante`. In locale:
  - raggi ad altezza d'uomo da dentro Navi verso ogni bordo, dal lago verso nord e sud e dalla riva verso ovest:
    tutti si fermano sui confini;
  - in macchina dal ponte dentro Navi: l'incrocio con la strada del molo si passa liscio; contro il posto di blocco
    in fondo ci si ferma;
  - visti da terra e dall'alto il posto di blocco est e il deposito a nord.
- **Non provato:** di notte; con due schede (tutto fermo, dal generatore della città); i modelli nuovi nella galleria
  `/assets.html`.
