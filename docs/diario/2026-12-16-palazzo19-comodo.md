# 2026-12-16 · palazzo19-comodo · Phil (con Claude)

## Cosa ho fatto

Phil: «l'ascensore è troppo piccolo insieme alle scale e le scale hanno un qualcosa di strano, rendi tutto più
accessibile e comodo», «se metto oggetti nell'ascensore non scompaiano e scendano», «le scale devono chiudersi bene
all'ultimo piano».

- **Vano più grande** (`world/city/stairwell.ts`): la chiocciola del palazzo 19 è stirata in pianta di
  `SPIRAL_STRETCH` = 1,6. Vano dell'ascensore di raggio 0,96 (era 0,6), scala fino a 2,24 (era 1,4): gradini larghi
  1,3 m invece di 0,8, cabina di 1,25 m per lato invece di 0,78. Il vano scala del palazzo è largo 4,5 m
  (`stairHalfW`), gli appartamenti si spostano di 0,85 m in fuori (ci stanno: il palazzo è largo 42 m). Balconi
  (`building.ts`) e strade della milizia (`nav.ts`) seguono la nuova larghezza; la milizia sale a metà scala.
- **La stranezza**: i pilastri a gradoni negli angoli sporgevano sulla scala e stringevano l'ingresso. Ora il muro
  d'angolo segue il cerchio (40 fette sottili) e lascia il passaggio pieno.
- **Ultimo piano chiuso**: lì non c'è un giro di scala sopra, e mancava anche il pezzo piano davanti all'ascensore (era
  nel modello della scala): si camminava sul vuoto. Ora `closeTop` mette il pavimento da davanti all'ascensore fino a
  metà giro, con una ringhiera rossa dove si apre la scala che sale da sotto. Chiusi anche due spicchi vuoti fra il
  pezzo piano tondo e il pianerottolo dritto, a ogni piano, e le fessure fra le lastre della rete del vano.
- **I modelli di fred** restano quelli di Blender: `stampAsset` e `assetMesh` hanno l'opzione `stretch` (per asse,
  `assets/index.ts`); i collisori dei pezzi solidi la seguono (vale per pezzi girati solo attorno a y).
- **Cabina** (`world/elevator.ts`): cabina e porte dei piani stirate come il vano; pavimento, soffietto, porte e il
  controllo di chi finisce nel vano prendono le misure nuove.
- **Roba in ascensore**: chi chiama l'ascensore manda anche la roba posata in cabina (`items` nel messaggio
  `elevator`, `shared/src/index.ts`); il server (`room.callElevator`) la sposta al piano d'arrivo se è per terra al
  piano di partenza, e i client la disegnano in cabina mentre sale o scende (`elevator.carry`, `loot.grounded`). Prima
  restava al piano, sospesa nel vano, e sembrava sparita.
- Appartamenti e mobili: `npm run piante` è a posto con gli appartamenti spostati; i mobili nuovi di
  `catalog/casa/arredi.ts` sono già tutti usati da `furnish.ts` e dalle piante, non c'era niente da risistemare.

## Parti di altri che ho toccato

- `stairwell.ts`, `elevator.ts`, `nav.ts` (fred, palazzo 19): misure della chiocciola, angoli, ultimo piano, cabina,
  strada a metà scala. Tutto il resto uguale; le scale normali non cambiano.
- `assets/index.ts`: solo l'opzione `stretch`. `loot.ts`, `night.ts`, `room.ts`, `game.ts`: solo la roba in ascensore.

## Provato

- In mock, palazzo 19 aperto: raggi verso il basso su tutto il giro, a tre distanze, al piano terra, al 7° e all’8° (l’ultimo):
  scala piena dappertutto; all'ultimo piano pavimento fino alla ringhiera, poi il vuoto sopra la scala di sotto.
  Pianerottoli senza buchi (resta al massimo qualche centimetro contro i muri d'angolo).
- Una vodka posata in cabina al piano terra, ascensore al 3° piano: sale con la cabina (0 → 8,4 m) e la si trova lì a
  porte aperte. Foto della cabina più grande e dell'ultimo piano chiuso.
- `npm run typecheck`, `npm run build`, `npm run piante`, `npm run format`.

## Non provato

- Due schede insieme (la roba la sposta il server, quindi gli altri la vedono uguale).
- Un corpo che sta ancora cadendo sul pavimento della cabina quando parte: non viaggia con lei.
