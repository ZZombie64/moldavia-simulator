# Modelli della mappa, giro 1: il cestino di prova

- **Chi:** XVII, con Claude
- **Ramo:** `modelli-cestino`
- **Cosa cambia per chi gioca:** niente per ora: il cestino è nella galleria (`/assets.html`, fila «strada») ma nessuno
  lo mette ancora in città.
- **Cosa c'è:** `cestino` in Blender, quattro varianti: `cemento` (vaso tondo col sacco infilato), `ferro` (secchio
  appeso a due paletti, è un pezzo a parte, `tag secchio`, col perno in alto per quando si ribalterà), `bruciato`
  (lo stesso, nero, storto, con la bruciatura a terra), `traboccante` (di cemento, pieno, con la roba per terra). Circa
  180 triangoli ognuno, scatola `col_cestino`.
- **File toccati:** `blender/cestino/` (nuovo: `cestino.blend` e i quattro `.glb`); una riga in
  `catalog/citta/esterni.ts`; `docs/assets.md`.
- **Lavoro di altri:** nessuno.
- **Provato:** typecheck, build; in galleria i colori, le misure (0,4 × 0,4 × 0,8, il ferro alto 0,95 coi pali) e il
  secchio come pezzo.
- **Non provato:** di notte in città, sotto i lampioni; urtarlo camminando.
- **Come sono fatti:** con uno script di Blender (`blender-auto/fredkit.py` sul PC di XVII): forme tozze, vertici un
  po' mossi, colori per faccia con la sporcizia in basso. Il `.blend` si apre e si ritocca a mano come qualunque altro.
