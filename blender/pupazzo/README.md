# Pupazzo base (Blender, stile PSX)

Il pupazzo della banda rifatto in Blender come base per personalizzarlo e animarlo. **È il pupazzo del gioco**:
`client/src/assets/pupazzo.ts` carica `pupazzo-base.glb` all'avvio. Riesportando il file il gioco si aggiorna da solo,
se restano uguali i nomi delle ossa, i nomi delle mesh e i colori di base di giacca, jeans e scarpe (l'armadio li cambia).

| File                 | Cosa c'è                                  |
| -------------------- | ----------------------------------------- |
| `pupazzo-base.blend` | il file di lavoro (Blender 5.3)           |
| `pupazzo-base.glb`   | lo stesso, esportato con scheletro e pesi |

## Com'è fatto

- **Stile PSX:** circa 2750 triangoli in tutto, niente texture: i colori stanno sui vertici (righe della canottiera,
  barba, sopracciglio unico, naso rosso, dente d'oro). Colori presi dal pupazzo del gioco.
- **Misure:** metri, alto 1,75 m, origine a terra fra i piedi. In Blender guarda verso −Y; nel `.glb` verso +Z (il
  pupazzo del codice guarda verso −Z: va girato di 180°).
- **Senza accessori**, a pezzi da cambiare:
  - `Corpo`: testa, collo, busto con la canottiera, braccia e mani a quattro dita. I capelli sono solo colore, così
    ogni cappello calza.
  - `Pantaloni_Jeans`, `Scarpe_Ginnastica`.
  - `Giacca_Tuta` (collezione «Vestiti»): la giacca aperta, colore dell'autista; i colori dei ruoli sono nelle sue
    proprietà.

## Vestiti dell'armadio (collezione «Vestiti»)

Li fa `vestiti/rifai.py`, che prima rifà anche le braccia del `Corpo`, poi i vestiti coi loro dettagli (`dettagli.py`: revers, cappuccio, coste, cerniere, tasche, uniti dentro ogni giacca) e le scarpe (`scarpe.py`), e infine esporta il .glb (il .blend non si salva:
è di Blender 5.3):

    blender -b blender/pupazzo/pupazzo-base.blend --python blender/pupazzo/vestiti/rifai.py -- blender/pupazzo/pupazzo-base.glb

Come sono fatti, semplici e senza stoffa che si muove: il busto è un guscio liscio ad anelli, appena fuori dal punto più
esterno di busto e cintura (`capi.py`, `ring_torso`); le maniche sono copie delle braccia allargate di poco. Prendono i
pesi della pelle che hanno sotto, quindi in ogni posa del gioco (in piedi, camminando, accucciati) si muovono come lei.
Le braccia (`braccia.py`) sono tubi lisci: spalla a palla sul perno del braccio, gomito sul perno dell'avambraccio,
polso dentro la mano. Il gioco mostra solo i pezzi che si
hanno addosso (`wear` in `assets/pupazzo.ts`, scelti da `characters/puppet.ts` secondo `OUTFIT` in `shared/gear.ts`):

| Pezzo                                                          | Cosa                                                         |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| `Giacca_Tuta`                                                  | la giacca della tuta di sempre                               |
| `Giacca_Pelle`, `Giacca_Bomber`                                | pelle aderente; bomber gonfio, col collo e i polsini a coste |
| `Giacca_Cappotto` (+ `_falde`, `_tasche`, `_bottoni`)          | busto lungo; le falde, aperte davanti, seguono le cosce      |
| `Giacca_Navi` (+ `_scritta`, `_bandiera`, `_stemma`, `_petto`) | tuta con «NAVI MOLDAVIA» e la bandiera dietro                |
| `Maglietta`                                                    | sopra la canottiera, colore a scelta (base bianca)           |
| `Stampa_Stella`, `Stampa_Scritta`, `Stampa_Righe`              | le stampe della maglietta                                    |

Le giacche hanno la base blu della tuta (0,13; 0,20; 0,52): le sue sfumature diventano il colore scelto.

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
