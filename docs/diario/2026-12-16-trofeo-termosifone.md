# 2026-12-16 · trofeo-termosifone · Phil (con Claude)

## Cosa ho fatto

Phil: «controlla che tutti gli achievement ci siano e funzionano». Ho riletto i 23 achievement di
`shared/src/trophies.ts` e controllato dove li dà il server (`server/src/room.ts`).

- **Termosifone in spalla** non si poteva prendere: era ancora segnato «quando ci saranno» (`soon`), ma i termosifoni
  ci sono già. Ora lo prende chi stacca un termosifone (`pick`), e la descrizione dice come si fa.
- **Pieno come un uovo** diceva «tutti e cinque nella berlina», ma i posti sono quattro (`CAR_SEATS`) e scatta a
  quattro: ho corretto la descrizione.
- Gli altri 21 hanno un punto nel server che li dà con la regola scritta nella descrizione: nessuna modifica.

## Parti di altri che ho toccato

- `trophies.ts` (Davide): due descrizioni e il `soon` del termosifone. `room.ts`: una riga in `pick`.

## Provato

- `npm run typecheck`, `npm run build`.

## Non provato

- Staccare davvero un termosifone in partita (serve la chiave a tubo o l'autista).
