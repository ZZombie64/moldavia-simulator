# Il biliardo rifatto, i tappeti e l'auto messa da parte

- **Chi:** Phil, con Claude
- **Ramo:** `biliardo-nuovo`
- **Cosa cambia per chi gioca:**
  - il biliardo è un tavolo nuovo, vecchio e consumato (panno macchiato e rattoppato, legno graffiato), con la sua lampada. Si tira
    tenendo premuto e tirando indietro il mouse; col destro si dà l'effetto; SHIFT mira fine, SPAZIO dall'alto, R due volte
    rifà la piramide. Punti sulla lavagnetta, barra della forza, linea di mira col cerchio dove arriva la battente. Le palle
    cadono in buca e finiscono sulla mensola. La stecca di chi tira la vedono tutti
  - i tappeti dei garage non spariscono più nel pavimento
  - nel capannone l'auto che non si usa si vede con la sua vernice e i pezzi montati, come quando la si guida
- **File toccati:** `shared/src/billiards.ts` (fisica rifatta: sponde vere, bocche delle buche, rotolamento, effetto),
  `server/src/billiards.ts`, `client/src/garage/billiards.ts`, `billiardsHud.ts` (nuovo), `parked.ts`,
  `client/src/vehicles/car/still.ts` (nuovo), `client/src/world/garage/interior.ts`, `catalog/citta/lusso.ts`,
  `blender/biliardo/biliardo.py` (nuovo), `shared/src/carParts.ts` (`carPartsOf` anche per l'altra auto)
- **Lavoro di altri:** nessuno
- **Da sapere:** il pavimento dei garage è alto 3 cm (`FLOOR` in `interior.ts`): quello che è sottile va posato lì sopra. Messaggi
  cambiati fra client e server (`aim`, `shot`, `cue`): chi ha la pagina aperta da prima deve ricaricarla
- **Provato:** nel gioco, con un secondo giocatore finto: una partita intera fino alla vittoria, turni, stecca dell'altro, vista
  dall'alto, R, luce spenta; berlina e auto della fuga messe da parte con tutti i pezzi; i tappeti
- **Non provato:** il biliardo col controller; i suoni a orecchio; due persone vere; in Discord
