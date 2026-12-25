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

**Cosa cambia per chi gioca, gli effetti:**

- tutto il fumo e la polvere passano da `client/src/render/smoke.ts`, un solo disegno a istanze: grumi di plastilina con la
  luce vera, che si aprono, rallentano, si stendono a terra e si sfilacciano. Prima erano palle di vetro grigio;
- spari: lampo e vampa nuovi, scintille che rimbalzano, bossoli come prima, intonaco che continua a cadere dal buco, fori
  diversi su intonaco, legno e ferro. Con le raffiche la polvere si dirada: il bersaglio resta in vista (il poco fumo
  delle 9 mm è una scelta di Phil);
- sangue: schizzi, gocce e pozze nuovi. I fori e le macchie prima finivano sotto i bitorzoli del muro e non si vedevano;
- vetro degli sportelli: ogni coccio cade fin dove deve, sul bancone o per terra (prima restavano a mezz'aria, all'altezza
  del bancone);
- mina: fiammata, terra che salta, fumo che resta. Nebbiolina rossa, lacrimogeno e cofano che fuma usano lo stesso fumo;
  il lacrimogeno copre il cerchio che fa male (`GAS.r`) e si vede tutto anche con la grafica bassa;
- acquario: spaccandolo l'acqua si rovescia;
- mezzi: marmitta (azzurra per il motorino), polvere sullo sterrato e sul prato, gomma bruciata di traverso
  (`client/src/vehicles/wake.ts`); chi corre sulla terra alza un filo di polvere;
- foglie e cartacce nel vento attorno a chi guarda (`client/src/render/litter.ts`), niente con la grafica bassa;
- falene: solo attorno ai lampioni, piccole, scure, illuminate dalla lampada; in casa al massimo una, vicino a una
  lampadina accesa. Prima giravano a grappoli, accese da sole, anche attorno alle luci degli appartamenti;
- sigaretta nuova: tirando, la brace si accende al suo posto (prima si staccava dalla punta).

**Per chi ci lavora:** `blender/spari/spari.py` rifà tutti i modelli piccoli (lampi, fori, sangue, schegge, foglia,
sigaretta). `fumo-rosso` non c'è più. Il materiale del fumo è quello di `clay.ts` con quattro righe cambiate: se in
`clay.ts` cambia una di quelle, il gioco si ferma all'avvio e dice quale. Restano in codice `bossolo`, `scia-colpo`,
scintille, gocce e `fumo-abitacolo`: sono pochi pixel.

**Provato** nel gioco vero, da solo, con gli strumenti di sviluppo: spari e fori in casa e in garage di notte con la torcia,
vetro degli sportelli, lacrimogeno in banca (anche con la grafica bassa), cofano che fuma nella fuga, berlina su
sterrato, asfalto e di traverso, motorino di giorno, passi, foglie, acquario, falene, sigaretta. **Non visto:** sidecar,
furgone e auto da rubare, i mezzi guidati da un altro giocatore, una partita in più persone.

**Toccati file di altri:** `main.ts`, `game/night.ts`, `heist/bank.ts`, `heist/escape.ts`, `npc/streetBodies.ts`,
`assets/index.ts`; solo i pezzi che fanno fumo.
