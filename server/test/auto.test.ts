// I tre mezzi della banda al banco (auto-banco.ts): la macchina vera, coi suoi modelli e i suoi tasti, su una spianata.
// La berlina deve andare come prima che diventasse una riga di una tabella (client/src/vehicles/car/kinds.ts): i numeri qui
// sotto sono di allora. Quelli dell'auto della fuga sono di quando ha preso la quinta (27 dicembre).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CAR_KINDS,
  CAR_SINK,
  type CarParts,
  GARAGE_DOOR,
  LIFT,
  NO_PARTS,
  seatsIn,
} from '@game/shared';
import { DT, bench, kmh } from './auto-banco.js';

// dopo il banco: vogliono i suoi file finti
const { CARS } = await import('../../client/src/vehicles/car/kinds.js');
const { GARAGES } = await import('../../client/src/world/garage/layout.js');
const { VAN_BODY } = await import('../../client/src/assets/catalog/veicoli/furgone.js');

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
/** com'erano (26 dicembre; l'auto della fuga dal 27, con cinque marce): posizione, velocità e inclinazione alla fine di ogni pezzo del giro */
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
      [223.052, 0.577, 0, 30.598, 0],
      [275.378, 0.598, -51.281, 25.543, -0.1143],
      [269.956, 0.595, -85.518, 18.222, 0.108],
      [275.48, 0.571, -99.102, -10.892, -0.0348],
      [279.579, 0.508, -104.186, 0, 0],
    ],
  ],
  [
    'auto della fuga di serie',
    { ...NO_PARTS, car: 'fuga' },
    'autista',
    [
      [0, 0.58, 0, 0, 0],
      [293.639, 0.577, 0, 37.718, 0],
      [363.019, 0.605, -58.682, 30.479, -0.1299],
      [361.438, 0.602, -100.178, 22.076, 0.1236],
      [369.671, 0.573, -116.818, -14.534, -0.0174],
      [421.783, 0.508, -121.979, -13.834, 0],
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
      [276.603, 0.545, 0, 36.323, 0],
      [332.047, 0.578, -64.982, 30.718, -0.1034],
      [320.893, 0.582, -104.705, 23.95, 0.108],
      [328.401, 0.558, -121.725, -13.238, -0.0354],
      [331.771, 0.502, -125.37, 0, 0],
    ],
  ],
  [
    'auto della fuga coi pezzi migliori',
    { car: 'fuga', owned: [], on: FULL },
    'autista',
    [
      [0, 0.572, 0, 0, 0],
      [354.852, 0.545, 0, 45.928, 0],
      [440.956, 0.574, -80.263, 42.092, -0.1049],
      [440.999, 0.582, -137.797, 32.115, 0.1154],
      [454.53, 0.555, -161.521, -18.776, -0.0319],
      [458.658, 0.497, -137.727, -15.873, 0],
    ],
  ],
];
for (const [name, parts, role, rows] of BEFORE)
  test(`${name}, ${role}: va come prima`, async () => {
    const b = await bench(parts, role);
    b.phys.box(120, 0.07, 0, 3, 0.07, 60);
    const at: Row[] = [];
    // a mano: la berlina subito in quarta, com'era misurata; l'auto della fuga una marcia alla volta
    const hand: [number, number] = parts.car === 'fuga' ? [5900, 0.4] : [5000, 0];
    const lap = (secs: number, ...keys: string[]) => {
      b.hold(...keys);
      b.run(secs, () => role !== 'autista' && at.length === 1 && b.shiftUp(...hand));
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

/** a tavoletta sul dritto per `secs`: la punta (km/h), i secondi per arrivare a 100, la marcia più alta */
async function flatOut(parts: CarParts, role: string, secs: number) {
  const b = await bench(parts, role);
  b.run(1);
  b.hold('KeyW');
  let [top, to100, gear, side] = [0, Infinity, 0, 0];
  b.run(secs, (t) => {
    if (role !== 'autista') b.shiftUp(5900, 0.4);
    const v = kmh(b.car.speed);
    if (v >= 100) to100 = Math.min(to100, t);
    top = Math.max(top, v);
    gear = Math.max(gear, b.car.gear);
    side = Math.max(side, Math.abs(b.car.position.z));
  });
  b.hold();
  return { top, to100, gear, side };
}

// prima (quattro marce) erano 148 e 181 di punta, 13,6 e 5,6 secondi
test('auto della fuga: cinque marce, più scatto e più punta; gli altri si fermano alla quarta', async () => {
  const fuga: CarParts = { ...NO_PARTS, car: 'fuga' };
  const base = await flatOut(fuga, 'scassinatore', 40);
  assert.equal(base.gear, 5);
  assert.ok(base.top > 155 && base.to100 < 11, JSON.stringify(base));
  const best = await flatOut({ ...fuga, on: FULL }, 'autista', 28);
  assert.equal(best.gear, 5);
  assert.ok(best.top > 210 && best.to100 < 5, JSON.stringify(best));
  // alla massima il fondo scala basta, e va dritta
  assert.ok(best.top < CARS.fuga.kmh && best.side < 0.5, JSON.stringify(best));
  for (const car of [undefined, 'furgone'] as const)
    assert.equal((await flatOut({ ...NO_PARTS, car, on: FULL }, 'autista', 25)).gear, 4);
});

const VAN: CarParts = { ...NO_PARTS, car: 'furgone' };
/**
 * Il furgone al banco, già appoggiato sulle ruote (uno alla volta: la tastiera finta è una sola); `cargo`: quanto è pieno (0–1)
 */
async function van(cargo = 0, parts = VAN, role = 'scassinatore') {
  const b = await bench(parts, role);
  b.car.cargo = cargo;
  b.run(1.5);
  return b;
}
type Bench = Awaited<ReturnType<typeof van>>;
const wheels = (b: Bench) => b.car.debug.wheels.list;
/** secondi per arrivare a 50 all'ora, cambiando a mano */
function to50(b: Bench) {
  b.hold('KeyW');
  let t = 0;
  while (b.car.speed < 50 / 3.6 && t < 40) {
    b.shiftUp(3700, 0.6);
    b.step();
    t += DT;
  }
  return t;
}
/** metri per fermarsi */
function stopping(b: Bench) {
  const from = b.car.position.x;
  b.hold('KeyS');
  for (let i = 0; i < 1500 && b.car.speed > 0.3; i++) b.step();
  return b.car.position.x - from;
}

test('furgone: è pesante, e pieno parte e frena peggio', async () => {
  const empty = await van();
  const [a, c] = [to50(empty), stopping(empty)];
  const full = await van(1);
  const [b, d] = [to50(full), stopping(full)];
  assert.ok(a > 6.5 && a < 9, `0–50 in ${a.toFixed(1)} s`);
  assert.ok(b > a + 1 && b < 12, `pieno in ${b.toFixed(1)} s`);
  assert.ok(c > 14 && c < 22, `da 50 si ferma in ${c.toFixed(1)} m`);
  assert.ok(d > c + 2 && d < 28, `pieno in ${d.toFixed(1)} m`);
});

test('furgone: fermo sta all’altezza che dice il server, e pieno si siede dietro', async () => {
  const saloon = await bench();
  saloon.run(1.5);
  const b = await van();
  const sink = saloon.car.position.y - b.car.position.y;
  assert.ok(Math.abs(sink - CAR_SINK.furgone) < 0.01, `sta giù di ${sink.toFixed(3)}`);
  const full = await van(1);
  const [front, , rear] = wheels(full).map((w, i) => wheels(b)[i]!.len - w.len);
  assert.ok(rear! > 0.03 && front! < 0.01, `davanti ${front}, dietro ${rear}`);
});

for (const cargo of [0, 1])
  for (const speed of [40, 60, 80])
    test(`furgone: in curva a ${speed} si piega ma non si ribalta (pieno: ${cargo})`, async () => {
      const b = await van(cargo);
      for (let g = 0; g < 3; g++) b.tap('KeyX');
      assert.equal(b.car.gearName, '3');
      b.car.debug.body.setLinvel({ x: speed / 3.6, y: 0, z: 0 }, true);
      let most = 0;
      const look = () => {
        most = Math.max(most, Math.abs(b.tilt()));
        assert.ok(wheels(b).filter((w) => w.touching).length >= 3, 'due ruote per aria');
      };
      b.hold('KeyW', 'KeyA');
      b.run(4, look);
      // e di colpo dall'altra parte
      b.hold('KeyW', 'KeyD');
      b.run(4, look);
      assert.ok(most > 0.04 && most < 0.16, `piegato di ${most.toFixed(2)}`);
    });

test('furgone: sale sul cordolo piano e di corsa, senza piantarsi né volare', async () => {
  for (const [height, v, cargo] of [
    [0.18, 0, 0],
    [0.18, 0, 1],
    [0.14, 9, 0],
    [0.14, 9, 1],
  ] as const) {
    const b = await van(cargo);
    b.phys.box(16, height / 2, 0, 10, height / 2, 20);
    if (v) b.car.debug.body.setLinvel({ x: v, y: 0, z: 0 }, true);
    b.hold('KeyW');
    let top = 0;
    b.run(7, () => {
      b.shiftUp(3700, 0.6);
      top = Math.max(top, b.car.position.y);
    });
    assert.ok(b.car.position.x > 20, `fermo a ${b.car.position.x.toFixed(1)}`);
    assert.ok(top < 0.95, `in aria a ${top.toFixed(2)}`);
  }
});

test('furgone: striscia lungo un muro e ne esce, anche in retromarcia', async () => {
  const b = await van();
  b.phys.box(30, 1.5, 1.6, 40, 1.5, 0.2);
  b.hold('KeyW', 'KeyD');
  b.run(3, () => b.shiftUp(3700, 0.6));
  b.hold('KeyW', 'KeyA');
  b.run(1);
  b.hold('KeyW');
  b.run(3, () => b.shiftUp(3700, 0.6));
  assert.ok(b.car.position.x > 10, `piantato a ${b.car.position.x.toFixed(1)}`);
  b.hold('KeyS');
  b.run(6);
  for (let g = 0; g < 6; g++) b.tap('KeyZ');
  const from = b.car.position.x;
  b.hold('KeyW');
  b.run(4);
  assert.ok(b.car.position.x < from - 3, 'in retromarcia non si muove');
});

test('furgone: passa dal portone del garage', async () => {
  const b = await van();
  const { half, height } = GARAGE_DOOR;
  for (const s of [-1, 1]) b.phys.box(9, 2, s * (half + 1), 0.2, 2, 1);
  b.phys.box(9, height + 1, 0, 0.2, 1, 3);
  b.hold('KeyW');
  b.run(5, () => b.shiftUp(3700, 0.6));
  assert.ok(b.car.position.x > 14, `fermo a ${b.car.position.x.toFixed(1)}`);
  assert.equal(b.car.crashes, 0);
});

test('furgone: sul ponte del garage le quattro ruote stanno sulla pedana, e il tetto sotto il soffitto', () => {
  const { axle, radius } = CARS.furgone;
  assert.ok(axle.front < LIFT.hz && -axle.rear < LIFT.hz && axle.track + 0.1 < LIFT.hx);
  assert.ok(radius > 0 && LIFT.deck + LIFT.travel + VAN_BODY.roofY < GARAGES[3].room.ceil);
});

test('furgone: quattro marce a mano; una scalata troppo forte gratta; l’Autista non ci pensa', async () => {
  const b = await van();
  b.tap('KeyX');
  assert.equal(b.car.gearName, '1');
  for (let g = 0; g < 5; g++) b.tap('KeyX');
  assert.equal(b.car.gearName, '4');
  b.car.debug.body.setLinvel({ x: 22, y: 0, z: 0 }, true);
  b.run(0.2);
  for (let g = 0; g < 5; g++) b.tap('KeyZ');
  assert.equal(b.car.gearName, '3');
  const ace = await van(0, VAN, 'autista');
  ace.hold('KeyW');
  ace.run(12);
  assert.ok(ace.car.gear >= 3, `in ${ace.car.gearName}`);
});

test('furgone: i pezzi contano', async () => {
  const plain = await van();
  const [slow, long] = [to50(plain), stopping(plain)];
  const best = await van(0, { ...VAN, on: FULL });
  assert.ok(to50(best) < slow - 1.5);
  assert.ok(stopping(best) < long - 2);
});

test('furgone: cinque posti, si scende dalla propria parte e chi sta in mezzo a destra', async () => {
  const b = await van();
  const { car } = b;
  for (const kind of CAR_KINDS) assert.equal(CARS[kind].seats.length, seatsIn(kind));
  const free = () => false;
  const sides = [0, 1, 2, 3, 4].map((i) => Math.sign(car.exitSpot(i, free).z));
  assert.deepEqual(sides, [-1, 1, -1, 1, 1]);
  for (let i = 0; i < 5; i++) {
    const { eye } = car.seatWorld(i);
    assert.ok(eye.y > 1.4 && eye.y < VAN_BODY.skyY, `occhi a ${eye.y.toFixed(2)}`);
    assert.ok(Math.abs(car.exitSpot(i, free).z) > CARS.furgone.half.z + 0.4);
  }
});

test('furgone: i portelloni si aprono in fuori, uno per parte, e si richiudono', async () => {
  const b = await van();
  const { car, me } = b;
  const settle = (trunk: boolean) => {
    car.apply({ ...b.state, trunk, seats: Array(5).fill(null) }, [me]);
    for (let i = 0; i < 90; i++) car.update(DT, 1);
  };
  settle(true);
  assert.ok(Math.abs(car.lidAngle - VAN_BODY.doors.open) < 1e-6);
  settle(false);
  assert.equal(car.lidAngle, 0);
});

test('si cambia mezzo avanti e indietro e ognuno resta il suo', async () => {
  const b = await bench();
  b.car.setParts(VAN);
  b.car.setParts({ ...NO_PARTS, car: 'fuga' });
  b.car.setParts(VAN);
  b.car.setParts(NO_PARTS);
  b.car.apply(b.state, [b.me]);
  b.run(1);
  const [row] = BEFORE[0]![3];
  assert.ok(Math.abs(b.car.position.y - row![1]) < 0.002);
  assert.equal(b.car.debug.body.mass(), 1600);
});
