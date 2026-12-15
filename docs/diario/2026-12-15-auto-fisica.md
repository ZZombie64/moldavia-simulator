# La guida rifatta come la vuole Phil

- **Chi:** Phil, con Claude (e due agenti)
- **Ramo:** `auto-fisica`
- **Cosa cambia per chi gioca:**
  - **I pezzi si sentono tanto** [deciso da Phil, 15 dicembre]: motore 1/2/3 coppia ×1,2/1,4/1,66 (prima 1,1/1,2/1,32),
    +500 giri al 3; marmitte 2 e 3 più coppia e giri; ruote 1/2/3 aderenza e freni ×1,15/1,3/1,5 (prima fino a
    1,25/1,15). Il pannello UPGRADE (`carBars`) è rifatto sui numeri nuovi: di serie circa un terzo, tutto al massimo
    vicino al pieno.
  - **Lo spoiler non toglie velocità:** resistenza 1,01 (prima 1,05); la spinta in giù ora è solo verso il basso,
    senza la parte lungo la velocità, quindi non frena.
  - **Trazione posteriore che si sente:** col gas giù in curva, nelle marce basse e sotto i 65 km/h, il dietro perde
    aderenza laterale e si allarga; più coppia, più scoda; gomme migliori la tengono. Dritti e veloci non fa niente.
  - **Ammortizzatori:** nuovo `damp` per livello (0,6 / 1,4 / 2,0 / 2,8) sul rilascio: di serie ondeggia, al livello
    3 si ferma quasi subito. Fine corsa del rollio coi pezzi morbidi a 9,2° (prima 11,5°, sopra il limite).
- **File toccati:** `shared/src/carParts.ts`, `client/src/vehicles/car.ts`, `docs/auto/README.md` (sezione 7),
  `docs/design.md`.
- **Lavoro di altri:** `car.ts` e `carParts.ts` sono soprattutto di fred (guida pesante e pezzi): tenuto tutto,
  cambiati i numeri dei pezzi e aggiunti smorzamento, sovrasterzo e spoiler nuovo.
- **Provato:** typecheck, build. Nel gioco (tempo simulato): 0–50 km/h di serie 6,5 s (target 6–7); caduta da
  0,3 m: ammortizzatori-0 −76/+27/−7 mm, ammortizzatori-3 −25/+14 (prima tutti i livelli uguali, circa −70/+28/−6);
  curva in 2ª a gas pieno: il dietro scoda di più col motore-3 che di serie, inclinazione 6–7°, sotto i 10°.
- **Non provato:** frenata da 70 km/h, velocità di punta con lo spoiler, stabilità sopra i 70 in 4ª misurata, due
  schede.
