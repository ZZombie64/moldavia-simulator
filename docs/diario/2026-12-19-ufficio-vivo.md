# L'ufficio NAVI vivo: impiegati, guardie, telefoni, milizia

- **Chi:** Davide, con Claude
- **Ramo:** `ufficio-vivo`
- **Cosa cambia per chi gioca:**
  - **Ingresso:**
    - tolta la fascia scura che passava davanti alla porta;
    - nuova porta a vetri a due ante, aperta di giorno, chiusa e sbarrata di notte;
    - il receptionist ora sta dietro un bancone grande, girato verso la porta.
  - **Di giorno l'ufficio è aperto:** ci sono i 39 impiegati e tre guardie armate che fanno il giro, una per piano.
    **Di notte** è chiuso: dentro non c'è nessuno.
  - **Si può uccidere chiunque, impiegati e guardie.** Di giorno l'Armato può tirare fuori l'arma (Q) solo dentro
    l'ufficio; in strada torna in tasca.
  - **L'allarme** scatta se uno della banda spara, punta l'arma a un impiegato o si fa vedere armato da una guardia.
    Gli impiegati alzano le mani, scappano giù per le scale e fuori, oppure telefonano alla milizia: dalla scrivania,
    dal telefono a muro o da quello sul tavolo delle riunioni. Chi è puntato alza le mani e smette di chiamare.
  - **Le guardie allertate** prendono la mira e sparano.
  - **La milizia:** se una chiamata va a segno arriva dopo 45 s, col fuoristrada e due agenti alla porta. Chi è dentro
    è preso.
  - **Di giorno niente cella:** chi è preso o colpito si risveglia alla base e la banda paga, 150 L o 90 L.
- **Come è fatto:** sul modello del garage.
  - `shared/src/office.ts`: misure, posti, strade di fuga, telefoni, tempi, stato.
  - `server/src/office.ts`: la classe `Office` con le regole.
  - `client/src/npc/office.ts`: dove sta ognuno, calcolato dall'ora del server, uguale per tutti senza mandare
    posizioni.
  - Modelli nuovi in `catalog/navi/ufficio.ts`: `guardia-navi`, `bancone-reception`, `telefono-scrivania`,
    `porta-vetri`. `impiegato-navi` ora sta anche in piedi.
- **Parti di altri toccate:**
  - `characters/ragdoll.ts`: `PersonLook` ha i colori facoltativi. Chi non li passa resta com'era.
  - `server/src/room.ts`: lo sparo di giorno è permesso solo dentro l'ufficio, con le sue regole. Di notte non
    cambia niente.
  - `server/src/game.ts`: il messaggio `office`.
  - `shared/src/index.ts`: `ShotHit` «office», i messaggi `office`, `officeShot`, `officeOut`, `office` nella
    fotografia.
  - `game/night.ts`: crea l'ufficio, gestisce i messaggi, Q di giorno nell'ufficio, il ritorno alla base.
  - `docs/ARCHITETTURA.md`: una riga in «Chi decide cosa».
- **Provato:**
  - typecheck e build passano;
  - nel browser, di giorno:
    - ingresso, bancone, porta e guardia;
    - allarme visto da una guardia;
    - impiegati con le mani alzate;
    - la guardia spara: un colpo mancato, poi colpito e risvegliato alla base;
    - uccisi un impiegato e una guardia;
    - la chiamata e l'arrivo della milizia, preso perché dentro;
    - gli impiegati che scappano dalla porta;
  - di notte la porta chiusa blocca e la reception è vuota;
  - due schede: gli impiegati fermi stanno negli stessi punti.
- **Non provato:** su Discord; con più di un Armato che spara insieme.
