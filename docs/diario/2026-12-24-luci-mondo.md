# Il mondo fatto dal codice, più vissuto

- **Chi:** Phil, con Claude
- **Ramo:** `luci-mondo`
- **Cosa cambia per chi gioca:** strade rattoppate con crepe, buche e macchie d'olio; marciapiedi con lastre rotte;
  erba spelacchiata e terra battuta nei cortili; facciate con colature sotto i davanzali, umido alla base, intonaco
  caduto sui mattoni e scritte a mano; tetti di catrame con toppe e ruggine; lo stesso a Navi, dove strade, piazza e
  marciapiedi erano a tinta unita. Dentro: ogni palazzo ha la sua vernice a mezza parete, scrostata sulla mano di prima,
  col numero del piano a pennello, le scritte, i soffitti bruciati dai fiammiferi; ogni stanza ha la sua carta da parati
  (a righe, a rombi, a teli che non combaciano), assi o linoleum per terra, piastrelle in bagno, finestre col telaio,
  soffitti gialli con gli aloni d'acqua. Al cantiere fermo ci sono i solchi dei camion, il fango secco e il cemento
  versato; il fosso ha l'acqua torbida con le alghe; al mercato le lastre sono storte e spaccate. L'ufficio NAVI e il municipio hanno i muri sporchi, e nell'ufficio una luce ogni
  coppia di neon. Pianta, urti, porte, bottino e serrature sono quelli di prima.
- **File toccati:** `client/src/world/grime.ts` (macchie, colature, crepe e scritte come strato sottile),
  `client/src/world/city/facciata.ts` (dove metterle su un muro), `client/src/world/spiazzo.ts` (spiazzi e corsie
  sporche); chi li usa: `building.ts`, `small.ts`, `suolo.ts`, `pavement.ts`, `courtyards.ts`, `quartiere-ovest.ts`, `quartiere-est.ts`, `streets.ts`, `market.ts`, `terrain.ts`, `navi/citta.ts`,
  `navi/navi.ts`, `navi/arredo.ts`. Dentro: `apartments/stanze.ts` (le case), `pareti.ts` (muri, pavimenti e soffitti
  pubblici), `city/tromba.ts` (le scale), chiamati da `apartment.ts`, `stairwell.ts`, `navi/ufficio.ts` e
  `navi/interni.ts`. `batch.ts` e `city.ts`: blocchi più piccoli e interni divisi per piano, così si
  scarta quello che non si vede.
- **Lavoro di altri:** nessun modello rifatto; il palazzo 11 (`city/base.ts`) resta fuori da queste modifiche
- **Luci spostate:** la luna degli appartamenti sta davanti alle finestre (al centro della casa finiva dentro un
  tramezzo); nel municipio e in chiesa le luci stanno sotto i lampadari, che con le ombre nuove facevano un ragno sul
  soffitto
- **Provato:** typecheck, piante, tutte le prove del server; urti, percorsi, altezze, appartamenti e scale confrontati
  uno per uno con quelli di prima: uguali (cambiano solo le luci dette sopra)
- **Non provato:** su un computer lento e in due nella stessa stanza
