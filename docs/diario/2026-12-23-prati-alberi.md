# Prati e alberi del quartiere

**Chi:** Phil (con Claude) · **Ramo:** `prati-alberi`

## Cosa cambia per chi gioca

- I prati del quartiere hanno l'erba vera: ciuffi bassi attorno a chi cammina, verdi o paglia come il prato sotto, più
  radi dove si passa. Sui sentieri, nei campi e sotto le cose posate non cresce.
- Rifatti i sei alberi (acero, pioppo, tiglio, betulla, salice, secco): rami che si vedono, chiome frastagliate, la betulla
  coi fusti bianchi e il salice con le fronde fin quasi a terra. Ci sono anche a Navi.

## File toccati

- `blender/citta/verde.py` e i modelli in `blender/albero/`
- `client/src/world/city/prato.ts` (nuovo), `suolo.ts`, `streets.ts`, `city.ts`, `courtyards.ts`, `quartiere-est.ts`
- `client/src/render/quality.ts`

## Scelte da confermare [proposta]

- L'erba arriva a 28 m a qualità alta, 16 a media, e a bassa non c'è.
- Qualche albero del quartiere ha cambiato posto: non ne crescono più nelle rimesse delle villette.
- A Navi l'erba non c'è ancora.

## Provato

- Nel gioco, di giorno e di notte, da una ventina di punti. Tempo di disegno uguale con e senza erba (8,3 ms su questo
  computer); camminando il ricalcolo costa al massimo 5 ms, una volta ogni metro e poco più.

## Non provato

- Su un computer debole. Se la roba piccola lasciata sul prato si vede bene lo stesso.
