# Berlina della banda (Blender)

La macchina della banda e i suoi pezzi, fatti in Blender con le regole di `docs/assets.md` («Modelli fatti in
Blender»): ogni `.glb` entra nella libreria da solo e `vehicles/car.ts` lo prende con `assetMesh`, come prima.

Il file di lavoro è uno solo, **`berlina.blend`** (qui), con dentro tutti i pezzi uno accanto all'altro. Ogni pezzo ha
un oggetto radice `<file>-radice`: per esportarlo si porta la radice nell'origine, si selezionano lei e i figli e si
esporta la selezione (glTF Binary, +Y Up, colori dei vertici «Active», senza materiali) nel file giusto:

| Radice                           | File                                                                                                      | Asset nel catalogo          |
| -------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------- |
| `berlina-banda-radice`           | `blender/berlina/berlina-banda.glb`                                                                       | `berlina`, variante `banda` |
| `berlina-scassata-radice`        | `blender/berlina-scassata/berlina-scassata.glb`                                                           | `berlina-scassata`          |
| `materasso-radice`               | `blender/materasso-tetto/materasso-tetto.glb`                                                             | `materasso-tetto`           |
| `motore-<variante>-radice`       | `blender/motore/motore-<variante>.glb` (serie, rifatto, elaborato, grosso)                                | `motore`                    |
| `marmitta-<variante>-radice`     | `blender/marmitta/marmitta-<variante>.glb` (serie, bucata, sportiva, doppia)                              | `marmitta`                  |
| `pezzo-scocca-<variante>-radice` | `blender/pezzo-scocca/pezzo-scocca-<variante>.glb` (spoiler, minigonne, paraurti, paraurti-dietro, presa) | `pezzo-scocca`              |

**La carrozzeria la fa `carrozzeria.py`** (qui; dicembre 2026): lamiera, vetri, cromature, muso, coda, fanali, paraurti
di serie, ruggine e i due paraurti sportivi. Con Blender senza finestra, `blender -b --python
blender/berlina/carrozzeria.py -- blender`: apre `berlina.blend`, butta quello che ha generato lui (proprietà `gen`) e lo rifà,
esporta i quattro `.glb` (`berlina-banda`, `berlina-scassata`, `pezzo-scocca-paraurti`, `pezzo-scocca-paraurti-dietro`)
e salva il file. Abitacolo, cruscotto, vano motore e pezzi che si muovono non li tocca: quelli sono a mano nel file.
**Ritocchi a mano sulla lamiera si perdono**: si cambia lo script.

Le minigonne (`pezzo-scocca-minigonne`) si rifanno con `pezzi_scocca.py`: col file aperto in Blender, `import
pezzi_scocca; pezzi_scocca.run('<cartella blender>')` rifà la mesh, esporta il `.glb` e salva il file.

Ruote, molle, braccetto e volante stanno nel file ma **non** si esportano: li usano anche le altre auto e restano in
codice (`catalog/veicoli/veicoli.ts`).

## Nomi che il gioco usa

- `pezzo_…` (origine = perno): `paraurti-davanti` e `paraurti-dietro` (quelli cromati di serie: il gioco li nasconde
  quando si monta lo sportivo), `cofano`, `baule`, `fari`, `stop`, `vetro-0..3`, `manovella-0..3`, `leva`,
  `pedale-frizione/freno/gas`, `freno-mano`, `ago-giri`, `ago-vel`, `marcia-R/N/1..4`, `radio-luce`. Non rinominarli.
- `punto_…`: `motore` (fondo del vano), `scarico` (dove attacca la marmitta), gli specchietti e gli altri punti.
- `colore_carrozzeria`: prende la vernice scelta in officina (dal file tiene solo chiaro e scuro).
- `luce_`, `vetro_`, `piatto_`: come per tutti gli altri modelli.

## Misure da non toccare

Passo, carreggiata e raggio delle ruote (0,30) sono quelli della fisica (`SEDAN`, `AXLE`, `WHEEL_R`). Minigonne e
paraurti stanno a 18 cm da terra: abbassata al massimo di 1 cm con quei pezzi, non scendono sotto i 17. Il primo giro
del modello è uscito dal codice della berlina di Phil (`catalog/veicoli/berlina.ts`), che fa ancora le auto del
quartiere.
