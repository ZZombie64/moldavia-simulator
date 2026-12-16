# 2026-12-17 · cucina-congelatore · Phil (con Claude)

## Cosa ho fatto

Phil: «gli oggetti nel congelatore non sono lootabili, poi spawna roba che non ha senso, aggiungi 3 item che
spawnano in cucina lootabili, minimo valore 50, e diminuisci dimensione di fisarmonica e macchina da scrivere del
20%, i modelli nuovi falli con blender», poi «rifai il modello della scaccia cani» e «sistema il cane, non si muove
… fai che non attacca subito».

- **Congelatore**: la roba stava sul fondo, sotto i pacchi gelati, e dentro la scatola per gli urti del congelatore
  chiuso (cotta nella casa, resta anche da aperto): non si vedeva e il raggio per prenderla si fermava sul
  coperchio. Ora sta sopra i pacchi (`items/drawers.ts`, INSIDE) e per la roba dentro i mobili `loot.target` guarda
  con un margine più largo (0,6 invece di 0,3).
- **Roba che non ha senso**: il server tira la roba dei cassetti senza sapere che mobili ci sono, e il client la
  metteva nel mobile `drawer % quanti`: nel congelatore finivano calzini e walkman. Ora `drawerFor` la sposta nel
  primo mobile della casa dove sta bene (`DRAWER_FITS`: congelatore, pensile, mensola delle spezie, mobile della
  cucina, mobile bar), uguale per tutti. Il server non cambia: per prendere la roba dei cassetti basta un mobile
  aperto in quella casa.
- **Tre oggetti della cucina** (`shared/src/items.ts`, `ITEM_ROOMS` solo cucina): barattolo di caviale nero (90 lei,
  anche nei cassetti: congelatore, pensile, mensola, mobile della cucina, mobile bar), tritacarne elettrico (65),
  pentola a pressione (55). Modelli in Blender, `blender/cucina/cucina.py` (con `forme.py` dei vestiti: il kit di
  fred non è nel repo).
- **Fisarmonica e macchina da scrivere** più piccole del 20%: dal loro `.blend`, con `blender/bottino/rimpicciolisci.py`;
  `size` ridotto uguale.
- **Scacciacani** (`pistola-piombini`) rifatta in `blender/cucina/cucina.py`: brunita, carrello con le righe, guance
  di bachelite, bomboletta col tappo d'ottone; stessa impugnatura e stessi punti `bocca` e `finestra`.
- **Il cane** (`items/traps.ts`): finché non sente nessuno gira per casa, dalla cuccia a un punto del giro della
  pianta e indietro, con le pause; a tempo (`Date.now`), quindi uguale per tutti. Quando ti sente ti corre addosso
  come prima, ma morde solo se gli resti vicino 2,5 secondi di fila (prima: dopo 2 secondi fissi da quando abbaiava).

## Parti di altri che ho toccato

- `drawers.ts`, `loot.ts` (fred e Davide): dove va la roba dei cassetti e il margine per prenderla.
- `traps.ts` (Davide): solo il cane. `bottino.ts`, `items.ts`: le voci nuove e due `size`.
- I modelli di fred `bottino-fisarmonica`, `bottino-macchinaScrivere` (rimpiccioliti) e `pistola-piombini` (rifatta,
  il vecchio è in `blender/arsenale/arsenale.py`, che ora non va più rilanciato per quel modello).

## Provato

- In mock: un caviale nel congelatore di a1-4-L, aperto il congelatore si vede e si prende (compare «E · take», in inglese), il server
  lo dà in mano e finisce nell'inventario col modello nuovo. Nei congelatori solo caviale e banconote.
- I cani: in 4 secondi quasi tutti si sono spostati (fino a 2,5 m), gli altri fermi ad annusare.
- Foto dei quattro modelli in Blender. `npm run typecheck`, `npm run build`, `npm run piante` (a posto; un po' di
  pentole e tritacarne finiscono nella stanza vicina quando in cucina non c'è posto, come i cetriolini).

## Non provato

- Il morso dopo 2,5 secondi, a mano. Due schede insieme per il cane che gira.
