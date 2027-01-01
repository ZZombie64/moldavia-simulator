# Pupazzo base (Blender, stile PSX)

Il pupazzo della banda rifatto in Blender come base per personalizzarlo e animarlo. **È il pupazzo del gioco**:
`client/src/assets/pupazzo.ts` carica `pupazzo-base.glb` all'avvio. Riesportando il file il gioco si aggiorna da solo,
se restano uguali i nomi delle ossa, i nomi delle mesh e i colori di base di giacca, jeans e scarpe (l'armadio li cambia).

| File                 | Cosa c'è                                  |
| -------------------- | ----------------------------------------- |
| `pupazzo-base.blend` | il file di lavoro (Blender 5.3)           |
| `pupazzo-base.glb`   | lo stesso, esportato con scheletro e pesi |

## Com'è fatto

- **Stile:** plastilina, come i vicini: pezzi grossi e tondi, un colore per pezzo, niente texture e niente dettagli fini.
  I colori stanno sui vertici.
- **Misure:** metri, alto 1,75 m, origine a terra fra i piedi. In Blender guarda verso −Y; nel `.glb` verso +Z (il
  pupazzo del codice guarda verso −Z: va girato di 180°).
- **Senza accessori**, a pezzi da cambiare:
  - `Corpo`: collo, busto, braccia e mani a quattro dita. La testa del `.blend` serve solo da calco: nel `.glb` non c'è.
  - `Faccia_<Ruolo>`: la testa intera, una per ruolo (`testa.py`). I capelli sono pezzi a parte (`capelli.py`), rasi
    sotto i cappelli.
  - `Pantaloni_Jeans`, `Scarpe_Ginnastica`.
  - `Giacca_Tuta` (collezione «Vestiti»): la giacca aperta, colore dell'autista; i colori dei ruoli sono nelle sue
    proprietà.

## Le facce (`vestiti/testa.py`)

Ogni ruolo è una riga di `FACCE`: naso, mandibola (larga, avanti, giù), palpebre, sopracciglia, bocca, denti, orecchie.
Dalla stessa testa escono `Faccia_Autista`, `_Scassinatore`, `_Armato`, `_Forte`, `_Fred`, più `Pelo_Scassinatore` (i
baffetti, che spariscono con baffi, barba e passamontagna). Le palpebre stanno sull'osso `palpebre`: il gioco lo gira per
chiudere gli occhi.

Quello che si mette in faccia si appoggia a una testa neutra: mandibola di mezzo e i nasi di tutti insieme. Il gioco poi
allarga o stringe barba, passamontagna e cinturini con la mandibola di chi li porta (`JAWS` in `assets/pupazzo.ts`): se si
cambia `jaw` in `FACCE` vanno cambiati anche lì.

## Vestiti dell'armadio (collezione «Vestiti»)

Li fa `vestiti/rifai.py`, che prima rifà anche le braccia del `Corpo` e i pantaloni (`pantaloni.py`), poi i vestiti coi loro dettagli (`dettagli.py`: revers, cappuccio, coste, cerniere, tasche, uniti dentro ogni giacca), le scarpe (`scarpe.py`) e gli accessori (`accessori.py`, forme in `forme.py`), e infine esporta il .glb (il .blend non si salva:
è di Blender 5.3):

    blender -b blender/pupazzo/pupazzo-base.blend --python blender/pupazzo/vestiti/rifai.py -- blender/pupazzo/pupazzo-base.glb

Come sono fatti, semplici e senza stoffa che si muove: il busto è un guscio liscio ad anelli, appena fuori dal punto più
esterno di busto e cintura (`capi.py`, `ring_torso`); le maniche sono copie delle braccia allargate di poco. Prendono i
pesi della pelle che hanno sotto, quindi in ogni posa del gioco (in piedi, camminando, accucciati) si muovono come lei.
Le braccia (`braccia.py`) sono tubi lisci: la spalla scende dal collo, gomito sul perno dell'avambraccio, polso dentro la
mano; le mani sono arrotondate lì. Le falde del cappotto sono una campana sola attorno alle gambe. Il gioco mostra solo i pezzi che si
hanno addosso (`wear` in `assets/pupazzo.ts`, scelti da `characters/puppet.ts` secondo `OUTFIT` in `shared/gear.ts`):

| Pezzo                                                          | Cosa                                                         |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| `Giacca_Tuta`                                                  | la giacca della tuta di sempre                               |
| `Giacca_Pelle`, `Giacca_Bomber`                                | pelle aderente; bomber gonfio, col collo e i polsini a coste |
| `Giacca_Cappotto` (+ `_falde`, `_tasche`, `_bottoni`)          | busto lungo; le falde, aperte davanti, seguono le cosce      |
| `Giacca_Navi` (+ `_scritta`, `_bandiera`, `_stemma`, `_petto`) | tuta con «NAVI MOLDAVIA» e la bandiera dietro                |
| `Maglietta`                                                    | sopra la canottiera, colore a scelta (base bianca)           |
| `Canottiera`                                                   | a righe, scollata, quando non c'è la maglietta               |
| `Stampa_Stella`, `Stampa_Scritta`, `Stampa_Righe`              | le stampe della maglietta                                    |

Le giacche hanno la base blu della tuta (0,13; 0,20; 0,52): le sue sfumature diventano il colore scelto.

I pantaloni (`Pantaloni_Jeans`, che sono anche le gambe) sono quelli di prima lisciati, con cuciture, tasche, patta,
risvolto, passanti e cintura: le sfumature del blu dei jeans si tingono (tuta, velluto, jeans chiari), cintura e fibbia no.

Gli accessori sono pezzi `Acc_*`, coi colori fissi, appoggiati sulle superfici vere (raggi sul corpo e sui vestiti) e
pesati sulle ossa: `Acc_Occhiali_Sole`, `_Tondi`, `_Goccia`, `Acc_Baffi`, `Acc_Sigaretta` (sulla testa: spariscono nel
proprio corpo in prima persona), `Acc_Catena`, `Acc_Cuffie` (col walkman alla cintura), `Acc_Sciarpa`, `Acc_Borsello`,
`Acc_Orologio` (polso sinistro), `Acc_Anelli`, `Acc_Guanti`. Quali si vedono lo dice `characters/puppet.ts` (`ACC_*`).
I capi del 22 dicembre stanno in `vestiti/nuovi.py`, due per tipo: `Acc_Cusma`, `Acc_Paglia` (cappelli), `Giacca_Bundita`
(senza maniche, non si tinge), `Giacca_Abito`, `Pantaloni_Righe` e `Pantaloni_Gessato` (sopra i jeans tinti),
`Scarpe_Punta` e `Scarpe_Stivali` (al posto di quelle da ginnastica), `Acc_Garofano`, `Acc_Barba`, `Stampa_Ricamo`,
`Stampa_Cravatta`, `Acc_Prosop`, `Acc_Covrigi`, `Acc_Bracciale`, `Acc_Manopole`.
I capi del 25 dicembre stanno in `vestiti/grado.py`: le giacche `Giacca_Montone`, `_Chiodo` (borchie), `_Drago` (ricamo sulla
schiena), `_Pelliccia` (con le falde del cappotto) e la tenuta tattica `Giacca_Tattica`, `Acc_Elmetto`, `Acc_Passamontagna`
(copre la testa: i capelli si tolgono), `Pantaloni_Tattici` (sopra i jeans tinti), `Scarpe_Anfibi`, `Acc_Radio`,
`Acc_Guanti_Tattici`. Poche tinte per pezzo: ogni cambio di colore fra due facce sono vertici in più nel file.
I capi del 26 dicembre, per gli achievement, stanno in `vestiti/premi.py`: `Stampa_Palla8`, `Acc_Aviatore`, `Acc_Notte`, `Acc_Samovar`, e dal 28
`Stampa_Baseball` e `Acc_Antenna`, dal 31 `Scarpe_Theshoes` (le stringate, col calzino lilla sopra i pantaloni).
Dal 1 gennaio, sempre in `premi.py`: `Acc_Coppola` (prima era in codice), `Acc_Festa` (feltro col tricolore), `Acc_Fazzoletto`
(coi capelli di sotto, annodato al mento); in `grado.py` `Giacca_Nonna`, la pelliccia della nonna. `Stampa_Righe` è rossa.
I capelli (`vestiti/capelli.py`) sono due pezzi: `Acc_Capelli` a testa scoperta, `Acc_Capelli_Sotto` con un cappello.
Gli altri cappelli invece sono ancora in codice (`pupazzo-accessori` in `assets/catalog/persone/persone.ts`).

## Scheletro (`Rig_Pupazzo`)

Ossa con i nomi standard: `hips`, `spine`, `chest`, `neck`, `head`, `shoulder`, `upper_arm`, `forearm`, `hand`,
`fingers`, `thumb`, `thigh`, `shin`, `foot`, `toe` (`.L` / `.R`). Tutti i pezzi sono già pesati.

Punti di aggancio (ossa che non deformano) per gli accessori:

| Osso               | Per             |
| ------------------ | --------------- |
| `socket_hat`       | cappelli        |
| `socket_face`      | occhiali, baffi |
| `socket_mouth`     | sigaretta       |
| `socket_neck`      | catena          |
| `socket_back`      | zaino, borse    |
| `socket_hand.L/.R` | oggetti in mano |

## Fare un pezzo nuovo

Modellarlo sul pupazzo a riposo. Un vestito: prendere i pesi dal corpo (modificatore Data Transfer, gruppi di vertici)
e aggiungere il modificatore Armature su `Rig_Pupazzo`. Un accessorio rigido: imparentarlo all'osso `socket_*` giusto.
