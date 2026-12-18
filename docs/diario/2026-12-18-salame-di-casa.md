# Il salame di casa che piantava il gioco

- **Chi:** Davide, con Claude
- **Ramo:** `salame-di-casa`
- **Cosa cambia per chi gioca:** prima, quando si apriva la porta di una villetta col salame in cantina (per esempio
  quella della festa, che è aperta), il gioco si piantava. Adesso il salame si vede e si prende.
- **Perché:** nella PR 163 (`villette-sistemate`) il salame di casa prendeva il modello del salame per il cane
  (`attrezzo`) con `k.model`, che però carica solo modelli di Blender, e quello è fatto in codice. Ora il salame è
  disegnato in codice in `catalog/oggetti/bottino.ts`.
- **Lavoro di altri:** nessuno.
- **Provato:** typecheck, build, e la notte della festa nel gioco: la villetta si apre senza errori.
- **Non provato:** due schede.
