# Pedoni rifatti in Blender, tre persone nuove, chi dorme, Filipp Rotonov

- **Chi:** XVII, con Claude
- **Ramo:** `pedoni-blender` (sopra `walkman-nuovo`)
- **Cosa cambia per chi gioca:** le persone del quartiere sono fatte in Blender, con la cura del pupazzo della banda:
  occhi col bianco e la pupilla, sopracciglia, naso, orecchie, bocca, guance; mani col pollice, scarpe con la suola,
  colletti, bottoni, tasche. Nonna col fazzoletto in testa e la spilla, nonno con la coppola, i baffi bianchi e le
  medaglie, uomo col maglione fatto a mano, donna col cardigan e il rossetto, bimbo con la maglietta e la stella.
  Tre nuove: **operaio** in tuta (berretto di lana, barba sfatta, chiave inglese), **studente** (occhiali, bomber,
  zaino), **donna col fazzoletto** a fiori, il cappotto e la borsa a rete con la pagnotta e l'anguria. Girano con gli
  altri; di notte due operai tornano dal turno.
- **Chi dorme:** la testa è quella delle persone (occhi chiusi): nonna con la cuffia da notte, nonno col berretto a
  punta e il pon pon (russa), ubriaco col naso rosso e la barba. Il resto del corpo e la coperta non cambiano.
- **Filipp Rotonov** (`filipp-rotonov`, richiesta di Davide): capelli lunghi lisci con la riga in mezzo, barba
  sfatta, baffi neri, maglia scura, grembiule unto con chiazze di grasso e di sugo, mani nere. `market.ts` lo mette
  al posto di `persona` `capellone` (che ora dà lui).
- **File toccati:** `blender/persona/` e `blender/filipp-rotonov/` (nuovi), `catalog/persone/persone.ts` (`person`
  prende il modello e i colori, e lo mette seduto o a terra), `catalog/persone/abitanti.ts` (testa di chi dorme),
  `npc/life.ts` (tre tipi in più fra i passanti), `world/city/market.ts` (una riga), `docs/assets.md`.
- **Lavoro di altri:** `life.ts` e `market.ts` di Phil, poche righe. Quali persone girano lo decide Phil: basta
  togliere i nomi da `kinds` in `life.ts`.
- **Provato:** typecheck, build, `npm run piante` (tutto a posto); in galleria in piedi, di schiena, mentre cammina
  (gambe e braccia girano attorno all'anca e alla spalla), seduti, per terra (legati) e a letto/sul divano.
