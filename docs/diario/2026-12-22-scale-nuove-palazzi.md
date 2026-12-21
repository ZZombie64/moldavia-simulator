# Ogni palazzo ha la sua scala, e due scale nuove

- **Chi:** Phil, con Claude
- **Ramo:** `scale-nuove-palazzi`
- **Cosa cambia per chi gioca:**
  - nessuno dei 16 palazzi che si aprono ha più la scala semplice a due rampe: portinaia al 10, 7 e 2; scala crollata
    al 18, 8 e 15; ballatoio al 16, 14 e 17; chiocciola con l'ascensore al 19, come prima;
  - la scala col pozzo (9, 1 e 5): tre rampe attorno a un vuoto. Dalla ringhiera ci si cala la roba fino in fondo o ci
    si salta, ma sulle scale ti sentono anche il piano di sopra e quello di sotto;
  - la scala passante (4, 3 e 6): una rampa lunga e dritta per piano, il corridoio accanto e una seconda uscita sul retro;
  - la barricata chiude solo la rampa crollata: prima chiudeva anche quella che arriva da sotto, e al 18 il pianerottolo
    del quinto piano non si raggiungeva dalle scale nemmeno a barricata sfondata. Il mucchio di macerie si sale senza
    incastrarsi.
- **File toccati:**
  - `blender/scale/interne.py` (nuovo): `scala-pozzo`, `scala-passante`, `uscita-retro`; `blender/scale/crollata.py`:
    barricata larga 1,4 invece di 2,8, urti delle macerie lisci;
  - `client/src/world/city/pianta.json` e `plan.ts`: il tipo di scala di ogni palazzo; `shared/src/items.ts`:
    `COLLAPSED_STAIRS` anche per l'8 e il 15;
  - `client/src/world/city/stairwell.ts`, `building.ts`, `city.ts`: le due scale, la porta sul retro (chiusa le notti
    che il palazzo è chiuso), niente balconi finti dietro al ballatoio;
  - `client/src/world/nav.ts`: la milizia sulle scale nuove; non salta più l'attacco della scala esterna del ballatoio;
  - `client/src/game/galleries.ts`, `barricades.ts`, `night.ts`: ringhiera del pozzo, barricata stretta, rimbombo.
- **Lavoro di altri:** i tre tipi di scala sono di fred (modelli) e Davide (gioco); la barricata di fred è la stessa,
  tagliata alla larghezza della rampa. La chiocciola del 19 non è toccata.
- **Provato:** in locale, da solo. A piedi, seguendo i percorsi della milizia, dalla strada all'ultimo piano e
  ritorno in tutti e 16 i palazzi (nel 10 il ritorno si è fermato sul portone: la milizia mi aveva arrestato); l'uscita
  sul retro di 4, 3 e 6, e che a palazzo chiuso (il 4) sia sbarrata; la barricata intera che ferma e quella sfondata che
  fa salire; il salto nel pozzo dal primo e dal secondo piano; il rimbombo (al 9 sentono tre piani, al 7 uno).
  `npm run piante` su tutte le 214 case.
- **Non provato:** in più giocatori; calare davvero un oggetto trascinato nel pozzo (provati la scritta e il punto dove
  arriva); la milizia vera sulle scale nuove; quanto pesa sui computer lenti.
