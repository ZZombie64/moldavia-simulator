# La damigiana pesa, la lavagna del covo scorre

- **Chi:** Davide, con Claude
- **Ramo:** `vino-pesante-lavagna`
- **Cosa cambia per chi gioca:**
  - **La damigiana di vino** (cantina delle villette) ora pesa 30 kg. Prima pesava quanto il suo ingombro, una
    casella: 2,5 kg. Il lancio è una spinta fissa divisa per il peso, quindi volava a circa 100 m/s; ora il Forte la
    lancia a circa 8 m/s, gli altri a meno di 3. Trascinata segue la mano più lenta, come il televisore.
  - **La lavagna al covo:** con tante soffiate la lista riempiva lo schermo e PRONTO finiva fuori. Ora la lista è alta
    al massimo un terzo dello schermo e scorre con la rotella. Sugli schermi molto bassi scorre tutto il pannello.
- **File:** `client/src/items/grab.ts` (una riga in `MASS`), `client/src/style.css`.
- **Parti di altri toccate:** nessuna riga cambiata, solo aggiunte.
- **Provato:**
  - typecheck e build;
  - nel browser la lavagna con 30 soffiate, a 897 e a 600 pixel di altezza.
- **Non provato:** il lancio della damigiana in gioco.
