# Effetti sonori rifatti

- **Chi:** Phil, con Claude
- **Ramo:** `effetti-sonori`
- **Cosa cambia per chi gioca:** gli effetti sonori non sono più bip e fruscii sintetizzati al volo ma campioni, quasi
  tutti con più varianti (passi, porte, spari, animali, voci, vetri, lamiere, trappole). Suoni nuovi per cassetto,
  nascondiglio, catena del cancello, barricata, telefono rotto, porta blindata buttata giù dal Forte, manette, torcia,
  borsa, cartina, manovella, ponte di Navi, bottoni dei menu, fiatone, cuore in gola e radio degli agenti. Ambiente
  nuovo: grilli e foglie di notte, uccelli e viale di giorno, acqua vicino al lago, ogni tanto un treno, una civetta o
  una nave; al chiuso arriva ovattato.
- **File toccati:** `suoni/` (il generatore, numpy), `client/src/audio/campioni.ts` (il lettore), `audio/sfx.ts`,
  `audio/suoni/` (effetti.mp3, effetti.json, letto-\*.mp3: 3,7 MB), e i ganci in `game/night.ts`, `npc/militia.ts`,
  `npc/life.ts`, `characters/player.ts`, `vehicles/car.ts`, `items/phones.ts`
- **Lavoro di altri:** canzoni, radio, banda della festa e il suono dei biscotti di Davide non toccati; motori,
  marmitte e gomme restano quelli del 17 dicembre
- **Provato:** ogni effetto misurato all'uscita del mixer (nessuno satura, picco massimo 0,88); in una notte vera torcia,
  cartina, borsa, cassetto, porta, catena, telefono, passi e fiatone; l'arrivo della milizia fino
  all'arresto (sirena, fischietto, radio, cuore, manette)
- **Non provato:** a orecchio (Claude non sente: il giudizio è di Phil), in più giocatori, dentro Discord, il ponte che
  si alza davvero
