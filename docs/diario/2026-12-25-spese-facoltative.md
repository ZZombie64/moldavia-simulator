# Le spese facoltative

**Ramo:** `spese-facoltative` (parte da `attrezzi-usura`) · **Chi:** Phil con Claude

- **Quattro spese** [decise da Phil; numeri: proposta], in `shared/src/extras.ts`. Si pagano di giorno dalla cassa, valgono
  una volta e nessuno è obbligato: niente debiti né rate.
- **Per la notte**, dallo Zio Tolea: mazzetta alla pattuglia, 400 lei, la milizia ci mette 45 secondi in più ad arrivare.
- **Per il colpo**, sulla lavagna del colpo: basista 600 (la missione segna solo le cassette con l'oro), giubbotto 300 a
  testa (50 di vita in più), riserva come si deve 800 (se l'auto della fuga è andata ne aspetta una uguale e intera).
- **Quando finiscono:** la mazzetta all'alba; quelle del colpo quando il colpo finisce, bene o male. Se in banca non ci si è
  mai entrati restano pagate.
- **La vita piena** nel colpo si chiede solo a `heistHp`: prima il conto era scritto in cinque posti.
- **Prove:** `server/test/spese.test.ts`, e la riserva in `fuga.test.ts`.
