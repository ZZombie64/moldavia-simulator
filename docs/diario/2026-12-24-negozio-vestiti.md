# 24 dicembre 2026: il negozio di vestiti rifatto in Blender

**Chi:** Phil (con Claude) · **Ramo:** `negozio-vestiti`

## Cosa cambia per chi gioca

- **Fuori:** lesene, cornicione coi dentelli e frontone, zoccolo di pietra, tende a righe rosse e crema, porta di legno a due ante, lanterne, vasi, cavalletto dei saldi. Sul fianco una pubblicità dipinta, dietro la porta di servizio coi cartoni.
- **Le vetrine si vedono dentro:** prima erano nere. Ora ci sono manichini in completo, vestito, tuta e giacca di pelle, e scarpe in mostra.
- **Dentro:** noce, carta a righe, velluto rosso, lampadari, due camerini (in uno c'è qualcuno), panca per provare le scarpe, tavolo delle maglie, cappelli, cinture e cravatte, e la scarpa d'oro sul piedistallo.
- **Vestiti e scarpe veri:** cappotti, giacche, vestiti, camicie, tute; stivali, scarpe a punta, tacchi, scarpe da ginnastica. Prima erano scatolette e palline.
- **Di notte:** saracinesche giù, porta chiusa col cartello «ЗАКРЫТО», luci spente.
- Uguali a prima: nome, insegna, logo, posto di Franciscu, prezzi, orari.

## File toccati

- Nuovi `blender/negozio-vestiti/negozio_vestiti.py` (guscio) e `moda.py` (vestiti, scarpe, mobili), coi modelli.
- Rifatti: `vetrata-vestiti`, `stender-vestiti`, `manichino`, `scaffale-scarpe`, `specchio-negozio`, `banco-vestiti`.
- `blender/insegna-vestiti/negozio_vestiti.py`: tiene solo insegna e logo.
- `client/src/world/city/clothesShop.ts`, `client/src/assets/catalog/negozi/vestiti.ts`, `docs/design.md`, `docs/assets.md`.

## Lavoro di altri

L'ultima mano sui pezzi del negozio era di fred (`blender/insegna-vestiti/negozio_vestiti.py`, `catalog/negozi/vestiti.ts`): i
suoi vetrata, stender, manichino, scaffale, specchio e bancone sono sostituiti, per ordine di Phil di rifare il negozio. La sua
insegna, il logo e Franciscu restano com'erano.

## Scelte da confermare [proposta]

- Tutto l'arredo, la scarpa d'oro, il cliente nel camerino, la data «1994» sul frontone.

## Provato

Nel gioco: fuori dai quattro lati, dentro, aperto e chiuso; dodici punti del giro dentro il negozio senza urti. Nessun errore in console.

## Non provato

Un acquisto da Franciscu dopo il cambio (posto e distanza non sono cambiati). In due giocatori insieme.
