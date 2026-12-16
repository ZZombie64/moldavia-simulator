# Accessori, pantaloni e canottiera rifatti

- **Chi:** Phil, con Claude
- **Ramo:** `vestiti-accessori`
- **Cosa cambia per chi gioca:** gli accessori dell'armadio non sono più scatolette, ma pezzi veri del pupazzo fatti in
  Blender. Si appoggiano al viso e ai vestiti e si muovono con lui:
  - occhiali da sole, tondi e a goccia, con le stanghette sopra le orecchie;
  - baffoni, la sigaretta con la brace;
  - la catena d'oro con la medaglia;
  - le cuffie del walkman sul colletto, col filo fino al walkman alla cintura;
  - la sciarpa a righe con le frange;
  - il borsello a tracolla;
  - l'orologio d'oro, gli anelli col sigillo rosso, i guanti di pelle col polsino.

  Orologio, anelli e guanti si vedono anche sulle mani in prima persona. I pantaloni sono lisci e hanno cuciture,
  tasche, patta, risvolto, passanti e cintura; si tingono come prima. La canottiera a righe è un capo vero, scollato,
  con le righe dritte.

- **File toccati:**
  - `blender/pupazzo/vestiti/`: `accessori.py`, `forme.py` e `pantaloni.py` nuovi. In `capi.py` la canottiera; la vita
    di magliette e giacche ora si rilegge dai pantaloni rifatti. `rifai.py` cambia l'ordine.
  - `blender/pupazzo/pupazzo-base.glb`: 62 600 vertici, 3,9 MB (prima 2,3).
  - `client/src/assets/pupazzo.ts`: indici a 32 bit oltre 65 536 vertici; gli accessori sulla testa spariscono nel
    proprio corpo in prima persona.
  - `client/src/characters/puppet.ts`: quali pezzi `Acc_*` e la canottiera mostrare.
  - `client/src/assets/catalog/persone/persone.ts`: tolti gli accessori fatti in codice; restano i cappelli.
  - `blender/pupazzo/README.md`, `docs/assets.md`.
- **Lavoro di altri:** in `persone.ts` ho tolto gli accessori fatti in codice: baffi, occhiali, catena, sigaretta,
  cuffie, sciarpa, borsello, orologio, anelli e guanti. Le righe erano per lo più di fred (FredXVII, 73 su 110). Ora li
  fa Blender, con gli stessi nomi e prezzi in `shared/gear.ts` (non toccato); i cappelli di fred restano in codice.
- **Provato:** typecheck, build. Foto in Blender (in piedi e accucciato) e in galleria di tutti gli accessori, dei
  quattro pantaloni e della canottiera. Il proprio corpo senza testa: niente occhiali, la sciarpa resta. Le mani in
  prima persona coi guanti, gli anelli e l'orologio. Il gioco in mock parte senza errori nuovi.
- **Non provato:** comprare e indossare gli accessori in una partita vera con due schede; la sciarpa e le cuffie
  guardando in giù in prima persona.
