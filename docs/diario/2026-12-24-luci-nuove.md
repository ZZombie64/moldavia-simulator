# Luci, ombre, cielo e filtro rifatti

- **Chi:** Phil, con Claude
- **Ramo:** `luci-nuove`
- **Cosa cambia per chi gioca:** ombre vere (sole, luna, torcia, fari, lampade), cielo con nuvole e stelle, angoli scuri, chiari
  che non si bruciano, diaframma automatico, polvere nella luce. L'immagine è a 240 righe per tutti: tolta l'opzione.
- **File toccati:** `render/` (clay, lights, shadows, sky, horizon, vhs, dust, quality), `main.ts`, `characters/player.ts` (la torcia
  parte dalla mano), `vehicles/car.ts` e `npc/militia.ts` (fari e torce a cono), `items/inventory.ts` (niente ombre di fuori),
  `combat/gunfx.ts`, `ui/settings*.ts`
- **Lavoro di altri:** torce e lampeggianti della milizia (cambiato solo dove punta la luce)
- **Provato:** giorno, alba, tramonto e notte in cortile; scale, case, garage, macchina, Navi, banca, inventario; le tre grafiche
