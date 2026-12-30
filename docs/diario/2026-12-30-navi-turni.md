# Le case di Navi coi turni

- **Chi:** Phil, con Claude
- **Ramo:** `navi-turni`
- **Cosa cambia per chi gioca:** a Navi le case dei portuali si svuotano e si riempiono secondo il turno in fabbrica. Chi fa la
  notte esce fra l'1:20 e l'1:35 e pedala via; chi fa la sera torna fra le 2:25 e le 2:50. Da fuori lo dicono la finestra
  accesa, la bicicletta al portone, la tuta stesa e le scarpe sul pianerottolo. Se rientra e trova la porta aperta si sveglia
  tutto; se la si accosta (E sulla porta aperta) non si accorge di niente. Per le scale saluta, ma se avete roba in mano
  corre a telefonare. Dallo Zio Tolea, col ponte pagato, 100 lei per sapere tre case vuote e fino a che ora. Una notte su
  quattro è quella della paga: buste nei cassetti, più mogli sveglie, rientri più tardi.
  Nelle villette: il figlio grande torna ubriaco dal bar, cantando; se trova la porta aperta o il cane sparito sveglia
  tutti, se no crolla davanti al televisore e lascia la porta non a chiave. Alla festa si rubano anche due casse di vino
  (160 lei l'una) e il maiale arrosto (210). Alle 2:30 il televisore resta col fruscio e copre meno i passi
- **File toccati:** `docs/turni-navi.md` (il documento), `shared/src/shifts.ts` e `items.ts` (orari, roba),
  `server/src/room/{residents,homes,shops}.ts` (rientro, porta accostata, soffiata), `client/src/npc/commute.ts` (la strada),
  `client/src/npc/shiftSigns.ts` (i segni da fuori), `client/src/npc/residents.ts`, `client/src/items/loot.ts` (l'anta che si
  richiude), `client/src/game/{villaTv,villas,villaGates,party}.ts`, `client/src/game/map/` e `night/paperMap.ts` (la carta), `blender/turni/`
- **Lavoro di altri:** l'idea dei turni è di Davide (`docs/design.md`); le case e la strada degli operai erano già di Navi:
  cambiata solo la luce delle finestre delle case dei portuali, che adesso è quella vera
- **Provato:** nel gioco in due, nello stesso computer: chi esce, saluta e pedala via; rientro con la porta aperta, accostata
  e coi ladri per le scale; gli avvisi (bicicletta, portone, chiave); chi si addormenta e la finestra che si spegne; la porta
  accostata che si chiude anche per l'altro; la soffiata comprata da uno e vista da tutti sulla carta; il figlio che rientra, visto da fuori e
  da dentro, e steso sul tappeto; il maiale preso da uno, la rissa vista dall'altro; il fruscio; `npm run prove`,
  `piante`, `garage`
- **Non provato:** la notte della paga giocata dall'inizio alla fine (è nelle prove automatiche); il maiale e
  le casse portati fino alla base; il figlio che trova la porta aperta o il cane sparito (prove automatiche); partite su computer diversi;
  se orari, prezzo e quantità di roba sono giusti da giocare
