import { L, setLang, type Lang } from '@game/shared';
import { applyPageLang } from './lang';
import { resetSettings, saveSettings, settings, type Settings } from './settings';
import { createTabs } from './tabs';

// La schermata delle impostazioni, uguale dal menu e dalla pausa. Le voci sono un elenco: per aggiungerne una basta una
// riga qui e il suo campo in ui/settings.ts. Tutto vale subito e resta salvato.

type Keys<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];
interface Base {
  name: () => string;
  /** cosa fa, scritto in fondo quando ci si va sopra */
  help: () => string;
}
type Row = Base &
  (
    | {
        kind: 'range';
        key: Keys<number>;
        min: number;
        max: number;
        step: number;
        show: (v: number) => string;
      }
    | { kind: 'choice'; key: keyof Settings; of: [value: unknown, name: () => string][] }
    | { kind: 'action'; label: () => string; run: () => void }
  );

const pct = (v: number) => `${Math.round(v * 100)}%`;
const times = (v: number) => `×${v.toFixed(1)}`;
const range = (
  key: Keys<number>,
  [min, max, step]: [number, number, number],
  show: (v: number) => string,
  name: () => string,
  help: () => string,
): Row => ({ kind: 'range', key, min, max, step, show, name, help });
const choice = (
  key: keyof Settings,
  of: [unknown, () => string][],
  name: () => string,
  help: () => string,
): Row => ({ kind: 'choice', key, of, name, help });
const YES = () => L('SÌ', 'ON', 'SÍ');
const NO = () => L('NO', 'OFF', 'NO');
const toggle = (key: Keys<boolean>, name: () => string, help: () => string) =>
  choice(
    key,
    [
      [true, YES],
      [false, NO],
    ],
    name,
    help,
  );
const word = (s: string) => () => s;

const full = () => !!document.fullscreenElement;
const toggleFull = () =>
  void (full() ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
    () => {},
  );

const GAME = (): Row[] => [
  choice(
    'lang',
    [
      ['it', word('ITALIANO')],
      ['en', word('ENGLISH')],
      ['es', word('ESPAÑOL')],
    ],
    () => L('Lingua', 'Language', 'Idioma'),
    () =>
      L(
        'Ognuno legge il gioco nella sua, anche nella stessa banda.',
        'Everyone reads the game in their own, even in the same gang.',
        'Cada cual lee el juego en el suyo, también en la misma banda.',
      ),
  ),
  toggle(
    'guide',
    () => L('Guida della prima notte', 'First night guide', 'Guía de la primera noche'),
    () =>
      L(
        'Ti dice cosa fare dal garage al primo bottino.',
        'Tells you what to do, from the garage to your first loot.',
        'Te dice qué hacer, desde el garaje hasta el primer botín.',
      ),
  ),
  range(
    'hud',
    [0.8, 1.4, 0.1],
    pct,
    () => L('Grandezza delle scritte', 'Text size', 'Tamaño de los textos'),
    () =>
      L(
        'Suggerimenti, obiettivi, munizioni e avvisi durante la partita.',
        'Hints, objectives, ammo and messages while you play.',
        'Ayudas, objetivos, munición y avisos durante la partida.',
      ),
  ),
  choice(
    'crosshair',
    [
      ['off', NO],
      ['dot', () => L('PUNTO', 'DOT', 'PUNTO')],
      ['big', () => L('GRANDE', 'LARGE', 'GRANDE')],
    ],
    () => L('Mirino', 'Crosshair', 'Punto de mira'),
    () =>
      L(
        'Senza, le tacche delle 9mm nel colpo restano.',
        'Without it, the 9mm sight marks in the heist stay.',
        'Sin él, las marcas de la 9 mm en el golpe se quedan.',
      ),
  ),
  choice(
    'crosshairColor',
    [
      ['white', () => L('BIANCO', 'WHITE', 'BLANCO')],
      ['green', () => L('VERDE', 'GREEN', 'VERDE')],
      ['yellow', () => L('GIALLO', 'YELLOW', 'AMARILLO')],
      ['red', () => L('ROSSO', 'RED', 'ROJO')],
    ],
    () => L('Colore del mirino', 'Crosshair colour', 'Color del punto de mira'),
    () =>
      L(
        'Verde e giallo si vedono meglio di notte.',
        'Green and yellow stand out better at night.',
        'El verde y el amarillo se ven mejor de noche.',
      ),
  ),
  toggle(
    'osd',
    () => L('Scritte della videocamera', 'Camcorder text', 'Textos de la videocámara'),
    () =>
      L(
        'REC, la data e l’ora. L’ora serve: all’alba si torna.',
        'REC, the date and the time. You need the time: be back by dawn.',
        'REC, la fecha y la hora. La hora importa: al amanecer hay que volver.',
      ),
  ),
  toggle(
    'fps',
    () => L('Contatore FPS', 'FPS counter', 'Contador de FPS'),
    () =>
      L(
        'Quanti fotogrammi al secondo, in alto a sinistra.',
        'Frames per second, top left.',
        'Fotogramas por segundo, arriba a la izquierda.',
      ),
  ),
];

const VIDEO = (): Row[] => [
  ...(document.fullscreenEnabled
    ? [
        {
          kind: 'action' as const,
          name: () => L('Schermo intero', 'Full screen', 'Pantalla completa'),
          help: () =>
            L(
              'Anche F11. ESC esce dallo schermo intero.',
              'F11 works too. ESC leaves full screen.',
              'También con F11. ESC sale de la pantalla completa.',
            ),
          label: () =>
            full()
              ? L('ESCI', 'LEAVE', 'SALIR')
              : L('A SCHERMO INTERO', 'GO FULL SCREEN', 'PANTALLA COMPLETA'),
          run: toggleFull,
        },
      ]
    : []),
  choice(
    'quality',
    [
      ['low', () => L('BASSA', 'LOW', 'BAJA')],
      ['medium', () => L('MEDIA', 'MEDIUM', 'MEDIA')],
      ['high', () => L('ALTA', 'HIGH', 'ALTA')],
    ],
    () => L('Grafica', 'Graphics', 'Gráficos'),
    () =>
      L(
        'Dettagli lontani, erba e grana della plastilina. Se va a scatti, comincia da qui.',
        'Far details, grass and clay grain. If it stutters, start here.',
        'Detalles lejanos, hierba y grano de la plastilina. Si va a tirones, empieza por aquí.',
      ),
  ),
  choice(
    'lines',
    [
      [240, word('240')],
      [360, word('360')],
      [480, word('480')],
      [720, word('720')],
    ],
    () => L('Risoluzione (righe)', 'Resolution (lines)', 'Resolución (líneas)'),
    () =>
      L(
        '240 è quella della videocamera. Più righe, immagine più nitida e computer più sotto sforzo.',
        '240 is the camcorder’s own. More lines, a sharper picture and a harder-working computer.',
        '240 es la de la videocámara. Más líneas, imagen más nítida y más trabajo para el ordenador.',
      ),
  ),
  range(
    'view',
    [80, 260, 10],
    (v) => `${v} m`,
    () => L('Distanza visiva', 'View distance', 'Distancia de visión'),
    () =>
      L(
        'Oltre c’è solo la foschia. Più corta, più fluido.',
        'Beyond it there’s only haze. Shorter runs smoother.',
        'Más allá solo hay neblina. Más corta, más fluido.',
      ),
  ),
  choice(
    'fpsLimit',
    [
      [30, word('30')],
      [60, word('60')],
      [120, word('120')],
      [0, NO],
    ],
    () => L('Limite di FPS', 'FPS limit', 'Límite de FPS'),
    () =>
      L(
        'Meno fotogrammi, meno ventole e più batteria.',
        'Fewer frames, less fan noise and more battery.',
        'Menos fotogramas, menos ventiladores y más batería.',
      ),
  ),
  range(
    'fov',
    [60, 110, 1],
    (v) => `${v}°`,
    () => L('Campo visivo', 'Field of view', 'Campo de visión'),
    () =>
      L(
        'Quanto si vede ai lati. Se ti viene la nausea, prova ad alzarlo.',
        'How much you see to the sides. If you feel sick, try raising it.',
        'Cuánto se ve a los lados. Si te mareas, prueba a subirlo.',
      ),
  ),
  range(
    'brightness',
    [0.6, 1.8, 0.05],
    pct,
    () => L('Luminosità', 'Brightness', 'Brillo'),
    () =>
      L(
        'Le notti sono buie apposta, ma non al punto di non vedere le scale.',
        'Nights are dark on purpose, but you should still see the stairs.',
        'Las noches son oscuras a propósito, pero las escaleras deberían verse.',
      ),
  ),
  range(
    'vhs',
    [0, 1, 0.05],
    pct,
    () => L('Effetto VHS', 'VHS effect', 'Efecto VHS'),
    () =>
      L(
        'Righe, grana e colori sbavati del nastro. A zero l’immagine è pulita.',
        'Scan lines, grain and smeared tape colours. At zero the picture is clean.',
        'Líneas, grano y colores corridos de la cinta. A cero, la imagen es limpia.',
      ),
  ),
  toggle(
    'glitch',
    () => L('Disturbo negli urti', 'Glitch on impact', 'Interferencias en los golpes'),
    () =>
      L(
        'L’immagine che si strappa a botte, spari e arresti. Spegnilo se i lampi ti danno fastidio.',
        'The picture tearing on crashes, shots and arrests. Turn it off if flashes bother you.',
        'La imagen que se rompe con choques, tiros y detenciones. Apágalo si te molestan los destellos.',
      ),
  ),
  range(
    'shake',
    [0, 1, 0.1],
    pct,
    () => L('Scosse della videocamera', 'Camera shake', 'Temblor de la cámara'),
    () =>
      L(
        'Passi, spari e colpi presi. A zero la mano è ferma.',
        'Footsteps, gunshots and hits taken. At zero the hand is steady.',
        'Pasos, disparos y golpes recibidos. A cero, el pulso es firme.',
      ),
  ),
];

const AUDIO = (): Row[] => {
  const vol = (key: Keys<number>, name: () => string, help: () => string) =>
    range(key, [0, 1, 0.05], pct, name, help);
  return [
    vol(
      'volume',
      () => L('Volume generale', 'Master volume', 'Volumen general'),
      () => L('Tutto quanto.', 'Everything.', 'Todo.'),
    ),
    vol(
      'effects',
      () => L('Effetti', 'Effects', 'Efectos'),
      () =>
        L(
          'Passi, porte, spari, motori e voci. I passi degli altri servono: non spegnerli.',
          'Footsteps, doors, gunshots, engines and voices. You need to hear other people’s steps: don’t mute them.',
          'Pasos, puertas, disparos, motores y voces. Los pasos ajenos importan: no los quites.',
        ),
    ),
    vol(
      'ambience',
      () => L('Ambiente', 'Ambience', 'Ambiente'),
      () =>
        L(
          'Grilli, uccelli, il lago e il treno lontano.',
          'Crickets, birds, the lake and a distant train.',
          'Grillos, pájaros, el lago y un tren a lo lejos.',
        ),
    ),
    vol(
      'music',
      () => L('Musica', 'Music', 'Música'),
      () =>
        L(
          'Il menu, il colpo in banca e la festa di nozze.',
          'The menu, the bank heist and the wedding.',
          'El menú, el golpe al banco y la boda.',
        ),
    ),
    vol(
      'radio',
      () => L('Radio e cassette', 'Radio and tapes', 'Radio y cintas'),
      () =>
        L(
          'L’autoradio, la radio del garage, quelle delle case e le vostre cassette.',
          'The car radio, the garage radio, the ones in the flats and your own tapes.',
          'La radio del coche, la del garaje, las de las casas y vuestras cintas.',
        ),
    ),
    toggle(
      'muteAway',
      () => L('Zitto in secondo piano', 'Mute in background', 'Silencio en segundo plano'),
      () =>
        L(
          'Niente suoni quando guardi un’altra finestra. Dentro Discord anche la chat conta come un’altra finestra.',
          'No sound while you’re in another window. Inside Discord the chat counts as another window too.',
          'Sin sonido mientras miras otra ventana. En Discord, el chat también cuenta como otra ventana.',
        ),
    ),
  ];
};

const CONTROLS = (): Row[] => [
  range(
    'sensitivity',
    [0.1, 3, 0.1],
    times,
    () => L('Sensibilità del mouse', 'Mouse sensitivity', 'Sensibilidad del ratón'),
    () => L('Quanto gira la testa.', 'How far your head turns.', 'Cuánto gira la cabeza.'),
  ),
  range(
    'aimSensitivity',
    [0.3, 1.6, 0.1],
    times,
    () => L('Sensibilità mirando', 'Aiming sensitivity', 'Sensibilidad al apuntar'),
    () =>
      L(
        'Col clic destro tenuto, nel colpo in banca.',
        'While holding right click, in the bank heist.',
        'Con el clic derecho pulsado, en el golpe al banco.',
      ),
  ),
  toggle(
    'invertY',
    () =>
      L('Mouse: su e giù invertiti', 'Mouse: invert up and down', 'Ratón: invertir arriba y abajo'),
    () =>
      L(
        'Mouse avanti, sguardo in basso.',
        'Push the mouse forward to look down.',
        'Ratón hacia delante, mirada hacia abajo.',
      ),
  ),
  choice(
    'crouch',
    [
      ['tap', () => L('COLPETTO O TIENI', 'TAP OR HOLD', 'TOCAR O MANTENER')],
      ['hold', () => L('SOLO TENUTO', 'HOLD ONLY', 'SOLO MANTENER')],
    ],
    () => L('Accucciarsi (CTRL)', 'Crouch (CTRL)', 'Agacharse (CTRL)'),
    () =>
      L(
        'Con un colpetto resti giù finché non lo ripremi.',
        'Tap it and you stay down until you press it again.',
        'Con un toque sigues agachado hasta que lo vuelvas a pulsar.',
      ),
  ),
  choice(
    'run',
    [
      ['hold', () => L('TIENI', 'HOLD', 'MANTENER')],
      ['toggle', () => L('COLPETTO', 'TAP', 'TOCAR')],
    ],
    () => L('Correre (SHIFT)', 'Run (SHIFT)', 'Correr (SHIFT)'),
    () =>
      L(
        'Con un colpetto corri finché non ti fermi.',
        'Tap it and you run until you stop.',
        'Con un toque corres hasta que te pares.',
      ),
  ),
  range(
    'padSensitivity',
    [0.3, 3, 0.1],
    times,
    () => L('Controller: sensibilità', 'Controller: sensitivity', 'Mando: sensibilidad'),
    () => L('La levetta destra.', 'The right stick.', 'La palanca derecha.'),
  ),
  range(
    'deadzone',
    [0.05, 0.4, 0.01],
    pct,
    () => L('Controller: zona morta', 'Controller: dead zone', 'Mando: zona muerta'),
    () =>
      L(
        'Alzala se la visuale si muove da sola.',
        'Raise it if the view drifts on its own.',
        'Súbela si la vista se mueve sola.',
      ),
  ),
  toggle(
    'padInvertY',
    () =>
      L(
        'Controller: su e giù invertiti',
        'Controller: invert up and down',
        'Mando: invertir arriba y abajo',
      ),
    () =>
      L(
        'Levetta avanti, sguardo in basso.',
        'Push the stick forward to look down.',
        'Palanca hacia delante, mirada hacia abajo.',
      ),
  ),
];

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Disegna la schermata e avvisa chi deve applicare le modifiche. */
export function bindSettings(onChange: () => void) {
  const help = $('set-help');
  const changed = () => {
    saveSettings();
    onChange();
  };

  const control = (row: Row): HTMLElement => {
    if (row.kind === 'range') {
      const box = document.createElement('div');
      box.className = 'slide';
      const input = document.createElement('input');
      const out = document.createElement('span');
      input.type = 'range';
      input.dataset.key = row.key;
      input.min = String(row.min);
      input.max = String(row.max);
      input.step = String(row.step);
      const show = () => {
        input.value = String(settings[row.key]);
        out.textContent = row.show(settings[row.key]);
        input.style.setProperty(
          '--at',
          `${((settings[row.key] - row.min) / (row.max - row.min)) * 100}%`,
        );
      };
      input.setAttribute('aria-label', row.name());
      input.addEventListener('input', () => {
        (settings as Record<string, unknown>)[row.key] = Number(input.value);
        show();
        changed();
      });
      show();
      box.append(input, out);
      return box;
    }
    const box = document.createElement('div');
    box.className = 'choice';
    if (row.kind === 'action') {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = row.label();
      b.addEventListener('click', row.run);
      box.append(b);
      return box;
    }
    for (const [value, name] of row.of) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = name();
      b.dataset.key = row.key;
      b.dataset.value = String(value);
      const on = settings[row.key] === value;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', () => {
        if (row.key === 'lang') return chooseLang(value as Lang);
        (settings as Record<string, unknown>)[row.key] = value;
        for (const o of box.querySelectorAll('button')) {
          o.classList.toggle('on', o === b);
          o.setAttribute('aria-pressed', String(o === b));
        }
        changed();
      });
      box.append(b);
    }
    return box;
  };

  const fill = (rows: () => Row[]) => (page: HTMLElement) => {
    help.textContent = '';
    for (const row of rows()) {
      const line = document.createElement('div');
      line.className = 'setting';
      const name = document.createElement('span');
      name.className = 't';
      name.textContent = row.name();
      line.append(name, control(row));
      const tell = () => (help.textContent = row.help());
      line.addEventListener('pointerenter', tell);
      line.addEventListener('focusin', tell);
      page.append(line);
    }
  };

  const tabs = createTabs($('set-tabs'), $('set-page'), [
    { id: 'gioco', name: () => L('GIOCO', 'GAME', 'JUEGO'), fill: fill(GAME) },
    { id: 'comandi', name: () => L('COMANDI', 'CONTROLS', 'CONTROLES'), fill: fill(CONTROLS) },
    { id: 'video', name: () => L('VIDEO', 'VIDEO', 'VÍDEO'), fill: fill(VIDEO) },
    { id: 'audio', name: () => L('AUDIO', 'AUDIO', 'AUDIO'), fill: fill(AUDIO) },
  ]);

  // la lingua: i testi fissi cambiano subito, quelli del gioco al prossimo aggiornamento
  const menuLangs = document.querySelectorAll<HTMLButtonElement>('#menu-lang [data-lang]');
  const showLang = () =>
    menuLangs.forEach((b) => {
      b.classList.toggle('on', b.dataset.lang === settings.lang);
      b.setAttribute('aria-pressed', String(b.dataset.lang === settings.lang));
    });
  const chooseLang = (lang: Lang) => {
    settings.lang = lang;
    setLang(lang);
    changed();
    applyPageLang();
    showLang();
    tabs.draw();
    dispatchEvent(new Event('langchange'));
    document.querySelector<HTMLElement>(`#set-page [data-value="${lang}"]`)?.focus();
  };
  menuLangs.forEach((b) => b.addEventListener('click', () => chooseLang(b.dataset.lang as Lang)));

  $('btn-reset').addEventListener('click', () => {
    resetSettings();
    onChange();
    tabs.draw();
  });
  // la guida si spegne da sola a fine prima notte, e lo schermo intero anche con F11
  addEventListener('guidechange', tabs.draw);
  document.addEventListener('fullscreenchange', tabs.draw);

  applyPageLang();
  showLang();
  tabs.draw();
  return tabs;
}
