# Gli impiegati dell'ufficio NAVI

- **Chi:** Davide, con Claude
- **Ramo:** `impiegati-navi`
- **Cosa cambia per chi gioca:** l'ufficio NAVI è pieno di impiegati con le cuffie e il microfono, seduti: 28 alle
  postazioni da gioco del primo piano (le sedie spinte indietro restano vuote), uno in reception, il direttore, tre
  all'amministrazione, sei in sala riunioni. Davide ha mandato la foto di un call center: stessi capelli neri e pelle
  olivastra, baffi in tre su quattro, vestiti cambiati (camicie e polo di più colori, pantaloni scuri o jeans).
  Stanno fermi: non vedono e non chiamano nessuno.
- **File:**
  - `client/src/assets/catalog/navi/ufficio.ts`: l'asset `impiegato-navi` (la persona del quartiere, `uomo`,
    seduta, coi colori suoi, più baffi e cuffia).
  - `client/src/world/navi/ufficio.ts`: dove siedono; tre sedie in più all'amministrazione.
- **Parti di altri toccate:** `person` in `catalog/persone/persone.ts` (Filippo): i colori di pelle, vestiti e
  capelli ora si tengono se chi usa la persona li passa (`??=` invece di `=`). Nessuno li passava, quindi per tutti
  gli altri non cambia niente (stessi colori a caso, stesso ordine del generatore).
- **Provato:** typecheck e build; nel browser la sala da gioco piena e un impiegato visto davanti (faccia, baffi,
  cuffia). Non provato con due schede né su Discord.
