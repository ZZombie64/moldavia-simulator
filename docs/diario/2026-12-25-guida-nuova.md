# Guida rifatta e traffico sul ponte

- **Chi:** Phil, con Claude
- **Ramo:** `guida-nuova` (dentro c'è `traffico-ponte`)
- **Cosa cambia per chi gioca:** l'auto di fuga coi pezzi al massimo non va più in testacoda da sola e non si pianta su strada
  piana. Moto, furgone, auto da rubare e scooter strisciano contro i muri e non restano incastrati nei vicoli. Il furgone di
  serie fa 46 km/h, col motore rifatto arriva davvero agli 80 promessi (prima 61). Sul ponte di Navi nessuna auto appare o
  sparisce.
- **File toccati:** `vehicles/car/wheels.ts` (nuovo: molle, tamponi, gomme), `car/driving.ts`, `car/chassis.ts`, `car/data.ts`;
  `vehicles/glide.ts` (nuovo: la guida di moto, furgone e auto da rubare), `vehicles/probe.ts` (terreno e muri, prima in
  `rideKit.ts`), `sidecar.ts`, `moped.ts`, `gangVan.ts`; `npc/traffic.ts`, `npc/navi.ts`, `npc/life.ts`; prove in
  `server/test/guida.test.ts` e `server/test/traffico.test.ts`.
- **Lavoro di altri:** guida, pezzi e Navi sono in buona parte di fred e Davide. Tenuti: motore, cambio, pezzi e i loro
  numeri, impennate e cadute dello scooter, quantità di traffico e precedenze.
- **Provato:** guidatore automatico a caso nel quartiere, stesse corse con guida vecchia e nuova e 8 oggetti nel baule. Auto
  di fuga coi pezzi al massimo, circa 20 minuti: sbandate senza urto da 10 a 0, ribaltamenti da 4 a 2, mai bloccata.
  Accelerazione, punta e frenata uguali a prima, e uguali a 60, 100 e 144 fotogrammi. Moto, furgone e auto da rubare: 240
  corse a testa. Traffico: 186 secondi, da 18 fra comparse e sparizioni sul ponte a nessuna.
- **Non provato:** in più persone, col controller, in una fuga vera dalla banca con la milizia dietro, il traino del
  furgone. Un muretto di 45 cm preso forte fa ancora saltare l'auto. Il filobus passa sul ponte senza fili sopra.
