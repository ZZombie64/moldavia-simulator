# 16 dicembre 2026 · radio-gruppa-krovi · Davide (con Claude)

## Cosa ho fatto

- **Cosa cambia per chi gioca:** la radio ha una stazione in più, la 6: «Gruppa Krovi» 8-bit, una cover chiptune della
  canzone dei Kino. Si sente nell'autoradio (T dai posti davanti) e nella radio del covo, sul frigo (E). Gira in tondo
  sull'orologio comune: chiunque la accenda sente lo stesso punto della canzone. La cassetta passa da 6 a 7.
- **Il file:** `client/src/audio/musica/gruppa-krovi-8bit.mp3`, dal file che ha dato Davide, senza i primi 8 secondi
  (tolti 8,02 s: si taglia a frame interi, senza ricodificare; restano 3 minuti e 36). 3,7 MB.
- **Come:** `RADIO_STATIONS` da 5 a 6 e il nome in `RADIO_NAMES` (`shared/src/index.ts`). In `createRadio`
  (`audio/sfx.ts`) le stazioni che suonano un file stanno in `RECORDS`: il file si decodifica una volta
  (`loadClip`, ricavata da `playClip` dello Sputnik) e passa dall'altoparlante della radio, più piano (0,3) perché la
  saturazione non gracchi.
- **Diritti:** la canzone è dei Kino, protetta da diritto d'autore, e anche la cover. Davide ha scelto di metterla nel
  gioco sapendolo; prima del merge va deciso con Phil.

## Parti di altri toccate

- `audio/sfx.ts`, dentro `createRadio`: solo aggiunte (la stazione col file, fermata quando si cambia o si spegne).
- `shared/src/index.ts`: il numero delle stazioni e un nome.
- Unito l'ultimo `main` (con la stazione hardbass, la 3): in `sfx.ts` conflitti solo di righe vicine, tenute tutte
  e due.

## Provato

- Nel covo, la radio sulla stazione 6: parte il file (215,6 s, in tondo), entrato al punto giusto dell'orologio.
- `typecheck` e `build`. Non provato: l'autoradio in macchina, due giocatori che la sentono allo stesso punto, Discord.
