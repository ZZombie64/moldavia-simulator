# Auto della banda, passo 1: guida più pesante e molleggiata

- **Chi:** XVII, con Claude
- **Ramo:** `auto-guida`
- **Cosa cambia per chi gioca:** la berlina pesa di più e si sente: si siede quando parte, si tuffa in frenata,
  si piega nelle curve e ondeggia una volta quando si ferma. Parte e frena un po' più piano.
- **File toccati:** `client/src/vehicles/car.ts` (solo numeri e un fine corsa del rollio), `docs/tabella-di-marcia.md`.
  Numeri: massa 1350 → 1600 kg (inerzia scalata con lei), molle `STIFF` 11 → 9, coppia ×1,09, barre antirollio
  [7000, 4500] → [4200, 2700], ammortizzatori un po' più liberi (compressione 1,9 → 1,3, estensione 2,5 → 1,5).
  Nuovo `ROLL_STOP`: oltre 8° di rollio una coppia riporta su la scocca anche quando la ruota di dentro si alza e le
  barre non lavorano; oltre 35°, o con meno di due ruote a terra, non fa niente (i ribaltamenti veri restano).
- **Lavoro di altri:** `car.ts` è di Phil; cambiati solo i numeri della guida e aggiunto il fine corsa, niente altro.
- **Provato:** a tempo simulato (solo fisica, 1/60 s per passo, cambio a 5000 giri), sul viale esterno, prima e dopo.
  Prima: 0–50 5,7 s, frenata da 79 km/h 33,8 m (come le misure di Phil), 70 km/h tutto sterzo 3,8°, 85 km/h 9,6°.
  Dopo: 0–50 6,2 s, frenata 39,9 m, muso giù in frenata 5,9° (prima 3,7°), 70 km/h tutto sterzo 7,3°, 85 km/h 9,1°,
  non si ribalta e torna dritta; dopo la fermata un'oscillazione e basta. A riposo le ruote restano dove stavano.
- **Non provato:** guidata a mano in partita (il browser di prova va a 4 fotogrammi al secondo); l'Autista (coppia
  ×1,55); inseguimento con la milizia (la velocità massima non cambia: in terza arriva comunque a 90 km/h).
