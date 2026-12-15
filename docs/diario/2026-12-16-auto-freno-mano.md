# Freno a mano vero, molle dietro, nervature del cofano

- **Chi:** XVII, con Claude
- **Ramo:** `auto-freno-mano`
- **Cosa cambia per chi gioca:** la leva del freno a mano fra i sedili davanti si alza finché chi guida tiene
  SPAZIO, e la vedono alzata anche i passeggeri (`CarState.hand`, nuovo e facoltativo). Le molle dietro stanno
  sopra il mozzo, più strette (fra il fianco della gomma e il passaruota del divano), non più dietro la ruota.
- **Blender:** in `berlina.blend` la leva era cucita nella `scocca`: ora è `pezzo_freno-mano` (perno sulla cerniera
  dietro, -0,286; 0; 0,408) col pezzo `freno-mano` dentro. Le nervature del cofano (`colore_carrozzeria.002`) hanno
  la posizione a zero: riesportando non volano più. `berlina-banda.glb` riesportato: stessi nodi e stesse posizioni
  di prima, più i due nuovi. Il `.blend` è salvato con Blender 5.3.1.
- **File toccati:** `blender/berlina/` (`.blend`, `.glb`, README), `catalog/veicoli/berlina.ts` (`SEDAN_PARTS.handbrake`,
  e il tag anche nella berlina di codice), `vehicles/car.ts` (leva, riga delle molle), `shared/src/index.ts`
  (`hand` nel messaggio `car` e in `CarState`), `server/src/room.ts` (`driveCar` lo copia).
- **Lavoro di altri:** `car.ts` e `room.ts` di Phil: poche righe.
- **Provato:** typecheck, build; nel browser, al volante: leva giù e su con SPAZIO, molla dietro sopra il mozzo, nervature
  sul cofano. La fisica del freno a mano non è cambiata (derapata e tenuta in salita come prima).
