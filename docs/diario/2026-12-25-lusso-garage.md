# Il lusso nel capannone

**Ramo:** `lusso-garage` (parte da `furgone-di-navi`) · **Chi:** Phil con Claude

- **Biliardo 3.000, televisore gigante 2.800, insegna al neon 2.200** [chiesti da Phil; prezzi: proposta]. Si comprano dallo
  Zio Tolea solo col capannone, una volta sola, e non servono a niente: si vedono nel salotto.
- **Dove sta:** prezzi in `LUXURY` (`shared/src/garage.ts`), posti in `client/src/garage/luxury.ts`, modelli in codice in
  `client/src/assets/catalog/citta/lusso.ts`. Il neon fa luce davvero e resta acceso anche a lampade spente.
- **Acquisti:** in `server/src/garage.ts` lusso e pezzi del furgone passano dallo stesso `pay`.
- **Documenti:** aggiornati anche design e colpo in banca con garage, furgone e spese facoltative.
- **Prove:** `server/test/garage.test.ts`; comprati e guardati in gioco.
