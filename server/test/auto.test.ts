// I tre mezzi della banda al banco (auto-banco.ts): la macchina vera, coi suoi modelli e i suoi tasti, su una spianata.
// Berlina e auto della fuga devono andare come prima che diventassero righe di una tabella (client/src/vehicles/car/kinds.ts):
// i numeri qui sotto sono di allora.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type CarParts, NO_PARTS } from '@game/shared';
import { bench } from './auto-banco.js';

const FULL: CarParts['on'] = {
  motore: 'motore-3',
  marmitta: 'marmitta-3',
  ruote: 'ruote-3',
  ammortizzatori: 'ammortizzatori-3',
  spoiler: 'spoiler',
  minigonne: 'minigonne',
  paraurti: 'paraurti',
};
type Row = [x: number, y: number, z: number, speed: number, tilt: number];
/** com'erano (26 dicembre): posizione, velocità e inclinazione alla fine di ogni pezzo del giro */
const BEFORE: [string, CarParts, string, Row[]][] = [
  [
    'berlina di serie',
    NO_PARTS,
    'scassinatore',
    [
      [0, 0.612, 0, 0, 0],
      [115.523, 0.608, 0, 14.046, 0],
      [125.376, 0.649, -19.604, 9.52, -0.1586],
      [113.162, 0.632, -21.537, 7.944, 0.121],
      [111.985, 0.611, -26.82, -0.274, 0.0263],
      [111.932, 0.609, -27.442, 0, 0],
    ],
  ],
  [
    'berlina di serie',
    NO_PARTS,
    'autista',
    [
      [0, 0.612, 0, 0, 0],
      [191.855, 0.607, 0, 25.444, 0],
      [227.855, 0.65, -38.402, 17.106, -0.1607],
      [218.338, 0.65, -58.632, 12.595, 0.1607],
      [222.138, 0.609, -66.971, -5.247, -0.0285],
      [233.271, 0.61, -107.836, -12.138, 0],
    ],
  ],
  [
    'auto della fuga di serie',
    { ...NO_PARTS, car: 'fuga' },
    'scassinatore',
    [
      [0, 0.58, 0, 0, 0],
      [149.159, 0.578, 0, 19.14, 0],
      [161.318, 0.597, -32.129, 14.517, -0.1132],
      [145.09, 0.597, -40.789, 11.278, 0.1135],
      [145.935, 0.572, -48.27, -4.359, -0.0401],
      [146.524, 0.508, -49.692, 0, 0],
    ],
  ],
  [
    'auto della fuga di serie',
    { ...NO_PARTS, car: 'fuga' },
    'autista',
    [
      [0, 0.58, 0, 0, 0],
      [255.743, 0.577, 0, 33.153, 0],
      [308.986, 0.604, -54.93, 26.577, -0.129],
      [300.166, 0.602, -89.546, 18.622, 0.1224],
      [305.117, 0.572, -103.689, -11.152, -0.0326],
      [326.634, 0.508, -153.22, -13.843, 0],
    ],
  ],
  [
    'berlina coi pezzi migliori',
    { owned: [], on: FULL },
    'scassinatore',
    [
      [0, 0.666, 0, 0, 0],
      [169.34, 0.652, 0, 22.281, 0],
      [178.795, 0.652, -35.312, 16.861, -0.1403],
      [158.619, 0.657, -39.528, 13.219, 0.1416],
      [159.417, 0.651, -48.197, -5.187, -0.0402],
      [160.206, 0.665, -49.602, 0, 0],
    ],
  ],
  [
    'berlina coi pezzi migliori',
    { owned: [], on: FULL },
    'autista',
    [
      [0, 0.666, 0, 0, 0],
      [287.608, 0.631, 0, 36.641, 0],
      [338.026, 0.644, -66.818, 31.174, -0.1407],
      [321.735, 0.645, -104.712, 23.427, 0.1418],
      [328.258, 0.646, -121.703, -12.651, -0.0369],
      [368.349, 0.66, -94.677, -14.479, 0],
    ],
  ],
  [
    'auto della fuga coi pezzi migliori',
    { car: 'fuga', owned: [], on: FULL },
    'scassinatore',
    [
      [0, 0.572, 0, 0, 0],
      [186.901, 0.558, 0, 25.382, 0],
      [204.459, 0.583, -45.52, 20.819, -0.1079],
      [182.088, 0.583, -59.857, 15.45, 0.1067],
      [182.827, 0.564, -70.264, -6.943, -0.0383],
      [183.798, 0.502, -72.427, 0, 0],
    ],
  ],
  [
    'auto della fuga coi pezzi migliori',
    { car: 'fuga', owned: [], on: FULL },
    'autista',
    [
      [0, 0.572, 0, 0, 0],
      [313.224, 0.545, 0, 40.525, 0],
      [376.628, 0.58, -73.514, 35.518, -0.1122],
      [364.95, 0.586, -119.809, 26.467, 0.1197],
      [372.972, 0.558, -139.75, -14.833, -0.035],
      [404.726, 0.497, -104.758, -15.562, 0],
    ],
  ],
];
for (const [name, parts, role, rows] of BEFORE)
  test(`${name}, ${role}: va come prima`, async () => {
    const b = await bench(parts, role);
    b.phys.box(120, 0.07, 0, 3, 0.07, 60);
    const at: Row[] = [];
    const lap = (secs: number, ...keys: string[]) => {
      b.hold(...keys);
      b.run(secs, () => role !== 'autista' && at.length === 1 && b.shiftUp(5000));
      const { x, y, z } = b.car.position;
      at.push([x, y, z, b.car.speed, b.tilt()]);
    };
    lap(1);
    lap(12, 'KeyW');
    lap(3, 'KeyW', 'KeyA');
    lap(1.5, 'KeyD');
    lap(1, 'Space', 'KeyD');
    if (parts.car === 'fuga') b.tap('KeyJ');
    lap(4, 'KeyS');
    rows.forEach((row, i) =>
      row.forEach((v, k) =>
        assert.ok(
          Math.abs(at[i]![k]! - v) < 0.02,
          `pezzo ${i}: ${at[i]!.join(' ')} invece di ${row}`,
        ),
      ),
    );
  });
