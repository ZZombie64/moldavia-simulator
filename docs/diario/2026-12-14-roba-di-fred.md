# I mobili da frugare, il bottino e le borse di fred entrano in main

- **Chi:** Phil, con Claude
- **Ramo:** `roba-di-fred` (unisce `mobili-frugabili`, che contiene `casa-blender`, `bottino-blender` e `borse-piu-piccole`)
- **Cosa cambia per chi gioca:** dieci mobili si frugano tenendo E; frigo, vasca, armadio, pelliccia, samovar e altri hanno
  il modello nuovo; nelle borse ci sta circa il 45% di roba in meno.
- **Lavoro di altri:** è tutto di XVII. Modelli non toccati; corretto solo questo:
  - `items/drawers.ts`: nel mobile della TV e nella scarpiera la roba restava al buio sotto il ripiano e non si vedeva:
    ora finisce per terra lì davanti. Spostati in vista anche i secondi posti di comodino, scrivania, toeletta, secrétaire
    e credenza.
  - `apartments/furnish.ts`: un mobile da frugare si mette solo dove c'è posto anche da aperto (6 valigie su 47 si aprivano
    dentro il letto e la roba era persa).
  - `apartmentPlans*.ts`: vasca, frigo, baule e cucina spostati di pochi centimetri: i modelli nuovi sono un po' più grossi.
  - `scripts/controlla-piante.ts`: per i modelli di Blender guarda la superficie vera e non la scatola (11 falsi allarmi).
- **Provato:** tipi, build, `npm run piante` (76 case, tutto a posto); la roba dentro si vede e si raggiunge in piedi in tutti
  e 312 i mobili; con finti giocatori sul server: in due sullo stesso mobile o sullo stesso oggetto, chi entra dopo; nel
  gioco, di notte: frugato tenendo E, il mobile si apre, le banconote si vedono e si possono prendere.
- **Non provato:** due schede, una notte intera, riempire le borse piccole, dentro Discord, su un PC lento.
- **Da sapere, per Phil [proposta]:** i cassetti rendono molto: una casa povera passa in media da 139 a 348 lei, una ricca
  da 784 a 1153, e in una povera su tre c'è una collana o un'icona senza serrature. I numeri stanno in `DRAWER_LOOT` e
  `DRAWER_COUNT` (`shared/src/items.ts`). Restano ante aperte che entrano un po' nei mobili vicini.
