# Chi sta su un mezzo è più grande e si siede come si deve

- **Chi:** Phil, con Claude
- **Ramo:** `persone-sedute`
- **Cosa cambia per chi gioca:** i compagni in auto non sembrano più dei bambini sul sedile, e ogni mezzo ha la sua posa:
  - berlina e auto della fuga: un po' stravaccati, chi guida con le mani sul volante, gli altri con le mani sulle gambe;
  - motorino e moto col sidecar: a grandezza naturale, mani sulle manopole, piedi sulla pedana o ai lati del motore;
  - furgone delle armi: mani sul volante grande, anche l'autista che si tira giù.
- **Perché erano piccoli:** per farli stare sotto il tetto si contava sempre il cappello più alto del gioco (il colbacco),
  anche se non lo portava nessuno. Adesso si conta quello che uno ha addosso. Berlina: da 0,61 a 0,78; auto della fuga: da
  0,54 a circa 0,72; motorino da 0,8 a 1. Col colbacco in testa in auto si è ancora un po' più piccoli (0,69 e 0,63).
- **File toccati:** `client/src/characters/sit.ts` (nuovo: le pose, una per posto, e gomiti e ginocchia che si piegano da soli
  per arrivare al punto), `characters/puppet.ts` e `assets/pupazzo.ts` (via la vecchia posa unica «seduto» e `fitSeated`),
  `vehicles/car.ts`, `vehicles/moped.ts`, `vehicles/sidecar.ts`, `heist/jobs.ts`, `assets/gallery.ts`, `docs/colpo-banca.md`
- **Lavoro di altri:** nessuno. I modelli non sono cambiati, e la visuale in prima persona neanche.
- **Provato:** foto di ogni mezzo tagliato di lato, davanti e da dietro, con vari cappelli. Nel gioco, con quattro giocatori
  finti: berlina, auto della fuga, motorino, e la vista di chi sta dietro.
- **Non provato:** moto e furgone dentro una partita (solo nelle foto a parte), in movimento, e dentro Discord. Le mani non
  seguono il volante quando gira.
