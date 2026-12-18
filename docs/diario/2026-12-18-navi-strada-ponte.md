# Navi: la strada attaccata al ponte

- **Chi:** Davide, con Claude
- **Ramo:** `navi-strada-ponte`
- **Cosa cambia per chi gioca:** fra il ponte levatoio e la strada di Navi non c'è più la striscia d'erba di
  traverso: l'asfalto continua dritto.
- **File toccati:** `client/src/world/navi/layout.ts`: la strada del ponte comincia sulla riva (x = 300), sopra la
  spalla del levatoio, invece che 6 m più in là. Il terreno lì era già in piano: era solo da dipingere.
- **Lavoro di altri:** nessuno.
- **Provato:** typecheck, build; in locale, dal ponte verso Navi: l'asfalto è continuo.
- **Non provato:** con due schede (cambia solo una strada dipinta, uguale per tutti).
