# Il cappotto lungo rifatto

- **Chi:** XVII, con Claude
- **Ramo:** `cappotto-nuovo` (sopra `negozio-vestiti-blender`)
- **Cosa cambia per chi gioca:** i due cappotti dell'armadio (grigio e cammello) non sono più la giacca della tuta
  stirata in giù. Il busto ha i revers e tre bottoni grossi; sotto la cintura ci sono **due falde, una per gamba**,
  pesate sui fianchi in alto e sulla coscia in basso: camminando seguono le gambe e non ci passano attraverso. Le
  falde arrivano sotto il ginocchio, hanno l'orlo più scuro, le tasche con la patta davanti e lo spacco dietro.
- **Come:** in `blender/pupazzo/vestiti.py` (`cappotto`, `falde_cappotto`): `Giacca_Cappotto` (stesso nome, stessa
  base di colore) tagliata ai fianchi, più `Giacca_Cappotto_falde`, `_tasche`, `_bottoni`; `characters/puppet.ts`
  li mostra col cappotto, `assets/pupazzo.ts` colora falde e tasche come la giacca.
- **Provato:** typecheck, build; in Blender fermo e col passo (davanti, dietro, di lato); in galleria i due colori.
