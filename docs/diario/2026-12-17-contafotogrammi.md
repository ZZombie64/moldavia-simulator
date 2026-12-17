# 2026-12-17 · contafotogrammi

**Chi:** Phil con Claude

## Cosa ho fatto

- Nella sovrimpressione della videocamera, sotto REC, c'è il contatore dei fotogrammi al secondo («60 FPS»), nello
  stesso stile; si aggiorna due volte al secondo (`#fps` in `client/index.html`, stile in `style.css`, conto in
  `main.ts` alla fine del ciclo dei fotogrammi).

## Parti di altri che ho toccato

- `client/src/main.ts`: solo una riga in fondo a `frame` e il contatore subito sotto.

## Prove

- `npm run typecheck`, `npm run build`: a posto. Mock: il contatore compare sotto REC mentre si gioca (con la scheda
  nascosta segna 1 FPS, perché il browser rallenta le schede nascoste).
