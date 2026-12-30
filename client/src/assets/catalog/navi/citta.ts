import type { RGB } from '../../../render/clay';
import { defineAssets, type Kit } from '../../kit';

// Navi, gli edifici della cartina di Davide (docs/mappa/navi/README.md), visti da fuori e chiusi: municipio, banca,
// milizia, posta, mensa, circolo, scuola, torre dell'acqua, chiesa. Municipio (il piano terra) e chiesa sono vuoti
// dentro e ci si entra: l'arredo è in world/navi/interni.ts, le porte e la gente in npc/places.ts. Il mercato è una
// tettoia aperta, con la baracca della cassa: ci si cammina sotto. Poi la benzina, il cantiere delle barche e la collina:
// filari, muretto a secco, lampione, torchio. Davanti +x (dove c'è l'ingresso), origine a terra al centro. I modelli sono
// in Blender (blender/navi/edifici.py); qui restano scatole d'urto e luci.

const CONC: RGB = [0.6, 0.59, 0.55];
const CONC_D: RGB = [0.46, 0.45, 0.42];
const STONE: RGB = [0.66, 0.63, 0.55];
const WHITE: RGB = [0.88, 0.87, 0.82];
const IRON: RGB = [0.24, 0.25, 0.27];
const RUST: RGB = [0.48, 0.3, 0.2];
const TIN: RGB = [0.42, 0.45, 0.46];
const WOOD: RGB = [0.36, 0.25, 0.16];
const WOOD_L: RGB = [0.55, 0.42, 0.28];
const DOOR: RGB = [0.3, 0.2, 0.13];
const GLASS: RGB = [0.5, 0.6, 0.65];
const LIT: RGB = [0.95, 0.78, 0.42];
const MILITIA_D: RGB = [0.26, 0.33, 0.4];
const RED: RGB = [0.6, 0.12, 0.1];
const YELLOW: RGB = [0.85, 0.68, 0.18];
const BLUE: RGB = [0.14, 0.26, 0.55];
const GOLD: RGB = [0.78, 0.6, 0.22];

/**
 * i numeri a caso che servivano quando il pezzo si faceva qui: chi monta la città (world/navi/citta.ts) li passa in fila
 * a tutti, e se uno ne prende meno si spostano gli alberi e i muretti dopo
 */
function burn(k: Kit, n: number) {
  for (let i = 0; i < n; i++) k.rnd();
}

/** i banchi del mercato, nel suo sistema: centro (lunghi 2,8 lungo z). Manca quello dov'è la baracca */
export const STALLS: [number, number][] = [-5.4, 0, 5.2].flatMap((x) =>
  [-8.6, -2.35, 2.35, 8.6].filter((z) => x > -5 || z < 8).map((z): [number, number] => [x, z]),
);
const TARP: RGB[] = [
  [0.2, 0.32, 0.26],
  [0.24, 0.3, 0.42],
  [0.5, 0.42, 0.3],
  [0.42, 0.2, 0.16],
];

export const CITTA_NAVI = defineAssets([
  {
    // un banco della piazza: di notte il telone a gobbe legato sopra, di giorno la merce. Origine a terra al centro
    id: 'banco-piata',
    name: 'Banco del mercato di Navi: chiuso dal telone, o con la merce',
    cat: 'mercato',
    variants: ['chiuso', 'uva', 'pomodori', 'peperoni', 'angurie', 'formaggi', 'calze'],
    build(k) {
      k.block(-0.7, 0.7, 0, 0.73, -1.32, 1.32, WOOD_L);
      if (k.variant === 'chiuso') {
        const c = k.pick(TARP);
        k.block(-0.78, 0.78, 0.5, 0.88, -1.4, 1.4, c);
        for (let i = 0; i < 3; i++)
          k.blob((k.rnd() - 0.5) * 0.4, 0.86, -0.95 + i * 0.55, 0.5, 0.2 + k.rnd() * 0.25, 0.42, c);
        for (const z of [-0.7, 0.62]) k.block(-0.8, 0.8, 0.6, 0.62, z, z + 0.03, WOOD);
        return;
      }
      k.block(-0.76, 0.76, 0.73, 0.78, -1.38, 1.38, WOOD);
      k.block(0.68, 0.77, 0.35, 0.78, -1.38, 1.38, k.pick(TARP));
      if (k.variant === 'formaggi') {
        // la tovaglia, le forme di brinza, il coltello, i barattoli
        k.block(-0.6, 0.62, 0.78, 0.79, -1.25, 1.25, WHITE);
        for (let i = 0; i < 9; i++)
          k.post(
            -0.3 + (i % 2) * 0.55,
            0.79,
            -1 + i * 0.24,
            0.13,
            0.1 + k.rnd() * 0.08,
            [0.9, 0.86, 0.7],
          );
        for (let i = 0; i < 5; i++) k.post(-0.55, 0.79, -0.9 + i * 0.16, 0.05, 0.16, GLASS);
        return;
      }
      if (k.variant === 'calze') {
        for (let i = 0; i < 24; i++)
          k.box(
            -0.5 + (i % 4) * 0.32,
            0.81 + k.rnd() * 0.04,
            -1.15 + Math.floor(i / 4) * 0.45,
            0.26,
            0.05,
            0.34,
            k.pick([RED, BLUE, WHITE, IRON, YELLOW, [0.5, 0.35, 0.55]]),
            { rot: [0, (k.rnd() - 0.5) * 0.7, 0] },
          );
        return;
      }
      for (const z of [-0.85, 0, 0.85])
        k.include('cassetta-frutta', 0.05, 0.78, z, Math.PI / 2, { variant: k.variant });
    },
  },
  {
    // le ante delle porte vere: dal cardine (z 0) verso +z, la faccia di fuori verso +x. Le muove npc/places.ts
    id: 'anta-navi',
    name: 'Anta delle porte di Navi: municipio, chiesa, baracca del mercato',
    cat: 'palazzo',
    variants: ['municipio', 'chiesa', 'baracca', 'bordo', 'corridoio', 'torre'],
    build(k) {
      const [w, h, c] = (
        {
          municipio: [1.1, 2.7, DOOR],
          chiesa: [0.7, 2.3, WOOD],
          baracca: [0.95, 2, RUST],
          // sulle navi del porto e nella torre del capitano (docs/porto.md)
          bordo: [0.8, 1.84, [0.5, 0.46, 0.38]],
          corridoio: [0.6, 1.84, WOOD],
          torre: [1, 1.84, [0.33, 0.28, 0.23]],
        } as Record<string, [number, number, RGB]>
      )[k.variant]!;
      k.block(-0.06, 0, 0, h, 0.01, w - 0.01, c);
      if (k.variant === 'baracca') {
        for (let z = 0.12; z < w - 0.1; z += 0.2)
          k.block(0, 0.02, 0.03, h - 0.03, z, z + 0.08, TIN);
        k.block(0, 0.07, 0.95, 1.12, w - 0.16, w - 0.06, IRON);
        return;
      }
      const lite: RGB = [c[0] + 0.1, c[1] + 0.07, c[2] + 0.04];
      for (const s of [-0.075, 0])
        for (const [a, b] of [
          [0.2, h * 0.42],
          [h * 0.48, h - 0.2],
        ] as const)
          k.block(s, s + 0.015, a, b, 0.14, w - 0.16, lite);
      for (const x of [-0.12, 0.02]) k.block(x, x + 0.04, 1, 1.14, w - 0.11, w - 0.06, GOLD);
    },
  },
  {
    // 14 × 36, tre piani: corpo giallo con le lesene, l'avancorpo di quattro colonne col timpano e l'orologio, la
    // gradinata, la bandiera sul tetto
    id: 'municipio-navi',
    name: 'Municipio di Navi: tre piani, colonne, gradinata, orologio e bandiera',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py)
    build(k) {
      k.model('municipio-navi');
      burn(k, 102);
      k.collider(-6.85, 2.7, 0, 0.3, 3.6, 36);
      k.collider(0, 0.45, 0, 14, 0.9, 36);
      k.collider(0, 7.95, 0, 14, 6.9, 36);
      k.collider(0.15, 2.7, -17.85, 13.7, 3.6, 0.3);
      k.collider(0.15, 2.7, 17.85, 13.7, 3.6, 0.3);
      k.collider(6.85, 2.7, -9.4, 0.3, 3.6, 16.6);
      k.collider(6.85, 2.7, 9.4, 0.3, 3.6, 16.6);
      k.collider(6.85, 4.05, 0, 0.3, 0.9, 2.2);
      k.collider(7.45, 0.45, 0, 0.9, 0.9, 10.4);
      k.collider(7.55, 3, -1.9, 0.7, 5, 0.7);
      k.collider(7.55, 3, -4.6, 0.7, 5, 0.7);
      k.collider(7.55, 3, 1.9, 0.7, 5, 0.7);
      k.collider(7.55, 3, 4.6, 0.7, 5, 0.7);
      k.collider(7.63, 0.375, 0, 1.26, 0.75, 10.64);
      k.collider(7.81, 0.3, 0, 1.62, 0.6, 10.88);
      k.collider(7.99, 0.225, 0, 1.98, 0.45, 11.12);
      k.collider(8.17, 0.15, 0, 2.34, 0.3, 11.36);
      k.collider(8.35, 0.075, 0, 2.7, 0.15, 11.6);
      k.lights.push({ pos: [9, 3.6, 0], color: [1, 0.8, 0.5], intensity: 6, range: 12 });
    },
  },
  {
    // 12 × 20, due piani, in Blender (blender/banca-navi/banca_navi.py): bugnato, portico a quattro colonne coi leoni,
    // finestre ad arco con le inferriate; dietro la porta di servizio e la serranda del furgone
    id: 'banca-navi',
    name: 'Banca di Navi: portico, leoni, inferriate; dietro la porta di servizio',
    cat: 'strada',
    build(k) {
      k.model('banca-navi');
      k.lights.push({ pos: [7.3, 4.2, 0], color: [1, 0.8, 0.5], intensity: 6, range: 11 });
      k.lights.push({ pos: [-6.8, 3, -5], color: [1, 0.88, 0.62], intensity: 4, range: 8 });
    },
  },
  {
    // la tettoia del mercato, 16 × 24: pilastri di ferro, il tetto di lamiera a tre volte, dietro il muro. Sotto, i
    // banchi chiusi coi teloni, le casse, la bilancia. Aperta davanti e sui fianchi
    id: 'mercato-navi',
    name: 'Mercato coperto di Navi: la tettoia coi banchi chiusi dai teloni',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py); i banchi li mette npc/places.ts (aperti di giorno, coi teloni di
    // notte), qui i loro urti
    build(k) {
      const [hx, hz, H] = [8, 12, 4.4];
      k.model('mercato-navi');
      k.collider(0, 0.06, 0, hx * 2, 0.12, hz * 2);
      k.collider(-hx + 0.12, H / 2, 0, 0.25, H, hz * 2);
      for (const x of [-2.6, 2.6, hx - 0.3])
        for (const z of [-hz + 0.3, -4, 4, hz - 0.3]) k.collider(x, 2, z, 0.3, 4, 0.3);
      k.collider(0, H + 0.8, 0, hx * 2 + 1, 1.4, hz * 2);
      for (const [x, z] of STALLS) k.collider(x, 0.55, z, 1.56, 0.9, 2.8);
      // la baracca con la cassa del mercato, nell'angolo in fondo: la porta guarda −z
      const [bx0, bx1, bz0, bz1, door] = [-7.75, -4.6, 7.2, 10.4, -5.6];
      const wall = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
        k.collider((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
      wall(bx0, door - 0.475, 0.12, 2.6, bz0, bz0 + 0.1);
      wall(door + 0.475, bx1, 0.12, 2.6, bz0, bz0 + 0.1);
      wall(door - 0.475, door + 0.475, 2.12, 2.6, bz0, bz0 + 0.1);
      wall(bx0, bx1, 0.12, 2.6, bz1 - 0.1, bz1);
      wall(bx1 - 0.1, bx1, 0.12, 2.6, bz0 + 0.1, bz1 - 0.1);
      wall(bx0 - 0.1, bx1 + 0.12, 2.6, 2.7, bz0 - 0.15, bz1 + 0.1);
      const crates = [
        [-6.9, -5.6, 'uva'],
        [-7.1, 4.7, 'pomodori'],
        [2.6, -5.4, 'peperoni'],
        [-2.4, 5.5, 'uva'],
      ] as const;
      for (const [x, z, variant] of crates)
        k.include('cassetta-frutta', x, 0.12, z, k.rnd() * 3, { variant });
      // la bilancia a piatti, davanti
      k.collider(7.1, 0.6, 5.55, 0.6, 1.1, 0.7);
    },
  },
  {
    // la stazione, 10 × 20, due piani: grigio-azzurra con la fascia blu, l'insegna accesa, l'antenna, le sbarre al
    // piano terra
    id: 'milizia-navi',
    name: 'Stazione della milizia di Navi, con l’insegna accesa e l’antenna',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py)
    build(k) {
      k.model('milizia-navi');
      burn(k, 32);
      k.collider(0, 3.6, 0, 10, 7.2, 20);
      k.collider(5.45, 0.15, 0, 0.9, 0.3, 3.6);
      k.collider(5.63, 0.075, 0, 1.26, 0.15, 3.84);
      k.lights.push({ pos: [6.6, 3.2, 0], color: [0.75, 0.85, 1], intensity: 6, range: 11 });
    },
  },
  {
    // l'ufficio postale, 10 × 12, un piano: celeste, la tettoia, la buca delle lettere
    id: 'posta-navi',
    name: 'Posta di Navi, un piano, con la buca delle lettere',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py)
    build(k) {
      k.model('posta-navi');
      burn(k, 8);
      k.collider(0, 2.4, 0, 10, 4.8, 12);
      k.collider(5.45, 0.15, 0, 0.9, 0.3, 3);
      k.collider(5.63, 0.075, 0, 1.26, 0.15, 3.24);
    },
  },
  {
    // la mensa della fabbrica, 18 × 36, un piano alto: vetrate, i comignoli della cucina, i bidoni dietro
    id: 'mensa-navi',
    name: 'Mensa della fabbrica: vetrate lunghe e comignoli della cucina',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py)
    build(k) {
      k.model('mensa-navi');
      burn(k, 27);
      k.collider(-8.8, 0.5, -6.35, 0.8, 1, 4.2);
      k.collider(0, 2.8, 0, 16, 5.6, 36);
      k.collider(8.45, 0.15, 0, 0.9, 0.3, 4.4);
      k.collider(8.63, 0.075, 0, 1.26, 0.15, 4.64);
    },
  },
  {
    // il circolo dei lavoratori, 14 × 28, due piani: rosso mattone, il portico, i pannelli col mosaico, la stella
    id: 'circolo-navi',
    name: 'Circolo della fabbrica: portico, mosaico e stella sul tetto',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py)
    build(k) {
      k.model('circolo-navi');
      burn(k, 109);
      k.collider(0, 4.2, 0, 14, 8.4, 28);
      k.collider(7.45, 0.225, 0, 0.9, 0.45, 8.8);
      k.collider(7.63, 0.15, 0, 1.26, 0.3, 9.04);
      k.collider(7.81, 0.075, 0, 1.62, 0.15, 9.28);
      k.collider(8.3, 1.9, -5, 0.4, 3.8, 0.4);
      k.collider(8.3, 1.9, 5, 0.4, 3.8, 0.4);
      k.lights.push({ pos: [9.2, 3.4, 0], color: [1, 0.75, 0.45], intensity: 6, range: 11 });
    },
  },
  {
    // la scuola, 16 × 38, tre piani: file di finestre, le fasce colorate, la pensilina, la campanella
    id: 'scuola-navi',
    name: 'Scuola di Navi: tre piani di finestre e la campanella',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py)
    build(k) {
      k.model('scuola-navi');
      k.include('campana-bronzo', 8.35, 2.4, 2, 0, { scale: 0.5 });
      burn(k, 94);
      k.collider(0, 5.7, 0, 16, 11.4, 38);
      k.collider(8.45, 0.225, 0, 0.9, 0.45, 4.8);
      k.collider(8.63, 0.15, 0, 1.26, 0.3, 5.04);
      k.collider(8.81, 0.075, 0, 1.62, 0.15, 5.28);
      k.collider(9.8, 1.6, -3, 0.2, 3.2, 0.2);
      k.collider(9.8, 1.6, 3, 0.2, 3.2, 0.2);
    },
  },
  {
    // il distributore, 12 × 14: la pensilina su due pali, due pompe, il gabbiotto con la finestra, i bidoni
    id: 'benzina-navi',
    name: 'Distributore di benzina: pensilina, due pompe e gabbiotto',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py)
    build(k) {
      k.model('benzina-navi');
      k.include('tanica', -2, 0.05, -2.6, 0.4);
      burn(k, 2);
      k.collider(-3.9, 1.45, 0, 3, 2.9, 4.4);
      k.collider(-4.2, 0.5, 3.5, 1.5, 1, 1.5);
      k.collider(2.4, 1, 0, 1.4, 2, 4.8);
      k.collider(2.4, 2, -3.6, 0.3, 4, 0.3);
      k.collider(2.4, 2, 3.6, 0.3, 4, 0.3);
      k.collider(2.5, 4.1, 0, 6.1, 0.4, 11);
      k.lights.push({ pos: [2.4, 3.4, 0], color: [1, 0.9, 0.65], intensity: 8, range: 13 });
    },
  },
  {
    // la torre dell'acqua sul dosso, alta 24: il fusto di cemento, il serbatoio a fungo, la scaletta con la gabbia, la
    // luce rossa in cima. Si vede da tutta Navi
    id: 'torre-acqua',
    name: 'Torre dell’acqua di cemento, col serbatoio a fungo e la scaletta',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py)
    build(k) {
      k.model('torre-acqua');
      k.collider(0, -0.25, 0, 5.4, 1.5, 5.4);
      k.collider(0, 8, 0, 4.2, 18, 4.2);
    },
  },
  {
    // la chiesa in cima alla collina, 18 × 9: calce bianca, tetto di lamiera azzurra, il campanile sull'ingresso con la
    // cupola a cipolla e la croce, l'abside dietro
    id: 'chiesa-navi',
    name: 'Chiesa ortodossa di Navi: calce bianca, tetto azzurro, campanile a cipolla',
    cat: 'strada',
    // fatto in Blender (blender/navi/edifici.py)
    build(k) {
      k.model('chiesa-navi');
      k.include('campana-bronzo', 6.7, 9.4, 0, 0, { scale: 1.1 });
      burn(k, 8);
      k.collider(-0.85, 2.65, -4.05, 11.7, 4.7, 0.3);
      k.collider(-0.85, 2.65, 4.05, 11.7, 4.7, 0.3);
      k.collider(-1, -0.05, 0, 12, 0.7, 8.4);
      k.collider(-1, 6, 0, 12, 2, 8.4);
      k.collider(-6.85, 2.65, 0, 0.3, 4.7, 8.4);
      k.collider(-8.2, 2.1, 0, 2.6, 4.2, 4.4);
      k.collider(4.85, 2.65, -2.35, 0.3, 4.7, 3.1);
      k.collider(4.85, 2.65, 2.35, 0.3, 4.7, 3.1);
      k.collider(4.85, 3.9, 0, 0.3, 2.2, 1.6);
      k.collider(6.69, 1.85, -1.75, 3.42, 3.1, 0.3);
      k.collider(6.69, 1.85, 1.75, 3.42, 3.1, 0.3);
      k.collider(6.7, -0.05, 0, 3.4, 0.7, 3.8);
      k.collider(6.7, 6, 0, 3.4, 5.2, 3.8);
      k.collider(8.25, 1.85, -1.15, 0.3, 3.1, 0.9);
      k.collider(8.25, 1.85, 1.15, 0.3, 3.1, 0.9);
      k.collider(8.25, 3, 0, 0.3, 0.8, 1.4);
      k.collider(8.85, 0.15, 0, 0.9, 0.3, 2.8);
      k.collider(9.03, 0.075, 0, 1.26, 0.15, 3.04);
      k.lights.push({ pos: [9.6, 3, 0], color: [1, 0.7, 0.4], intensity: 3, range: 7 });
    },
  },
  {
    // lo scivolo del cantiere: due rotaie su traverse che scendono nell'acqua verso +x, lungo 14; in alto l'argano
    id: 'scivolo-barche',
    name: 'Scivolo del cantiere delle barche, con le rotaie e l’argano',
    cat: 'strada',
    build(k) {
      const a = -0.2;
      const at = (x: number) => 0.12 + Math.tan(a) * x;
      k.box(6, at(6) - 0.12, 0, 14, 0.2, 3.6, CONC_D, { rot: [0, 0, a], solid: true });
      for (const s of [-1, 1])
        k.box(6, at(6) + 0.04, s * 0.9, 14, 0.12, 0.14, RUST, { rot: [0, 0, a] });
      for (let x = 0; x < 12; x += 1.4)
        k.box(x, at(x), 0, 0.25, 0.1, 2.6, WOOD, { rot: [0, 0, a] });
      k.block(-2.6, -1.4, 0, 0.35, -0.9, 0.9, CONC);
      k.cyl(-2, 0.75, 0, 0.3, 1.2, RUST, { rot: [Math.PI / 2, 0, 0] });
      for (const s of [-1, 1]) {
        k.block(-2.3, -1.7, 0.35, 1.1, s * 0.65 - 0.06, s * 0.65 + 0.06, IRON);
        k.torus(-2, 0.75, s * 0.85, 0.4, IRON);
      }
      k.collider(-2, 0.55, 0, 1.2, 1.1, 1.9);
    },
  },
  {
    // la barca a secco sui cavalletti, col barattolo della vernice sotto
    id: 'barca-secco',
    name: 'Barca a secco sui cavalletti, da riverniciare',
    cat: 'strada',
    build(k) {
      for (const x of [-1.1, 1.1]) {
        k.block(x - 0.08, x + 0.08, 0.62, 0.74, -0.8, 0.8, WOOD_L);
        for (const s of [-1, 1])
          k.box(x, 0.34, s * 0.55, 0.08, 0.76, 0.08, WOOD_L, { rot: [-s * 0.25, 0, 0] });
      }
      k.include('barca-remi', 0, 0.95, 0);
      k.post(0.3, 0, 1.1, 0.13, 0.24, TIN);
      k.post(0.3, 0.22, 1.1, 0.11, 0.03, BLUE);
      k.collider(0, 0.75, 0, 3.6, 1.5, 1.5);
    },
  },
  {
    // il capanno degli attrezzi del cantiere, 4 × 6, di assi: il portone, i remi appoggiati, le reti
    id: 'capanno-barche',
    name: 'Capanno degli attrezzi del cantiere delle barche',
    cat: 'strada',
    build(k) {
      for (let i = 0; i < 12; i++) {
        const z = -3 + (i + 0.5) * 0.5;
        k.block(-2, 2, 0, 2.6, z - 0.245, z + 0.245, k.rnd() < 0.4 ? WOOD : WOOD_L);
      }
      k.box(0, 2.85, 0, 4.8, 0.1, 6.6, RUST, { rot: [0, 0, -0.1] });
      k.block(2, 2.06, 0, 2.2, -1.2, 1.2, WOOD);
      for (const s of [-1, 1])
        k.box(2.09, 1.1, s * 0.6, 0.04, 2.3, 0.12, WOOD_L, { rot: [s * 0.45, 0, 0] });
      for (const z of [1.7, 2.1]) {
        k.box(2.25, 1.2, z, 0.05, 2.5, 0.05, WOOD_L, { rot: [0, 0, 0.12] });
        k.box(2.1, 2.3, z, 0.04, 0.6, 0.16, WOOD_L, { rot: [0, 0, 0.12] });
      }
      for (let i = 0; i < 3; i++)
        k.blob(2.5, 0.15, -1.9 - i * 0.35, 0.3, 0.16, 0.3, [0.3, 0.34, 0.26]);
      k.collider(0, 1.45, 0, 4, 2.9, 6);
    },
  },
  {
    // un pezzo di filare lungo 4 (lungo z): il palo, due fili, la vite con le foglie e qualche grappolo
    id: 'filare-vite',
    name: 'Filare di vite, 4 m, coi pali e l’uva',
    cat: 'strada',
    build(k) {
      k.block(-0.05, 0.05, -0.3, 1.75, -2.05, -1.95, WOOD);
      for (const y of [0.9, 1.5]) k.block(-0.012, 0.012, y, y + 0.024, -2, 2, IRON);
      for (let i = 0; i < 4; i++) {
        const z = -1.5 + i + (k.rnd() - 0.5) * 0.3;
        if (i % 2) k.box(0, 0.4, z, 0.07, 0.9, 0.07, WOOD, { rot: [0.12, 0, 0.1] });
        const g = 0.85 + k.rnd() * 0.35;
        // siamo a settembre: qualche vite è già gialla
        const c = (k.rnd() < 0.2 ? [0.5, 0.4, 0.14] : [0.24, 0.4, 0.16]).map((v) => v * g) as RGB;
        k.box(0, 1.2 + k.rnd() * 0.15, z, 0.42 + k.rnd() * 0.2, 0.75, 1.05, c, {
          rot: [k.rnd() * 0.3, k.rnd() * 0.5, k.rnd() * 0.3],
        });
        if (k.rnd() < 0.5) k.box(0.3, 0.85, z, 0.12, 0.24, 0.12, [0.26, 0.12, 0.3]);
      }
      k.collider(0, 0.9, 0, 0.4, 1.8, 4);
    },
  },
  {
    // un pezzo di muretto a secco lungo 3 (lungo z), alto 0.8: pietre una sull'altra
    id: 'muretto-secco',
    name: 'Muretto a secco, 3 m',
    cat: 'strada',
    build(k) {
      for (let r = 0; r < 3; r++)
        for (let z = -1.5; z < 1.45;) {
          const l = Math.min(1.5 - z, 0.45 + k.rnd() * 0.45);
          const g = 0.8 + k.rnd() * 0.35;
          const c = STONE.map((v) => v * g) as RGB;
          k.box(
            (k.rnd() - 0.5) * 0.06,
            r * 0.27,
            z + l / 2,
            0.42 + k.rnd() * 0.1,
            0.27,
            l * 0.98,
            c,
          );
          z += l;
        }
      k.collider(0, 0.2, 0, 0.5, 1, 3);
    },
  },
  {
    // il lampione basso di campagna: palo di legno, il piatto smaltato, la lampadina
    id: 'lampione-campagna',
    name: 'Lampione basso di campagna, su palo di legno',
    cat: 'strada',
    build(k) {
      k.post(0, -0.3, 0, 0.08, 3.6, WOOD);
      k.box(0.35, 3.15, 0, 0.8, 0.05, 0.05, IRON);
      k.cone(0.7, 2.98, 0, 0.28, 0.2, MILITIA_D);
      k.blob(0.7, 2.95, 0, 0.08, 0.1, 0.08, LIT, { layer: 'glow' });
      k.lights.push({ pos: [0.7, 2.7, 0], color: [1, 0.72, 0.38], intensity: 5, range: 10 });
      k.collider(0, 1.6, 0, 0.2, 3.4, 0.2);
    },
  },
  {
    // la tettoia del torchio, 4 × 5: quattro pali, il torchio a vite col tino, le cassette d'uva
    id: 'torchio-tettoia',
    name: 'Tettoia col torchio dell’uva e le cassette',
    cat: 'strada',
    build(k) {
      for (const x of [-1.8, 1.8])
        for (const z of [-2.3, 2.3]) {
          k.block(x - 0.08, x + 0.08, -0.3, x > 0 ? 2.75 : 2.35, z - 0.08, z + 0.08, WOOD);
          k.collider(x, 1.2, z, 0.2, 2.4, 0.2);
        }
      k.box(0, 2.6, 0, 4.6, 0.1, 5.6, RUST, { rot: [0, 0, 0.11] });
      k.block(-0.8, 0.8, 0, 0.2, -0.8, 0.8, WOOD);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        k.box(Math.cos(a) * 0.55, 0.62, Math.sin(a) * 0.55, 0.05, 0.85, 0.2, WOOD_L, {
          rot: [0, -a, 0],
        });
      }
      for (const y of [0.35, 0.9]) k.torus(0, y, 0, 0.55, IRON, { rot: [Math.PI / 2, 0, 0] });
      k.post(0, 0.9, 0, 0.05, 1, IRON);
      k.box(0, 1.65, 0, 0.08, 0.08, 1.5, WOOD);
      k.collider(0, 0.8, 0, 1.4, 1.6, 1.4);
      for (const [x, y, z] of [
        [-1.1, 0, 1.6],
        [-1.1, 0.3, 1.62],
        [-0.4, 0, 1.7],
        [0.9, 0, -1.7],
      ] as const)
        k.include('cassetta-frutta', x, y, z, 0.1, { variant: 'uva' });
    },
  },
]);
