# Milizia: gli agenti non si bloccano più fra loro

- **Chi:** Davide, con Claude
- **Ramo:** `milizia-percorsi`
- **Cosa cambia per chi gioca:** a piedi gli agenti passano attraverso i colleghi e le volanti della milizia.
  Prima si piantavano uno contro l'altro sulle scale e nei corridoi, e chi scendeva accanto alla volante di
  un'altra pattuglia restava chiuso dentro la sua scatola, fermo per sempre (visto in prova: due agenti immobili
  per un minuto, con il percorso giusto davanti).
- **File toccati:** `client/src/npc/militia.ts` (`passThrough`, il filtro del controller di chi va a piedi);
  `docs/design.md`, «Milizia più sveglia»; `docs/mappa/davide.md` (lavoro 13).
- **Lavoro di altri:** `militia.ts` è di Phil: cambiata solo la chiamata a `computeColliderMovement`. `nav.ts`
  (della mappa) non è toccato: il grafo dentro i palazzi (scale, pianerottoli, giro delle stanze) andava già.
- **Provato:** `npm run typecheck`, `npm run build`. In gioco (mock, una scheda): due pattuglie parcheggiate vicine
  non incastrano più gli agenti; un inseguimento dal portone su per le scale fino al secondo piano (presi in 10
  s); un inseguimento dentro casa fino all'armadio, con la porta aperta.
- **Non provato:** due schede; con la porta di casa chiusa gli agenti restano fuori (non la aprono: è il server che
  decide le porte).
