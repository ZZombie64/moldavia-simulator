# Vestiti e braccia del pupazzo rifatti, semplici e lisci

- **Chi:** Phil, con Claude
- **Ramo:** `vestiti-rifatti`
- **Cosa cambia per chi gioca:** maglietta, stampe e tutte le giacche (tuta, pelle, bomber, cappotto, Navi) sono lisce,
  senza pieghe, aderenti al corpo, e non entrano nel corpo né in piedi né camminando né accucciati. Le braccia del
  pupazzo sono nuove: tubi lisci con la spalla a palla, niente più tubo che spunta dalla spalla.
- **File toccati:** `blender/pupazzo/vestiti/` (nuovo: `rifai.py` rifà braccia e vestiti ed esporta il glb; `braccia.py`,
  `capi.py`, `guscio.py` più gli attrezzi `forma.py`, `attrezzi.py`, `gioco.py`, `v_maglia.py`), `pupazzo-base.glb`
  rigenerato, `README.md` del pupazzo. Tolto il vecchio `vestiti.py`.
- **Lavoro di altri:** il vecchio `vestiti.py` (giacche, falde e bottoni del cappotto di fred, toppe della Navi) è stato
  sostituito su richiesta di Phil («ignora i vestiti che ci sono ora»). Tenuti i nomi dei pezzi, i colori base
  dell'armadio e le toppe della Navi (stessa scritta, bandiera, stemma, posizioni). Nel README tolte solo le righe sul
  vecchio script e cambiate due descrizioni (pelle senza revers, cappotto aperto davanti). Il codice del gioco non
  cambia. Il `.blend` non è toccato (è di Blender 5.3): braccia e vestiti si rifanno lanciando `rifai.py`.
- **Provato:** in Blender, con le pose del gioco rifatte in Python (riposo, passo, accucciato, accucciato camminando):
  il corpo non buca la maglietta (punti visibili da circa 1100 a circa 100 in piedi); foto di tutte le giacche in piedi
  e accucciate. Nel gioco in locale il glb si carica (18 063 vertici in tutto, sotto il limite di 65 536). Typecheck e
  build.
- **Non provato:** ogni giacca indossata nel gioco davanti all'armadio con due schede; da accucciati le cosce dei jeans
  toccano ancora la pancia come prima (è il corpo, non i vestiti).
