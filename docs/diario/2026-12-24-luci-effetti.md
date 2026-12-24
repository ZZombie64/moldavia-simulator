# Filtro della cassetta ed effetti rifatti

**Chi:** Phil (con Claude) · **Ramo:** `luci-effetti`

**Cosa cambia per chi gioca, il filtro (`client/src/render/vhs.ts`):**

- via le strisce diagonali nelle stanze buie: la grana era fatta con `fract(sin(…))`, che dopo qualche minuto di partita
  diventa un disegno regolare; adesso il caso è a numeri interi;
- i bordi non sono più a scalini né a pettine: quattro prove per punto, e le righe ondeggiano insieme alle vicine invece di
  tremare ognuna per sé. Cartelli e facce si leggono da più lontano;
- il colore sbava meno sulle cose piccole; il nero è quasi nero; meno buio negli angoli dell'immagine; grana più fiacca;
- la banda di tracking passa ogni tanto (una volta ogni quaranta secondi circa) invece di stare sempre a schermo;
- il diaframma non insegue più i lampi degli spari; l'ombra negli angoli non sporca le cose illuminate dalla torcia.

Restano le 240 righe uguali per tutti, il disturbo negli urti con la sua opzione, niente bloom.
