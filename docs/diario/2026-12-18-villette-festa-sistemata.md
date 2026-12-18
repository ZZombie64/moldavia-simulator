# La festa di nozze sistemata

- **Chi:** Davide, con Claude
- **Ramo:** `villette-festa-sistemata` (lavoro 21 della lista di Davide, chiesto da Phil)
- **Cosa cambia per chi gioca:**
  - alla festa ognuno fa una cosa sua: mangia, chiacchiera, beve, fuma dietro il tendone, barcolla ubriaco; la banda
    suona davvero; durante la hora chi è seduto batte le mani, e il cerchio gira sempre più veloce e si stringe;
  - invitati, sposi, padrini, banda e nonna si colpiscono come gli abitanti (morti, ragdoll da sollevare, piombini
    che stendono), e uno sparo vicino alla festa fa scoppiare il caos;
  - due momenti per prendere le buste senza rissa: il brindisi (secondo 105, poi ogni due minuti, 20 secondi) e la
    hora dei padrini (una hora sì e una no, la seconda al secondo 165). Tutto dal seme e dall'ora della notte.
- **File:** `client/src/game/party.ts` (quasi tutto), `client/src/game/night.ts` (bersagli, colpi, caos per uno
  sparo vicino), `client/src/items/lift.ts` (corpi `invitato`), `server/src/room.ts` (colpo `guest` valido, caos),
  `shared/src/index.ts` (`ShotHit` guest, `BodyKind` invitato).
- **Lavoro di altri:** nessuno toccato oltre a quanto sopra (la festa era mia, PR 160).
- **Per le prove:** `night.debug.party` ha `debug()` (chi fa cosa e dove), `clock()`, `skipTo(t)` (manda avanti
  l'orologio della festa solo su quello schermo) e `caughtBy()` (chi ti ha visto).
- **Provato:** typecheck, build, piante. Nel gioco: i gesti (numeri di posizioni e braccia: ubriaco che pende di qua e
  di là, fumatore che va e torna, chi batte le mani); preso il regalo durante il brindisi e durante la hora dei
  padrini senza che nessuno gridasse; preso alla hora senza padrini, mi vede la famiglia e scoppia la rissa; sparato
  con la pistola a uno della banda: cade morto, ragdoll, caos; seconda scheda: stesso morto nello stesso posto e
  stesso caos.
- **Non provato:** i piombini su un invitato con due schede; il trascinamento del corpo di un invitato.
- **Durante il lavoro:** trovato e corretto a parte (PR 167) il salame di casa che piantava il gioco all'apertura
  della villetta della festa.
