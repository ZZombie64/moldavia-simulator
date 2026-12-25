// Certa roba si vende solo da un certo garage in su (garageLocked in shared/src/garage.ts).
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  CAR_PARTS,
  CLOTHES_CLERK,
  LIFT,
  OUTFIT,
  UPGRADES,
  gearOf,
  ownsCloth,
  type GarageLevel,
  type Outfit,
} from '@game/shared';
import { loadGang } from '../src/gangs.js';
import { band, closeAll, pass, saved } from './banco.js';

afterEach(closeAll);

const LEVELS: GarageLevel[] = [1, 2, 3];

test('vestiti: ogni garage apre i suoi, e quelli già comprati restano', async () => {
  for (const garage of LEVELS) {
    const [a] = await band(`moda${garage}`, ['a'], { garage, money: 1e6 });
    const id = a!.lobby.players[0]!.id;
    (loadGang(`moda${garage}`).gear ??= {})[id] = { ...gearOf({}, id), clothes: ['jacket:12'] };
    a!.go(CLOTHES_CLERK);
    for (const part of Object.keys(OUTFIT) as (keyof Outfit)[])
      OUTFIT[part].forEach((c, i) => {
        a!.say({ t: 'gear', buy: `vest:${part}:${i}` });
        const mine = ownsCloth(gearOf(a!.lobby.gang, id), part, i);
        assert.equal(
          mine,
          c.price === 0 || garage >= (c.garage ?? 1) || `${part}:${i}` === 'jacket:12',
          c.name,
        );
      });
  }
  const all = Object.values(OUTFIT).flat();
  for (const g of LEVELS.slice(1)) assert.ok(all.some((c) => c.garage === g));
});

test('potenziamenti: il terzo livello dall’officina in su', async () => {
  for (const garage of [1, 2] as const) {
    const [a] = await band(`pot${garage}`, ['a'], { garage, money: 1e6 });
    for (let i = 0; i < 4; i++) a!.say({ t: 'buy', upgrade: 'pile' });
    assert.equal(a!.lobby.gang.upgrades.length, garage === 1 ? 2 : UPGRADES.pile.prices.length);
  }
});

test('il server non monta i pezzi del garage dopo', async () => {
  const [a] = await band('pezzi', ['a'], { garage: 1, money: 1e6 });
  a!.go([LIFT.x - 2, 0, LIFT.z]);
  a!.say({ t: 'garage', action: { do: 'lift', up: true } });
  pass(LIFT.seconds + 1);
  const fit = () => {
    for (const id of ['motore-1', 'motore-2', 'motore-3'])
      a!.say({ t: 'garage', action: { do: 'part', id } });
    return saved('pezzi').carParts!.owned.length;
  };
  assert.equal(fit(), 1);
  loadGang('pezzi').garage = 2;
  assert.equal(fit(), 2);
  loadGang('pezzi').garage = 3;
  assert.equal(fit(), 3);
});

test('i pezzi della macchina: di serie e primo livello nel box, gli ultimi nel capannone', () => {
  for (const p of CAR_PARTS)
    if (p.id.includes('-') && p.slot !== 'paraurti-dietro')
      assert.equal(p.garage ?? 1, Math.max(1, p.level), p.id);
});
