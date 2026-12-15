# Bambini che sentono solo a bruciapelo, roba trasportata più silenziosa

- **Chi:** Davide, con Claude
- **Ramo:** `bimbi-sordi`
- **Cosa cambia per chi gioca:** i bambini delle culle piangono solo se il rumore lo fai entro 1 m da loro (prima 7 m).
  La roba trasportata che sbatte contro muri e mobili fa un quinto del rumore di prima (il suono che si sente resta
  com'era).
- **File toccati:** `client/src/items/cribs.ts` (`HEAR_R` da 7 a 1), `client/src/game/night.ts` (`BUMP_NOISE` 0,2
  nell'urto di `createGrab`), `docs/design.md`.
- **Lavoro di altri:** il paragrafo «La roba pesante si trascina» in `docs/design.md` (di Phil, [deciso]): solo il
  rumore degli urti, su richiesta di Davide.
- **Provato:** typecheck, build.
- **Non provato:** in gioco.
