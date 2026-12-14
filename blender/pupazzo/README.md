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
