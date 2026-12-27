# L'antenna: YouTube dentro Discord

- **Chi:** Phil, con Claude
- **Ramo:** `antenna-youtube`
- **Cosa cambia per chi gioca:** dentro Discord i link di YouTube si vedono sul televisore del garage e si sentono
  nell'autoradio, per tutti. Uno solo apre la pagina dell'antenna nel browser (si apre da sola quando mette il link), preme
  «Accendi l'antenna» e condivide quella scheda con l'audio. Poi basta lasciarla aperta: i link dopo cambiano da soli.
- **Perché così:** la Content-Security-Policy di Discord vieta le pagine e gli script di YouTube. Nemmeno gli URL Mappings
  bastano: la pagina del riproduttore usa script scritti dentro, e quelli passano solo col codice di Discord. Scaricare i video
  col nostro server andrebbe contro le regole di YouTube: qui il video lo suona il riproduttore ufficiale, nel browser di uno.
- **File toccati:** nuovi `shared/src/antenna.ts`, `server/src/antenna.ts`, `client/antenna.html`, `client/src/antennaPage.ts`,
  `client/src/audio/antenna.ts`, `server/test/antenna.test.ts`; poi `server/src/index.ts`, `worker.ts`, `game.ts`,
  `cloudflare.d.ts`, `client/src/audio/youtube.ts`, `tape.ts`, `sfx.ts`, `client/src/garage/tvRemote.ts`, `decor/tv.ts`,
  `decor/tvVideo.ts`, `client/src/vehicles/car.ts`, `client/src/main.ts`, `client/vite.config.ts`, testi e documenti
- **Lavoro di altri:** nessuno
- **Provato:** sul server Cloudflare in locale (wrangler), due giocatori con la vera regola di sicurezza di Discord e
  l'antenna in Chrome: immagini e suono a tutti e due sul televisore, suono e riquadro in macchina; pausa, ripresa, indietro, link
  nuovo senza riaprire la pagina, pagina ricaricata, antenna spenta. 75-80 fotogrammi al secondo contro 83-97 senza, con
  due giochi e l'antenna sullo stesso computer
- **Non provato:** dentro Discord vero, fra computer diversi, dal telefono, con la finestra del browser ridotta a icona. Un salto
  lontano nel video si blocca nel Chrome automatico delle prove anche senza il gioco; nel browser normale va
