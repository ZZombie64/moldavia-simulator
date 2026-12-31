import { $ } from './dom';
import { L } from '@game/shared';
import { createTabs } from './tabs';
import { padSeen } from '../base/gamepad';

// La schermata dei comandi: una scheda per situazione, una riga per tasto. Un tasto nuovo nel gioco va aggiunto qui
// (e, se c'è, il suo pulsante del controller: base/gamepad.ts).

/** i tasti (separati da uno spazio: uno per riquadro) e cosa fanno; pad: il pulsante del controller */
type Line = [keys: string, what: string, pad?: string];

const SPACE = () => L('SPAZIO', 'SPACE', 'ESPACIO');
const CLICK = () => L('CLIC', 'CLICK', 'CLIC');

const FOOT = (): Line[] => [
  ['W A S D', L('camminare', 'walk', 'andar'), '◐ L'],
  ['MOUSE', L('guardarsi intorno', 'look around', 'mirar alrededor'), '◐ R'],
  [
    'SHIFT',
    L('correre: si va forte e si fa rumore', 'run: fast, and noisy', 'correr: rápido, y con ruido'),
    'L3',
  ],
  [
    SPACE(),
    L(
      'saltare, anche sopra fili, cocci e pozzanghere',
      'jump, also over wires, broken glass and puddles',
      'saltar, también por encima de cables, cristales y charcos',
    ),
    'A',
  ],
  [
    'CTRL',
    L(
      'accucciarsi: piano, zitti, e ti vedono da meno lontano',
      'crouch: slow, quiet, and harder to spot from afar',
      'agacharse: despacio, en silencio, y te ven desde menos lejos',
    ),
    'B',
  ],
  [
    'Z',
    L(
      'buttarsi a terra; ti rialzi da solo dopo un attimo',
      'throw yourself on the ground; you get up by yourself after a moment',
      'tirarse al suelo; te levantas solo al momento',
    ),
    '◀',
  ],
  [
    `E ${SPACE()}`,
    L(
      'sul divano o in poltrona, nel garage: E siediti, SPAZIO alzati',
      'on the garage sofa or armchair: E sit down, SPACE stand up',
      'en el sofá o el sillón del garaje: E siéntate, ESPACIO levántate',
    ),
    'X A',
  ],
  [
    'E',
    L(
      'prendere, aprire, usare; tieni premuto per scassinare, frugare, disarmare, legare',
      'take, open, use; hold it to pick locks, search, disarm, tie people up',
      'coger, abrir, usar; mantenlo para forzar cerraduras, registrar, desarmar, atar',
    ),
    'X',
  ],
  [
    'G',
    L(
      'posare ciò che hai in mano',
      'put down what you’re holding',
      'dejar lo que llevas en las manos',
    ),
    'LT',
  ],
  [
    'I TAB',
    L(
      'tasche e borse: trascina dentro la roba, R la gira',
      'pockets and bags: drag the stuff in, R rotates it',
      'bolsillos y bolsas: arrastra dentro las cosas, R las gira',
    ),
    'Y',
  ],
  [
    'F',
    L(
      'torcia: accesa, ti si vede da più lontano',
      'torch: when it’s on you can be seen from further away',
      'linterna: encendida, te ven desde más lejos',
    ),
    '▲',
  ],
  ['M', L('mappa di carta', 'paper map', 'mapa de papel'), 'BACK'],
  [
    'P',
    L(
      'di giorno: sei pronto a uscire, o ci ripensi; il capo lo tiene premuto e si esce',
      'by day: you’re ready to go out, or not any more; the boss holds it and you all leave',
      'de día: estás listo para salir, o ya no; el jefe lo mantiene y salís',
    ),
    '▶',
  ],
  [
    '1–5',
    L(
      'mangiare o bere la spesa dello Sputnik',
      'eat or drink your Sputnik groceries',
      'comer o beber la compra del Sputnik',
    ),
    '▼',
  ],
  [
    'B',
    L(
      'accendere o buttare una sigaretta',
      'light or toss a cigarette',
      'encender o tirar un cigarrillo',
    ),
    '▼',
  ],
  [
    'ESC',
    L('pausa: il mondo va avanti', 'pause: the world goes on', 'pausa: el mundo sigue'),
    'START',
  ],
];

const ROLES = (): Line[] => [
  [
    'Q',
    L(
      'Armato: tirare fuori o mettere via l’arma di stanotte',
      'Gunman: draw or put away tonight’s weapon',
      'Pistolero: sacar o guardar el arma de esta noche',
    ),
    'RB',
  ],
  [
    CLICK(),
    L(
      'sparare; tieni qualcuno sotto tiro e alza le mani',
      'shoot; keep someone covered and they put their hands up',
      'disparar; apunta a alguien un rato y levanta las manos',
    ),
    'RT',
  ],
  [
    'R',
    L(
      'Forte: sollevare chi hai davanti, gente, cani e compagni a terra; poi riprendi fiato',
      'Muscle: lift whoever is in front of you, people, dogs and downed mates; then catch your breath',
      'Forzudo: levantar a quien tengas delante, gente, perros y colegas caídos; luego recuperas el aliento',
    ),
    'LB',
  ],
  [
    `${CLICK()} R`,
    L(
      'Forte, con qualcuno in braccio: lanciare, posare',
      'Muscle, carrying someone: throw, put down',
      'Forzudo, con alguien en brazos: lanzar, dejar en el suelo',
    ),
    'RT LB',
  ],
  [
    'E',
    L(
      'alle spalle di chi ha le mani in alto: lo stende',
      'behind someone with their hands up: knocks them out',
      'por la espalda, a quien tenga las manos en alto: lo tumba',
    ),
    'X',
  ],
];

const HEIST = (): Line[] => [
  [
    'Q',
    L(
      'tirare fuori la 9mm; per l’Armato, poi, la mitraglietta',
      'take out the 9mm; for the Gunman, the submachine gun next',
      'sacar la 9 mm; el Pistolero, después, el subfusil',
    ),
    'RB',
  ],
  [
    CLICK(),
    L(
      'sparare: in testa fa molto più male',
      'shoot: headshots hurt far more',
      'disparar: en la cabeza duele mucho más',
    ),
    'RT',
  ],
  [
    L('CLIC-DESTRO', 'RIGHT-CLICK', 'CLIC-DERECHO'),
    L(
      'tenuto, mirare: colpi più precisi, passi più lenti',
      'hold to aim: tighter shots, slower steps',
      'mantener para apuntar: más precisión, pasos más lentos',
    ),
    'LT',
  ],
  ['R', L('ricaricare', 'reload', 'recargar'), 'X LB'],
  [
    'C',
    L(
      'fischiare piano: la guardia più vicina viene a vedere',
      'whistle softly: the nearest guard comes to look',
      'silbar flojito: el guardia más cercano viene a mirar',
    ),
    '▶',
  ],
  [
    'CTRL',
    L(
      'accovacciati i passi non si sentono; fermi, il mirino si stringe',
      'crouched, your steps make no sound; standing still, the sights tighten',
      'agachados, los pasos no se oyen; quietos, la mira se cierra',
    ),
    'B',
  ],
];

const CAR = (): Line[] => [
  [
    'W S',
    L(
      'gas, freno; col controller LT da fermi è la retro, per tutti',
      'throttle, brake; on a controller LT when stopped is reverse, for everyone',
      'gas, freno; con el mando LT en parado es la marcha atrás, para todos',
    ),
    'RT LT',
  ],
  ['A D', L('sterzo', 'steer', 'dirección'), '◐ L'],
  [SPACE(), L('freno a mano', 'handbrake', 'freno de mano'), 'A'],
  [
    'SHIFT Z',
    L(
      'marcia su, marcia giù; l’Autista ha il cambio automatico, e S da fermi è la retro',
      'gear up, gear down; the Driver has an automatic, and S when stopped is reverse',
      'subir y bajar marcha; el Conductor tiene cambio automático, y S en parado es la marcha atrás',
    ),
    'RB LB',
  ],
  ['E', L('salire, scendere', 'get in, get out', 'subir, bajar'), 'X'],
  ['V', L('visuale', 'view', 'vista'), 'Y'],
  ['H L', L('clacson, fari', 'horn, headlights', 'claxon, luces'), 'B ▲'],
  ['T', L('radio', 'radio', 'radio'), '▶'],
  [
    'Y',
    L(
      'davanti: mettere una canzone, da file o da YouTube',
      'front seats: put on a song, from a file or YouTube',
      'delante: poner una canción, de un archivo o de YouTube',
    ),
    '▼',
  ],
  [
    'U',
    L(
      'canzone di YouTube nel browser; in Discord, accende l’antenna',
      'YouTube song in the browser; in Discord, turns the aerial on',
      'canción de YouTube en el navegador; en Discord, enciende la antena',
    ),
  ],
  ['F', L('finestrino', 'window', 'ventanilla'), '◀'],
  [
    'R',
    L('raddrizzare la macchina ribaltata', 'flip the car back over', 'enderezar el coche volcado'),
    'L3',
  ],
  [
    'K J',
    L(
      'auto della fuga: alzare, abbassare',
      'getaway car: raise, lower',
      'coche de la fuga: subir, bajar',
    ),
    '▼',
  ],
  [
    'SHIFT W',
    L(
      'motorino col 70cc: impennare; SHIFT e S, stoppino',
      'scooter with the 70cc: wheelie; SHIFT and S, stoppie',
      'ciclomotor con el 70cc: caballito; SHIFT y S, invertido',
    ),
    'RB RT',
  ],
];

/** armadio, negozi, officina, lavagna e borse: dal controller si usano con un puntatore (ui/padCursor.ts) */
const PANELS = (): Line[] => [
  ['MOUSE', L('muovere il puntatore', 'move the pointer', 'mover el puntero'), '◐ L'],
  [
    CLICK(),
    L(
      'scegliere, comprare; tenuto, trascinare la roba',
      'pick, buy; hold it to drag stuff',
      'elegir, comprar; mantenlo para arrastrar cosas',
    ),
    'A',
  ],
  ['E ESC', L('chiudere', 'close', 'cerrar'), 'B'],
  [
    'R',
    L('nelle borse: girare la roba', 'in the bags: rotate stuff', 'en las bolsas: girar las cosas'),
    'X',
  ],
  [
    'A D',
    L(
      'girare il manichino e i mezzi in mostra',
      'rotate the dummy and the vehicles on show',
      'girar el maniquí y los vehículos expuestos',
    ),
    'LB RB',
  ],
  [L('ROTELLA', 'WHEEL', 'RUEDA'), L('scorrere', 'scroll', 'desplazarse'), '◐ R'],
];

/** cosa vede il browser: su Steam Deck, se il layout è quello da tastiera e mouse, il controller non c'è proprio */
function padState() {
  const g = padSeen();
  if (g?.ok) return L(`Controller: ${g.name}`, `Controller: ${g.name}`, `Mando: ${g.name}`);
  if (g)
    return L(
      `Controller non riconosciuto: ${g.name}. Prova a collegarlo passando da Steam.`,
      `Controller not recognised: ${g.name}. Try connecting it through Steam.`,
      `Mando no reconocido: ${g.name}. Prueba a conectarlo a través de Steam.`,
    );
  return L(
    'Nessun controller: se c’è, premi un pulsante. Su Steam Deck avvia il browser o Discord da Steam e, nelle impostazioni del controller di Steam, scegli il layout «Gamepad»: quello da tastiera e mouse manda al gioco tasti veri.',
    'No controller: if you have one, press a button. On Steam Deck start the browser or Discord from Steam and, in Steam’s controller settings, pick the “Gamepad” layout: the keyboard and mouse one sends the game real keys.',
    'Ningún mando: si lo tienes, pulsa un botón. En Steam Deck abre el navegador o Discord desde Steam y, en los ajustes del mando de Steam, elige la disposición «Gamepad»: la de teclado y ratón le manda al juego teclas de verdad.',
  );
}
const note = (text: string) => {
  const p = document.createElement('p');
  p.className = 'pad-note';
  p.textContent = text; // il nome del controller lo scrive chi l'ha fatto: mai innerHTML
  return p;
};

const fill = (lines: () => Line[]) => (page: HTMLElement) => {
  const table = document.createElement('table');
  const caps = (keys: string) => {
    const td = document.createElement('td');
    for (const k of keys.split(' ')) {
      const cap = document.createElement('kbd');
      cap.textContent = k.replace('-', ' ');
      td.append(cap);
    }
    return td;
  };
  const head = table.createTHead().insertRow();
  for (const t of [
    L('TASTIERA', 'KEYBOARD', 'TECLADO'),
    '',
    L('CONTROLLER', 'CONTROLLER', 'MANDO'),
  ]) {
    const th = document.createElement('th');
    th.textContent = t;
    head.append(th);
  }
  const body = table.createTBody();
  for (const [keys, what, pad] of lines()) {
    const tr = body.insertRow();
    tr.append(caps(keys));
    tr.insertCell().textContent = what;
    const p = tr.insertCell();
    p.textContent = pad ?? '–';
    p.className = 'pad';
  }
  const state = note(padState());
  state.id = 'pad-state';
  page.append(
    state,
    table,
    note(
      L(
        'Tieni ▼ e si apre la ruota: scegli con ◐ R e lascia. L3 e R3: premi la levetta ◐ L o ◐ R. Su Steam Deck e PlayStation LB RB LT RT sono L1 R1 L2 R2.',
        'Hold ▼ to open the wheel: pick with ◐ R and let go. L3 and R3: press the ◐ L or ◐ R stick. On Steam Deck and PlayStation LB RB LT RT are L1 R1 L2 R2.',
        'Mantén ▼ y se abre la rueda: elige con ◐ R y suelta. L3 y R3: pulsa la palanca ◐ L o ◐ R. En Steam Deck y PlayStation LB RB LT RT son L1 R1 L2 R2.',
      ),
    ),
  );
};

export function bindControls() {
  const tabs = createTabs($('ctl-tabs'), $('ctl-page'), [
    { id: 'piedi', name: () => L('A PIEDI', 'ON FOOT', 'A PIE'), fill: fill(FOOT) },
    { id: 'ruoli', name: () => L('RUOLI', 'ROLES', 'PAPELES'), fill: fill(ROLES) },
    { id: 'colpo', name: () => L('IL COLPO', 'THE HEIST', 'EL GOLPE'), fill: fill(HEIST) },
    { id: 'guida', name: () => L('AL VOLANTE', 'DRIVING', 'AL VOLANTE'), fill: fill(CAR) },
    { id: 'pannelli', name: () => L('PANNELLI', 'PANELS', 'PANELES'), fill: fill(PANELS) },
  ]);
  addEventListener('langchange', tabs.draw);
  // solo la riga: rifare la scheda toglierebbe il fuoco a chi ci si muove col controller
  addEventListener('padchange', () => {
    const p = document.getElementById('pad-state');
    if (p) p.textContent = padState();
  });
  tabs.draw();
  return tabs;
}
