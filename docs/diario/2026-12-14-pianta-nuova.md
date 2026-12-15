# La pianta nuova è nel gioco

- **Chi:** Phil, con Claude
- **Ramo:** `pianta-nuova`
- **Cosa cambia per chi gioca:** il quartiere è quello della pianta approvata: 380 m, viale che curva, quattro uscite,
  stradine fino ai portoni, 19 palazzi numerati, mercato, negozi (chiusi), scuola, casa della cultura, casette, fosso con
  gli orti, cantiere fermo. Si aprono i palazzi 3, 4, 5, 10, 16 e 19; il 10 e il 19 ora hanno nove piani. Il garage è
  dov'era. Il traffico non si attraversa più: frena, fa la coda, dà la precedenza, ed è solido.
- **File toccati:**
  - `client/src/world/city/`: `pianta.json` (era in `docs/mappa/`: ora il gioco la legge da lì), `plan.ts`, `roads.ts`
    (stradine, giri a tappe), `terrain.ts`, `courtyards.ts` rifatto; nuovi `places.ts` (dove sta la gente) e `small.ts`
    (negozi, edifici speciali, casette).
  - `npc/traffic.ts` (nuovo), `npc/life.ts`, `npc/militia.ts`: tempi di arrivo dalla lunghezza della strada, sosta lontano
    dagli incroci, la pattuglia frena dietro alle macchine.
  - `world/nav.ts`: le macchine non entrano nel fosso, e le stradine non contano più come marciapiede.
  - `apartmentPlans.ts` e `furnish.ts`: nella casa dell'accumulatore niente mobili fra letto e muro (coi piani nuovi un
    oggetto restava fuori portata).
- **Lavoro di altri:** il ramo contiene i modelli di XVII presi da `modelli-recinti` (arredo, verde, recinti, insegne),
  usati senza cambiarli. Di Davide sono `plan.ts`, i palazzi girati e le strade a linee: tenuti, i dati ora arrivano da
  `pianta.json`. Negozi, speciali e casette sono scatole semplici finché non arrivano i modelli (`negozio`, `casetta`…).
- **Provato:** controllo della pianta, tipi, 76 case; 1120 camminate su strade e marciapiedi, fosso e passerelle; percorsi a
  piedi e in macchina verso ogni portone; traffico simulato (strade libere e ostacoli fermi); pattuglia fino ai palazzi
  aperti e ritorno; nel gioco: mercato, cortili, lavagna e un giro in macchina sul viale, di giorno.
- **Pattuglia e traffico:** si ferma dietro a chi si muove e scansa chi è fermo. In 12 chiamate simulate ai palazzi 5, 10 e 19
  arriva in 17–20 s e se ne va; in una ha sfiorato una macchina per un decimo di secondo.
- **Due schede insieme, di notte:** stessa città (stessi urti e stessa impronta), stesso traffico e stessa pattuglia, con
  circa 2 m di scarto fra le due. Lì è saltato fuori che al palazzo 4 gli agenti restavano impalati: scendevano dalla
  macchina uno dentro l'altro. Nella simulazione non ripartivano nemmeno dal 3 e dal 16, col portone chiuso. Ora scendono staccati, e se dalla chiamata non si passa si mettono a cercare da dove sono.
  Simulato dopo la correzione: la pattuglia arriva e riparte da tutti e sei i palazzi.
- **Non provato:** una notte intera giocata, un inseguimento vero, dentro Discord e su un PC lento.
- **Da sapere:** ogni passo di fisica costa circa 1 ms in più (4,5 invece di 3,4, misurati senza browser: 900 urti in più). Nel
  browser, su un PC veloce, la fisica prende 8 ms a fotogramma; quando il gioco rallenta i passi per fotogramma arrivano a
  4, quindi su un PC lento pesa di più. Quasi 2 ms a passo vengono dalle 948 lastre piatte del terreno: da unire. Una macchina
  abbandonata in mezzo alla corsia la blocca: nessuno sorpassa. Dopo più blocchi insieme due mezzi possono toccarsi un
  attimo agli incroci. Il negozio Sputnik di Davide (PR aperta) qui cade dove c'è l'alimentari: va riposizionato.
