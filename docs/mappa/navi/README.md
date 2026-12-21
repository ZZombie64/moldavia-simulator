# Navi: la cartina di progetto

**[proposta di Davide, 19 dicembre]** Come deve diventare Navi, la città di là dal lago. Parte da quello che c'è già
nel gioco (`client/src/world/navi/`, «Nel gioco: il lago e il primo pezzo di Navi» in `docs/design.md`) e aggiunge
quello che manca. I modelli che servono sono nella todo di Filippo, [`docs/filippo.md`](../../filippo.md).

![Cartina di Navi](pianta-navi.svg)

Nella cartina: grigio = c'è già (chiuso), arancione tratteggiato = da fare. Le coordinate sono quelle del gioco: nord
è −z, il lago va da x = 190 a 300, il ponte sta a z = −58.

**Nel gioco dal 21 dicembre** (Phil, ramo `navi-cartina`): terreno, strade, edifici da fuori, vigne. Dove il gioco aveva
già altro, qualcosa si è spostato: banca e mercato sono di là dalla strada del ponte (al loro posto c'è l'ufficio NAVI),
la posta è sulla strada di mezzo, il dosso otto metri più a nord, i lotti V4 e V5 di pochi metri. La città resta in piano
(non sale a +2). Le posizioni vere: `client/src/world/navi/citta.ts` e `collina.ts`. Le villette V1–V5 ci sono (ramo
`navi-villette`): quattro casette e, la V5, la casa con la soffitta; gli altri tipi quando ci saranno i modelli.

## Com'è fatta

Navi sta su un pendio. Riva e porto sono in basso, a quota 0. La città sale piano verso est, fino a circa +2. A sud
c'è la **collina delle vigne**, a nord il **dosso della torre dell'acqua**.

| Zona                   | Quota  | Cosa c'è                                                                                     |
| ---------------------- | ------ | -------------------------------------------------------------------------------------------- |
| Il lago                | −1,2   | Il ponte levatoio; le navi ormeggiate; a sud i pontili e il **cantiere delle barche**        |
| Il porto (nord-ovest)  | 0      | La banchina, sei magazzini, la torre del capitano col faro                                   |
| Il centro              | 0 → +2 | La piazza col monumento; sul lato nord il **municipio**, a est la **banca** e il **mercato** |
| I blocchi (nord)       | +1     | Quattro blocchi operai, la **posta**, la **mensa**, il **circolo**, la **scuola**            |
| Il dosso (nord)        | +12    | La **torre dell'acqua**, che si vede da tutta Navi                                           |
| Le case basse (sud)    | +1     | Le otto case gialle e celesti, la **milizia**                                                |
| La collina delle vigne | +3/+18 | **Cinque villette** con la vista sul lago, le vigne a filari, la **chiesa** in cima          |
| La fabbrica (est)      | +2     | Dietro il muro, come oggi                                                                    |

## Le strade

Quelle di oggi restano: la strada del ponte, la strada del molo, la strada di mezzo e la strada delle case. Le nuove:

- **La salita delle vigne:** parte dalla strada di mezzo, passa fra i due blocchi lunghi di sud (oggi chiudono la
  città) e sale a tornanti fino alla chiesa. È stretta, senza marciapiede, sterrata nell'ultimo pezzo.
- **La strada di mezza costa:** dalla strada del molo taglia la collina a metà altezza e porta alle villette V1 e V3.
- **Una stradina** dalla strada del molo al cantiere delle barche.

Oggi la terraferma finisce a z = 115 (recinzione e blocchi lunghi): per la collina va spostata a circa z = 260, e il
muro invisibile con lei.

## Gli edifici nuovi

- **Il municipio** (sul lato nord della piazza, davanti al ponte): tre piani, la scalinata, la bandiera, l'orologio.
  Dentro l'ufficio del sindaco, l'archivio, la cassa dei timbri. Di notte c'è un **custode** che gira coi suoi giri.
- **La banca** (l'angolo est della piazza): piccola e vecchia, sportelli con le grate, il caveau in cantina. È il
  colpo grosso di Navi insieme alla fabbrica: allarme collegato direttamente con la milizia, porta blindata del
  caveau, la guardia notturna. Va pensato a parte come colpo [aperto].
- **Il mercato coperto:** le bancarelle chiuse coi teloni, le casse di frutta, la bilancia. All'alba arrivano le vecchie.
- **La milizia di Navi:** la stazione con la sola volante (design: una volante e due agenti).
- **La posta**, **la mensa** e **il circolo** della fabbrica (di notte aperto per chi smonta), **la scuola**.
- **La benzina** alla testa del ponte: la pompa, il gabbiotto, le taniche.
- **Il cantiere delle barche** sulla riva sud: lo scivolo, le barche a secco, il capanno degli attrezzi.
- **La torre dell'acqua** sul dosso: di cemento, alta. Ci si sale con la scaletta e da lassù si vede tutta Navi.
- **La chiesa** in cima alla collina: piccola, ortodossa, la cupola di lamiera. Le icone e i candelieri d'argento.
- **Le cinque villette** (V1–V5) sulla collina, ognuna con il suo lotto, lo steccato o il muro: sono cinque dei sei
  tipi di [docs/mappa/villette/README.md](../villette/README.md). La vista sul lago le rende le case dei ricchi di
  Navi. Sulla collina le strade sono buie, e dal basso si vedono le finestre accese.

## Perché la collina cambia il gioco

- **Si vede e si è visti:** dalla collina si guarda tutta la città (la volante che gira, il cambio turno); dalla
  piazza si vedono le torce che salgono sulla collina.
- **La macchina fatica in salita** e sulla strada sterrata: scappare dalle villette è più lento che scappare dal
  porto.
- **La roba pesante** rotola giù per i prati se la si molla in pendenza.

## Per il codice (quando si farà)

- Il terreno di Navi oggi è piano (`LAND` in `world/navi/layout.ts`, «in piano a quota zero»): la collina va messa
  nella formula del terreno di Navi, e tutto quello che si piazza all'aperto usa `city.heightAt(x, z)`.
- I palazzi nuovi vanno in `NAVI_BUILDINGS` o in un elenco loro; le villette con lo stesso id delle altre
  (`a<palazzo>-0-V`), così bottino, famiglia, cane e serrature funzionano già.
- La cartina del gioco (`game/mapModel.ts`) oggi mostra solo il quartiere: va allargata a Navi.
