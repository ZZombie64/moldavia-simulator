# Persone del quartiere (Blender)

> **Superato** (21 dicembre 2026): le persone ora le fa `blender/gente/`, un modello solo con le ossa per ogni posa.
> I `.glb` qui dentro sono i suoi. Di questa cartella resta in uso `milite.py` (la milizia). Gli altri script restano
> come archivio: rilanciarli scrive i modelli vecchi sopra quelli nuovi. Le teste `-dorme` non ci sono più.

`persona` (le persone per strada, sulle panchine, in casa) e la testa di chi dorme. Le fa `persone.py`, con
`fredkit.py` (il kit dei modelli della mappa): in Blender si apre il file, si lancia `persone.run(cartella)` e
riesporta tutto. `persona.blend` è il risultato, salvato con Blender 5.3.

| File                                   | Cosa                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| `persona-<chi>.glb`                    | nonna, nonno, uomo, donna, bimbo, operaio, studente, fazzoletto                 |
| `persona-testa-<chi>-dorme.glb`        | la testa di chi dorme (nonna, nonno, ubriaco), in piedi: la gira il gioco       |
| `../filipp-rotonov/filipp-rotonov.glb` | Filipp Rotonov, il cassiere dello Sputnik (lo fa `../filipp-rotonov/filipp.py`) |

## Nomi che il gioco usa

- `pezzo_gamba-s/d` (perno all'anca), `pezzo_braccio-s/d` (perno alla spalla): chi cammina li fa oscillare, il
  ragdoll li stacca. Dentro le gambe la coscia e lo stinco sono mesh diverse: seduti, la coscia va in avanti e lo
  stinco scende fino a terra (`catalog/persone/persone.ts`).
- `pezzo_gonna` (perno all'anca): gonne lunghe e falde del cappotto; seduti diventano un grembo sulle cosce.
- `colore_pelle`, `colore_maglia`, `colore_sotto`, `colore_capelli`, `colore_fazzoletto`, `colore_berretto`: il
  colore lo sceglie il gioco a caso, per ogni persona (`LOOKS` in `persone.ts`).

## Misure

Davanti verso -z nel gioco (+Y in Blender), origine fra i piedi. Anca a 0,62, ginocchio a 0,34, spalle a 1,20, centro
della testa a 1,53 (1,55 per le teste di chi dorme). Il bambino è la stessa persona a 0,62.
