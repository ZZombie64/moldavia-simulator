# La gente (Blender)

Tutte le persone del gioco tranne Zio Tolea, la milizia e il pupazzo della banda: un modello solo a testa, con le ossa
dentro. In piedi, seduto, a letto, sul divano, legato o a terra è sempre lo stesso `.glb`: cambia la posa, che la dà
il gioco (`client/src/assets/gente.ts`).

| File          | Cosa                                                                    |
| ------------- | ----------------------------------------------------------------------- |
| `corpo.py`    | lo scheletro (`BONES`), i pesi, le superfici di base                    |
| `anatomia.py` | teste, capelli, cappelli, braccia, mani, gambe, scarpe, gonne           |
| `vestiti.py`  | maglie, giacche, grembiuli, cravatte…                                   |
| `gente.py`    | i 41 personaggi: ognuno è una funzione corta che mette insieme i pezzi  |
| `gente.blend` | tutti in fila, per guardarli; si rifà da solo, non va modificato a mano |

Si lancia senza finestra, dalla cartella del progetto:

```
blender -b --factory-startup --python blender/gente/gente.py -- [nomi…] [--foto cartella] [--niente-file]
```

Senza nomi rifà tutti i `.glb` (in `blender/<id>/`); `--foto` li fotografa davanti, dietro e seduti.

## Cosa conta per il gioco

- Davanti +Y in Blender (−z nel gioco), origine fra i piedi. Le ossa e i loro perni stanno in `BONES` di `corpo.py` e,
  uguali, in `gente.ts`: si cambiano insieme. I perni a terra (`LIMP_PIVOTS`) sono quelli dei corpi del ragdoll.
- I colori che sceglie il gioco sono le mesh `colore_<slot>`: pelle, maglia, sotto, capelli, fazzoletto, berretto.
- Le palpebre sono un osso: aperte da fermi, chiuse a letto e a terra.
- Il bimbo è lo stesso corpo a 0,62, con la testa più grossa.
