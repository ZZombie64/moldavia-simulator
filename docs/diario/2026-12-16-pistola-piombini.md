# La pistola a piombini da Prigozhin

- **Chi:** Davide, con Claude
- **Ramo:** `pistola-piombini`
- **Cosa cambia per chi gioca:**
  - Prigozhin vende la pistola a piombini (150 lei, nessun grado), solo all'Armato; come le altre prende il posto
    dell'arma che hai. 30 piombini, fa «pof» invece del botto: quasi niente rumore, niente lampo né bossoli.
  - Uccide solo i cani (di casa e randagi): vanno giù in ragdoll e restano giù, contano per i trofei dei cani.
  - Le persone colpite (abitanti, passanti, agenti) urlano e non si fanno niente. Un abitante colpito capisce che è finta.
  - Puntata, la gente alza le mani come con una vera. Chi ti vede sparare (lo calcola chi spara col cono di vista degli
    abitanti, e chi ha le mani su ti guarda già) capisce che è finta: abbassa le mani e fa come se non fossi armato
    (va al telefono, ti insegue…). Per tutta la notte non alza più le mani.
  - Ai bambini non fa niente (Davide aveva chiesto che restassero a terra come i cani: non l'ho fatto, niente bambini
    morti).
- **File toccati:** `shared/src/gear.ts` (arma `piombini`, `BB_GUN`, offerta e posto unico), `shared/src/armsDealer.ts`,
  `shared/src/index.ts` (`saw` nel messaggio `shot`), `server/src/room.ts` (`bbShot`, `fakeGun`, `aim`),
  `server/src/game.ts`, `client/src/game/night.ts` (sparo, suoni, urla, messaggi), `client/src/game/hud.ts`,
  `client/src/npc/residents.ts` (`witnesses`), `client/src/combat/gunfx.ts`, `client/src/combat/shooting.ts`,
  `client/src/characters/viewmodel.ts`, `client/src/characters/remotePlayers.ts`, `client/src/items/inventory.ts`,
  `client/src/npc/militia.ts`, `client/src/audio/sfx.ts` (`bb`, `scream`), `client/src/assets/catalog/oggetti/arsenale.ts`
  (`pistola-piombini`), `docs/design.md`, `docs/assets.md`.
- **Lavoro di altri:** righe aggiunte in file di Phil (`night.ts`, `room.ts`, `residents.ts`, `gunfx.ts`, `hud.ts`,
  `sfx.ts`, `militia.ts`); cambiato solo `shooting.ts` (il controllo dei muri vale per ogni arma che non sia la
  doppietta, com'era per la pistola).
- **Provato:** typecheck, build; copione sul server (acquisto, cane ucciso, abitante colpito vivo e al telefono, bambino
  intatto, mani su a chi non ha visto, telefono dopo averti visto sparare, niente più mani su, altro abitante mani su);
  in gioco (mock) il modello in mano, il messaggio e il contatore dei piombini.
- **Non provato:** un colpo vero in gioco su un cane o una persona (la banda di prova non ha soldi per comprarla), due
  schede.
