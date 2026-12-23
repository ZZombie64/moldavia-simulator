# Più fluido, opzioni grafiche, rientro automatico

- **Chi:** Phil, con Claude
- **Ramo:** `fluido-e-rientro`
- **Cosa cambia per chi gioca:**
  - se cade la linea il gioco resta aperto, dice che sta riprovando e rientra da solo entro 45 secondi. Di notte il server
    tiene il posto per un minuto: si ritrovano ruolo, roba in mano e posizione, e si vede quello che gli altri hanno fatto
    intanto. Se nel frattempo la notte è finita si riparte dalla base, con un avviso;
  - nelle impostazioni ci sono la qualità grafica (bassa, media, alta) e la distanza visiva (da 80 a 260 metri);
  - di notte il processore lavora circa la metà. Alla vista, in alta, non cambia niente.
- **File toccati:** `shared/src/index.ts`, `server/src/{game,room}.ts`, `client/src/net/net.ts` (il rientro);
  `render/quality.ts` (nuovo: i tre livelli, e cosa saltare a ogni fotogramma), `render/clay.ts` (bitorzoli solo da vicino),
  `render/sky.ts`, `world/city/city.ts` (`see`), `world/batch.ts` (via `buildNear`); `world/physics.ts` (`still` e `settle`:
  18.000 scatole ferme diventano circa 800 forme) e chi mette muri e mobili; `world/nav.ts`; impostazioni e pagina.
- **Lavoro di altri:** fisica e percorsi sono di tutti: stessi urti e stesse strade, cambia come stanno in memoria.
- **Provato:** 120 percorsi uguali prima e dopo, 4.342 raggi uguali tranne quelli che incontrano cose in movimento; rientro
  con la roba in mano mentre un altro apre una porta, rientro di giorno, server riavviato di notte; foto di giorno e di notte
  nei tre livelli; tempi in dieci punti (da 9–11 a 4–7 ms di processore quasi ovunque); il colpo in banca dall'inizio alla
  consegna.
- **Non provato:** su un computer lento vero; con una linea che va e viene su Discord.
