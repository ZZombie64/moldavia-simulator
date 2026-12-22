# Il 70cc di Fred, e la milizia su tutte le scale

- **Chi:** Phil, con Claude
- **Ramo:** `motore-70cc-milizia`
- **Cosa cambia per chi gioca:**
  - Prigozhin vende a Fred (600 lei) il motore 70cc da corsa con la marmitta a espansione, fatti dalle foto di Phil. Si
    vedono sul motorino; il pezzo è in mostra su una cassa nel garage
  - col 70cc si va un po' più forte (0–50 in 3,0 s invece di 3,3, in cima ~106 km/h invece di ~95) e si impenna: SHIFT
    col gas. Troppo e ci si ribalta
  - il suono del motorino è più sportivo, e ancora più grosso col 70cc
  - la milizia insegue Fred in motorino come la macchina e lo arresta (barra, o a piedi se è quasi fermo)
  - gli agenti salgono per tutte le scale, entrano in soffitta e scendono in cantina dalla botola
- **Il difetto delle scale:** il percorso partiva sempre dal punto più vicino, che a metà rampa era spesso quello
  appena passato: a ogni ricalcolo (0,4 s) l'agente tornava indietro. Arrivava in cima solo alla chiocciola del 19, che
  ha i punti fitti. Ora ci si aggancia al tratto più vicino (`hook` in `world/nav.ts`), non al punto
- **Altri difetti corretti:**
  - il piede della scala esterna del ballatoio: gli agenti giravano contro il parapetto
  - il giro delle case passa due volte per gli stessi punti: ora sono uniti, sennò l'agente ripassava dal fondo
  - chi veniva arrestato in sella al motorino bloccava la fisica (il corpo toccato dopo averlo tolto)
- **Scelte:** la marca sul motore è inventata («Galossi»), perché il gioco è pubblico; la targa resta «FRED 50»; in
  sella Fred non passa per un passante, a piedi sì; prezzo e numeri sono proposte
- **Provato:** agenti finti che camminano con la fisica vera, su e giù, in tutti i 16 palazzi con la scala, 214 case, 11
  villette e le loro cantine; inseguimento e arresto veri in motorino e per le scale del 23; impennata tenuta 6 s e
  ribaltamento
- **Non provato:** in più giocatori; il suono a orecchio; il controller
- **File toccati:** `blender/citta/motorino.py`, `vehicles/moped.ts`, `npc/militia.ts`, `world/nav.ts`,
  `world/apartments/villa.ts`, `game/night.ts`, `audio/sfx.ts`, `shared/src/gear.ts`
