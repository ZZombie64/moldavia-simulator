# Orizzonte attorno al quartiere

- **Chi:** XVII, con Claude
- **Ramo:** `orizzonte`
- **Cosa cambia per chi gioca:** oltre la scarpata non c'è più solo il colore del cielo: si vedono gli altri quartieri
  di Chișinău, le colline e la torre della TV, in plastilina. Seguono l'ora come il resto (luce e foschia della
  plastilina): chiari di giorno, rosati al tramonto; quando si fa buio si passa alla veduta di notte, con le finestre
  accese, i lampioni e le luci rosse sulla torre.
- **File toccati:**
  - `client/public/orizzonte-giorno.png` e `orizzonte-notte.png` (nuovi): la veduta di giorno e di notte, generate con
    ChatGPT su fondo magenta e ritagliate. Tre giri della stessa veduta per fare il cerchio, la torre in uno solo,
    giunture sfumate. 4096 × 375.
  - `client/src/render/horizon.ts` (nuovo): un anello di 230 m che segue la videocamera (come il cielo, non ci si
    arriva mai e la vista di 260 m non lo taglia). Prende luce, nebbia e notte da `clayShared`.
  - `client/src/main.ts`: una riga per crearlo, accanto al cielo.
- **Lavoro di altri:** nessuna riga tolta. È l'unica cosa visibile senza `clayMaterial`: è un fondale dipinto, non un
  modello, ma usa le stesse uniform della plastilina. Lo stile lo decide Phil: da fargli vedere.
- **Provato:** typecheck, build, in mock dal menu (sera), di giorno ai bordi del quartiere in tre direzioni e di notte.
- **Non provato:** dentro Discord. Le due vedute non combaciano al pixel (le ha disegnate ChatGPT due volte): nel
  passaggio della sera, per un minuto, i palazzi si vedono un po' doppi.
