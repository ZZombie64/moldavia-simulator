# La moto col sidecar delle villette

- **Chi:** Davide, con Claude
- **Ramo:** `villette-sidecar` (lavoro 17, ultimo pezzo del colpo 3 delle villette)
- **Cosa cambia per chi gioca:** una notte su tre, davanti al portichetto di una villetta, c'è la moto col sidecar
  di fred. Ci sale chiunque (E); col cancello col lucchetto chiuso resta lì, aperto si esce in retromarcia. Si guida
  con W, S, A, D (non si piega, accelerando tira verso la moto), fa un gran rumore, e se all'alba è dentro la base
  si vende a 900 lei; nel riassunto della notte compare come «Moto col sidecar».
- **Come:** `sidecarVilla` e l'oggetto `motoSidecar` (peso 0: mai nel bottino a caso) in `shared/src/items.ts`;
  `SidecarState` e i messaggi `sidecarRide` e `sidecar` in `shared/src/index.ts`; nel server la moto di stanotte
  (`room.sidecar`, nello snapshot accanto al motorino), `rideSidecar`, `driveSidecar`, `offSidecar` (chi esce, sale
  in macchina o viene arrestato scende) e la vendita in `finishNight`. Nel client `vehicles/sidecar.ts` (fisica
  semplice come una macchina a tre ruote, il pupazzo di chi guida per gli altri) e in `game/night.ts` salire,
  scendere, le scritte, il rumore. La moto c'è solo di notte e la crea `night.ts`.
- **Lavoro di altri:** `room.ts` (Phil): `offSidecar` accanto a `offMoped` nei tre posti dove si scende, e la moto
  nello snapshot; `finishNight` vende la moto prima di fare i conti. `bottino.ts`: la moto usa il modello di fred
  come il motocoltivatore. Niente cambia al motorino di Fred.
- **Provato:** typecheck, build, piante. Nel gioco: la moto davanti al portichetto, la scritta per salire, col
  cancello chiuso non esce, aperto esce in retromarcia; in strada sterza; portata dentro il garage, all'alba
  «Motorbike with sidecar · 900 lei»; con due schede l'altra vede la moto nello stesso punto e chi la guida seduto.
  Prima l'avevo messa nel corridoio di lato: ci si incastrava fra la casa e lo steccato, ed è per questo che ora
  è davanti al portichetto.
- **Non provato:** un viaggio vero guidato dalla villetta al garage (portata alla base per prova), la milizia
  davanti alla moto, il posto nel sidecar (non c'è).
