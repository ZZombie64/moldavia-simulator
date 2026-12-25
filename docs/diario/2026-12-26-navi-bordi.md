# Confine, porto e ufficio di Navi rifatti in Blender

- **Chi:** Phil, con Claude
- **Ramo:** `navi-bordi`
- **Cosa cambia per chi gioca:**
  - i posti di blocco, le barriere, la rete (ogni tanto tagliata in basso), i container e le macerie sono modelli veri, arrugginiti
    e ammaccati; così il ponte sul lago, la banchina di pietra, le bitte e il cartello della città
  - l'ufficio NAVI: computer ingialliti con tre schermi diversi, sedie sfondate, schedari, server coi cavi di fuori, distributore,
    cucinino, lavagne, manifesti, coppe; all'insegna si è bruciata la V
  - la roba contro il muro sud dell'ufficio (server, schedari, manifesti, coppe) guardava il muro: ora guarda la stanza, e i
    manifesti stanno sui pilastri e non sulle finestre. Il cucinino era mezzo dentro il muro
  - il cartello dell'alt in fondo alle strade verso nord e verso sud guarda la città
- **File toccati:** `blender/navi/bordi.py` e `ufficio.py` (nuovi) coi modelli, `client/src/assets/catalog/navi/confini.ts`,
  `porto.ts`, `ufficio.ts`, `client/src/world/navi/confini.ts`, `ufficio.ts`, `docs/assets.md`, la todo
- **Lavoro di altri:** i pezzi e l'ufficio erano di Davide: misure, posti e scatole d'urto sono rimasti i suoi, tranne le cose
  girate o spostate qui sopra
- **Provato:** nel gioco, da soli, una cinquantina di viste (5–8 ms a fotogramma); percorsi, altezze e luci della città identici a prima
- **Non provato:** la scrivania e lo schedario nuovi dentro la banca durante un colpo; in più giocatori
