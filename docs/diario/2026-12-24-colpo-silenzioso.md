# Il colpo in banca, più lungo e più difficile in silenzio

**Chi:** Phil (con Claude) · **Ramo:** `colpo-silenzioso`

## Cosa cambia per chi gioca

- **Cercapersone**: a ogni guardia stesa suona. Si risponde tenendo E sul corpo, due volte per colpo in tutta la banda. Se
  scade, o alla terza guardia, parte l'allarme.
- **I sacchi si vedono**, da guardie e telecamere. Si caricano in spalla (niente trapano intanto), si posano, o si chiudono
  in uno dei tre cassoni: solo lì spariscono.
- **Le telecamere** vedono corpi e sacchi. Se ne rompete una, l'operatore vede lo schermo nero e manda qualcuno; anche chi
  passa la nota. Alla seconda, allarme. Spente da chi non è Hacker, ripartono.
- **Guardie più sveglie**: vedono più lontano, girano senza un percorso fisso, notano trapano, porte aperte e colleghe prese.
  Tre tacche di sospetto a schermo.
- **Una banca nuova a ogni colpo**, grande più del doppio: sala monitor, locale tecnico, bagni, sala conta, disimpegno e
  corridoio di sicurezza.
- **Più passi**: cancello a sbarre (tessera o scasso), raggi rossi nell'anticamera (due leve entro 45 secondi), codice su due
  mezzi biglietti, sei cassette di sicurezza facoltative.
- **Imprevisti**, due per colpo: il telefono che squilla, la ronda di un milite, il blackout.
- Modelli nuovi: cassone, leva, colonnina dei raggi, tessera, cercapersone, armadio elettrico, banco conta, cassetta.

## File toccati

- `shared/src/heistPlan.ts` (nuovo: il generatore della banca), `shared/src/heist.ts`, `shared/src/index.ts`
- `server/src/heist.ts`, `server/src/assalto.ts`, `server/test/colpo.test.ts`, `server/test/banco.ts`
- `client/src/heist/interior.ts`, `bank.ts`, `hud.ts`; tolto `arredo.ts` (ora l'arredo sta nella pianta)
- `client/src/audio/sfx.ts`, `client/src/style.css`, `client/src/assets/catalog/navi/banca.ts`
- `blender/banca/banca.py` e otto cartelle di modelli
- `docs/colpo-silenzioso.md` (nuovo), `docs/colpo-banca.md`, `docs/design.md`, `docs/assets.md`

## Lavoro di altri

Nessuno: `controllo` non segnala righe di altri.

## Scelte da confermare [proposta]

- Le due risposte valgono per tutta la banda, non a testa.
- La seconda telecamera rotta è allarme. Tre cassoni, un sacco l'uno.
- Cancello, raggi, mezzi biglietti, cassette e imprevisti: idee nostre, i numeri sono tutti da tarare giocando.

## Provato

- Prove del server sul colpo; 200 banche generate, tutte diverse e tutte percorribili.
- Nel gioco, da soli: cercapersone (risposto e scaduto), sacco, spalla, cassone, monitor, cancello scassinato, una leva, raggi,
  biglietti, cassette; guardate tutte le stanze.

## Non provato

- Un colpo intero dall'inizio alla fine, e in più persone: la difficoltà va sentita giocando.
- La ronda e il telefono solo con le prove del server. Il blackout visto a schermo accendendolo a mano.
