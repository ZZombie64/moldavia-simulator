# Tre case, tre cantine e le villette arredate

- **Chi:** Phil, con Claude
- **Ramo:** `ville-nuove`
- **Cosa cambia per chi gioca:**
  - c'è un tipo di villetta nuovo, la casa di paese col portico di legno, e le altre due hanno un esterno diverso
    (veranda a vetri; angoli di mattoni). I colori cambiano da casa a casa;
  - nella casetta la scala per la soffitta adesso si sale: ha due rampe, e di sopra c'è roba da prendere;
  - due cantine nuove, a volta con le botti e la distilleria a due stanze;
  - le stanze sono arredate meglio, e nei cortili ci sono latrina, catasta di legna, aiuole, pozzo, pergola e forno;
  - tutti i tipi di casa e di cantina ci sono sia nel quartiere sia a Navi.
- **File toccati:**
  - `blender/villette/case.py`, `cantine.py`, `arredi.py` (nuovi): 3 case, 3 cantine, 13 oggetti;
  - `shared/src/items.ts`: `villaKind` (chi ha cosa) al posto di `hasAttic`; una damigiana in più nella cantina a volta,
    un pezzo di rame in più nella distilleria;
  - `client/src/world/apartments/villa.ts`: arredo, soffitta, cortile, misure delle cantine;
  - `client/src/npc/residents.ts`: gli abitanti sulle due rampe; `client/src/game/night.ts`: lo scricchiolio;
  - `client/src/world/city/terrain.ts` e `client/src/world/navi/navi.ts`: lo scavo segue la cantina di ogni casa;
  - `scripts/controlla-piante.ts`: `npm run piante` controlla anche le villette.
- **Lavoro di altri:** la casetta e i mobili sono di fred, la pianta delle sei villette è di Davide. La casetta è rifatta
  in `case.py` con le stesse misure, finestre, botola e finestrella; mobili, cane, pollaio, capanno e festa sono rimasti.
- **Provato:** in locale, da solo. Le scale su e giù coi tasti in tutte le case che le hanno, nel quartiere e a Navi;
  finestrella e botola con tutte e tre le cantine (palazzi 136, 137, 138 e V1 di Navi), e che
  quelle chiuse restino sbarrate; le tre cantine a piedi; una madre sveglia che sale e scende le due rampe; la festa
  davanti alla casa col portico. `npm run piante` su tutte e 11.
- **Non provato:** in più giocatori; la milizia che entra nelle case nuove; quanto pesa sui computer lenti.
