# Una botta al secondo per oggetto trasportato

- **Chi:** Davide, con Claude
- **Ramo:** `botte-una-al-secondo`
- **Cosa cambia per chi gioca:** un oggetto trascinato o lanciato che sbatte contro muri e mobili fa rumore (e il
  tonfo) al massimo una volta al secondo: strisciarlo contro il muro non fa più una raffica di rumori. Ogni oggetto ha
  la sua pausa.
- **File toccati:** `client/src/items/grab.ts` (`BUMP_QUIET_MS` 1000 e `lastBump` per corpo, in `knock`),
  `docs/design.md`.
- **Lavoro di altri:** `items/grab.ts` (di Phil): `knock` chiama `impact` come prima, solo non più di una volta al
  secondo per lo stesso oggetto; la velocità d'urto (`hitVel`) si aggiorna sempre. Il paragrafo «La roba pesante si
  trascina» in `docs/design.md` (di Phil, [deciso]): solo il rumore degli urti, su richiesta di Davide.
- **Provato:** typecheck, build.
- **Non provato:** in gioco.
