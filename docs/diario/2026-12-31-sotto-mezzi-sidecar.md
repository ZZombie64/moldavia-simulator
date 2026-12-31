# Il sotto dei mezzi e la guida della moto col sidecar

- **Chi:** Phil, con Claude
- **Ramo:** `sotto-mezzi-sidecar`
- **Cosa cambia per chi gioca:**
  - Quando un mezzo si ribalta, salta o sta in alto, sotto non è più una lastra liscia: pianale a nervature, telaio, coppa e
    cambio, albero di trasmissione, ponte, serbatoio, tubo di scarico, tubicini, fango. Ognuno il suo: l'auto della fuga, che
    tira davanti, non ha l'albero e ha le bombole delle sospensioni; il furgone ha le balestre e la ruota di scorta; il filobus
    il motore elettrico, le resistenze e le bombole dell'aria.
  - La moto col sidecar si guida in modo diverso: a destra il sidecar si alza, a sinistra scoda, gas e freno tirano da parti
    opposte, ha quattro marce. Le regole sono in `docs/design.md`, «La guida rifatta».
- **File toccati:** `blender/sotto-mezzi/` (nuovo: lo script, il `.blend` e otto `.glb`), catalogo dei veicoli e di Navi (ogni mezzo
  mette il suo sotto insieme alla scocca); `client/src/vehicles/threeWheels.ts` (nuovo), `glide.ts`, `sidecar.ts`;
  `shared/src/index.ts`, `server/src/room/bikes.ts`, `server/src/jobs.ts` (quanto è alzato il sidecar, per gli altri);
  `server/test/guida.test.ts` (quattro prove nuove).
- **Lavoro di altri:** le scocche non sono cambiate, i pezzi stanno in file a parte. Furgone delle armi, auto da rubare e barca
  si guidano come prima.
- **Provato:** nel gioco in due la moto: gas, curva a destra col sidecar alzato visto anche dall'altro, ricaduta, freno. Il sotto
  di berlina, auto della fuga, furgone della banda, furgone delle armi, pullmino e auto del quartiere.
- **Non provato:** la moto nella fuga dal colpo in banca con l'oro vero, col controller, e da chi gioca davvero: i numeri sono da
  sentire. Il sotto di filobus e fuoristrada della milizia è visto solo in Blender. La moto sotto era già dettagliata e non è
  cambiata; la barca nemmeno.
