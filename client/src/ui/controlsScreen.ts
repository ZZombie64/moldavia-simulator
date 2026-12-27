import { $ } from './dom';
import { L } from '@game/shared';
import { createTabs } from './tabs';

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
    L('premi ◐ L', 'press ◐ L', 'pulsa ◐ L'),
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
    'LT',
  ],
  [
    'G',
    L(
      'posare ciò che hai in mano',
      'put down what you’re holding',
      'dejar lo que llevas en las manos',
    ),
    'X',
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
    L('premi ◐ R', 'press ◐ R', 'pulsa ◐ R'),
  ],
  ['M', L('mappa di carta', 'paper map', 'mapa de papel'), '▲'],
  [
    'P',
    L(
      'di giorno: sei pronto a uscire, o ci ripensi; il capo lo tiene premuto e si esce',
      'by day: you’re ready to go out, or not any more; the boss holds it and you all leave',
      'de día: estás listo para salir, o ya no; el jefe lo mantiene y salís',
    ),
  ],
  [
    '1–5',
    L(
      'mangiare o bere la spesa dello Sputnik',
      'eat or drink your Sputnik groceries',
      'comer o beber la compra del Sputnik',
    ),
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
    'LT',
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
  ['R', L('ricaricare', 'reload', 'recargar'), 'LB'],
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
  ['W S', L('gas, freno', 'throttle, brake', 'gas, freno'), 'RT LT'],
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
  ['V', L('visuale', 'view', 'vista'), '◀'],
  ['H L', L('clacson, fari', 'horn, headlights', 'claxon, luces'), 'B'],
  ['T', L('radio', 'radio', 'radio'), '▶'],
  [
    'Y',
    L(
      'davanti: mettere una canzone, da file o da YouTube',
      'front seats: put on a song, from a file or YouTube',
      'delante: poner una canción, de un archivo o de YouTube',
    ),
    'Y',
  ],
  [
    'U',
    L(
      'canzone di YouTube nel browser; in Discord, accende l’antenna',
      'YouTube song in the browser; in Discord, turns the aerial on',
      'canción de YouTube en el navegador; en Discord, enciende la antena',
    ),
  ],
  ['F', L('finestrino', 'window', 'ventanilla'), L('premi ◐ R', 'press ◐ R', 'pulsa ◐ R')],
  [
    'R',
    L('raddrizzare la macchina ribaltata', 'flip the car back over', 'enderezar el coche volcado'),
    L('premi ◐ L', 'press ◐ L', 'pulsa ◐ L'),
  ],
  [
    'K J',
    L(
      'auto della fuga: alzare, abbassare',
      'getaway car: raise, lower',
      'coche de la fuga: subir, bajar',
    ),
    '▲',
  ],
  [
    'SHIFT W',
    L(
      'motorino col 70cc: impennare; SHIFT e S, stoppino',
      'scooter with the 70cc: wheelie; SHIFT and S, stoppie',
      'ciclomotor con el 70cc: caballito; SHIFT y S, invertido',
    ),
  ],
];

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
  page.append(table);
};

export function bindControls() {
  const tabs = createTabs($('ctl-tabs'), $('ctl-page'), [
    { id: 'piedi', name: () => L('A PIEDI', 'ON FOOT', 'A PIE'), fill: fill(FOOT) },
    { id: 'ruoli', name: () => L('RUOLI', 'ROLES', 'PAPELES'), fill: fill(ROLES) },
    { id: 'colpo', name: () => L('IL COLPO', 'THE HEIST', 'EL GOLPE'), fill: fill(HEIST) },
    { id: 'guida', name: () => L('AL VOLANTE', 'DRIVING', 'AL VOLANTE'), fill: fill(CAR) },
  ]);
  addEventListener('langchange', tabs.draw);
  tabs.draw();
  return tabs;
}
