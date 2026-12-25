# In auto, in prima persona, la visuale non trema più in velocità

- **Chi:** Phil, con Claude
- **Ramo:** `visuale-auto`
- **Cosa cambia per chi gioca:** guidando forte in prima persona l'abitacolo sta fermo attorno alla testa. Prima ballava
  avanti e indietro, sempre di più con la velocità. Vale per la berlina e per l'auto della fuga, anche per i passeggeri.
- **Perché tremava:** gli occhi si mettevano dove l'auto era prima del passo di fisica, l'auto si disegnava dov'era dopo.
  A 100 all'ora un passo è mezzo metro, e cambia con la durata di ogni fotogramma. La correzione di `ombre` (grana e
  altezza degli occhi) era giusta, ma provata a 58 e 65 all'ora: questo pezzo era rimasto.
- **File toccati:** `client/src/characters/player.ts` (la posizione degli occhi si rilegge dopo il passo)
- **Lavoro di altri:** nessuno. Moto, motorino e furgone si muovono in un altro modo e non avevano il difetto.
- **Provato:** nel gioco, con l'auto della fuga e tutti i pezzi al massimo, da 100 a 120 all'ora sul viale. Quanto si
  sposta l'occhio dentro l'abitacolo da un fotogramma all'altro: prima 73 mm, adesso 0,01. Con la berlina in curva: fermo.
- **Non provato:** da passeggero con un'altra persona alla guida; dentro Discord.
