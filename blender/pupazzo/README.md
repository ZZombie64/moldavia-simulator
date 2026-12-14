# Pupazzo base (Blender, stile PSX)

Il pupazzo della banda rifatto in Blender come base per personalizzarlo e animarlo. **Non è ancora usato dal gioco**:
il pupazzo che si vede in partita resta quello costruito in codice (`client/src/assets/catalog/persone/persone.ts`).
Se e come portarlo nel gioco va deciso con Phil (vedi `CLAUDE.md`: oggi ogni modello visibile sta nel catalogo).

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
