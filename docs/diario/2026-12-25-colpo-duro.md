# Il colpo più duro: cercapersone, guardie, ondate, banca

**Chi:** Phil (con Claude) · **Ramo:** `colpo-duro`

## Cosa cambia per chi gioca

- **Stealth:** al cercapersone si risponde tre volte (prima due). Le guardie non si arrendono più: chi si vede puntare
  un'arma chiama subito. Da dietro si prendono come prima.
- **Loud:** pause corte (14 s fra ritirata e calma, prima 48), molti più militi (14 alla prima ondata da soli, prima 5).
- **Entrano da ogni parte:** porte, grate del soffitto, muri che saltano, con un avviso di due secondi.
- **Quattro piante nuove** della banca, fatte per essere attaccate da più lati.
- **Scudo:** circa 34 colpi per spaccarlo (prima 14), poi ha il doppio della vita. **Tank:** quasi il doppio della vita, più
  corazza, quattordici colpi in testa per la visiera (prima sei).
- Un gruppo medio arriva all'oro una volta su due, da uno a cinque.

## File toccati

`shared/src/heist.ts`, `heistPlan.ts`, `index.ts`, `server/src/heist.ts`, `assalto.ts`, `client/src/heist/` (`bank.ts`,
`interior.ts`, `hud.ts`, `guardAnim.ts`, `guardTalk.ts`), `client/src/assets/catalog/navi/banca.ts`, `blender/banca/varchi.py`,
`blender/grata-soffitto/`, `blender/varco-muro/`, `scripts/partite.ts`, `piante-banca.ts`, `server/test/`.

## Provato

- Prove automatiche, e 24-60 partite simulate per ogni numero di giocatori: all'oro fra il 40 e il 60%.
- 400 piante generate: nessuna con guai.
- Nel gioco, da soli: stealth, cercapersone, grate e varchi che saltano, scudo e tank.

## Non provato

- A più giocatori veri: le percentuali vengono da giocatori finti.
