# Paraurti e minigonne della berlina rifatti sulla scocca

- **Chi:** XVII (fred), con Claude
- **Ramo:** `scocca-pezzi`
- **Cosa cambia per chi gioca:** in officina il paraurti sportivo e le minigonne si attaccano alla berlina. Prima
  erano lastre piatte: il labbro sporgeva 15 cm oltre il muso ed era più stretto della macchina, le minigonne
  stavano staccate sotto il fianco e non arrivavano ai passaruota. Ora:
  - il labbro gira attorno al muso con gli stessi angoli tondi e ha le ali sui fianchi fino al passaruota davanti;
  - le minigonne vanno da un passaruota all'altro e salgono a chiudersi nel sottoporta;
  - sotto c'è la gomma nera, e due prese d'aria sul davanti.
- **File toccati:**
  - `blender/berlina/pezzi_scocca.py` (nuovo): le misure prese dalla scocca e i due pezzi.
  - `blender/berlina/berlina.blend`: le mesh dei due pezzi. Stessi oggetti, nomi, colori e materiali; gli altri
    oggetti non sono cambiati, nemmeno quelli nascosti.
  - `blender/pezzo-scocca/pezzo-scocca-paraurti.glb` e `pezzo-scocca-minigonne.glb`.
  - `blender/berlina/README.md`: come si rifanno.
- **Lavoro di altri:** il file della berlina è di Phil e Davide. Cambiano solo le mesh dei due pezzi; restano i 18
  cm da terra del README, e spoiler e presa d'aria non li ho toccati.
- **Provato:** le misure della scocca, prese con raggi sui fianchi e sul muso, sono scritte in cima allo script.
  Rendering in Blender, prima e dopo. In gioco (mock, nel garage): tutti e quattro i pezzi montati sulla macchina
  col colore arancione e sulla berlina scassata (colore 0, con la ruggine).
- **Non provato:** tutti i colori uno per uno; la macchina abbassata al massimo mentre si guida.
