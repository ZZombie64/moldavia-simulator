# La sparatoria del colpo conta quanti siete

**Chi:** Phil (con Claude) · **Ramo:** `rumore-bilanciato`

## Cosa cambia per chi gioca

Nel colpo in banca, dopo l'allarme, in più persone è più dura. Da soli resta com'era.

- Ogni persona oltre la prima: guardie e milizia +25% di vita e +8% di danno.
- Squadre più grosse, che crescono più in fretta, e gruppi che entrano più ravvicinati.
- In tre o più i giubbotti pesanti arrivano dalla seconda ondata.
- Più munizioni di scorta nell'auto: 2 più 2 a testa (prima 3 più 1 a testa).
- Conta chi è ancora in gioco: se un compagno muore, le squadre dopo sono più leggere.

## File toccati

`shared/src/heist.ts`, `server/src/heist.ts`, `server/test/colpo.test.ts`, `docs/colpo-banca.md`.

## Lavoro di altri

Niente.

## Scelte da confermare [proposta]

Tutti i numeri qui sopra.

## Provato

Una simulazione con giocatori finti sul server vero, sei partite da quattro minuti per ogni numero di persone. Prima in tre
e in quattro non perdevano mai; adesso perdono 3 volte su 6 in tre e 2 su 6 in quattro. Da soli e in due perdevano sempre
e perdono sempre: stanno fermi e sparano male, conta il confronto. Una prova automatica nuova sulla vita delle guardie.

## Non provato

Una sparatoria vera in più persone, e il colpo in cinque.
