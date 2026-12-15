# Borse più piccole

- **Chi:** XVII, con Claude
- **Ramo:** `borse-piu-piccole`
- **Cosa cambia per chi gioca:** nelle borse c'è meno spazio: sacco, borsone, sacchetto, carrello, zaino e astuccio
  sono un quinto più stretti e un po' più bassi (circa il 45% di volume in meno). Si riempiono prima, quindi si
  inciampa e si perde roba un po' più spesso. Le tasche restano come prima.
- **File toccati:** `client/src/assets/catalog/oggetti/borse.ts` (le misure in `BAGS`: modello e pareti
  dell'inventario vengono da lì).
- **Lavoro di altri:** il file è di Phil; cambiano solo i numeri.
- **Provato:** typecheck, build; i pezzi più lunghi ci stanno ancora (videoregistratore 0,44 m in sacco, borsone,
  carrello e zaino; i pezzi da 0,33 m anche nel sacchetto; l'astuccio prende quelli da una casella).
- **Non provato:** a riempirle a mano in gioco.
