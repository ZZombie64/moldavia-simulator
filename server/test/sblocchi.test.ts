// Cosa ci vuole per comprare la roba: garage, grado, achievement (shared/src/locks.ts), e gli achievement coi traguardi.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  CAR_PARTS,
  CARTOON,
  CLOTHES_CLERK,
  FRESHENERS,
  FRESHENER_IDS,
  GEAR_LEVELS,
  OUTFIT,
  TROPHIES,
  TROPHY_IDS,
  freshenerOf,
  UPGRADES,
  gearOf,
  lockOf,
  ownsCloth,
  type GarageLevel,
  type Outfit,
} from '@game/shared';
import { band, closeAll, pass, saved, live, toMechanic } from './banco.js';

afterEach(closeAll);

const LEVELS: GarageLevel[] = [1, 2, 3];
const PARTS = Object.keys(OUTFIT) as (keyof Outfit)[];

test('vestiti: si comprano quando si può, e quelli già comprati restano', async () => {
  for (const garage of LEVELS) {
    const [a] = await band(`moda${garage}`, ['a'], { garage, money: 1e6 });
    const id = a!.lobby.players[0]!.id;
    (live(`moda${garage}`).gear ??= {})[id] = { ...gearOf({}, id), clothes: ['jacket:12'] };
    a!.go(CLOTHES_CLERK);
    for (const part of PARTS)
      OUTFIT[part].forEach((c, i) => {
        const open = lockOf(a!.lobby.gang, c) === null;
        a!.say({ t: 'gear', buy: `vest:${part}:${i}` });
        const mine = ownsCloth(gearOf(a!.lobby.gang, id), part, i);
        assert.equal(mine, c.price === 0 || open || `${part}:${i}` === 'jacket:12', c.name);
        // «The shoes» no: il primo paio l'ha appena comprato qui sopra
        if (c.trophy) assert.equal(open, c.trophy === 'shoes', c.name);
      });
  }
  const all = Object.values(OUTFIT).flat();
  for (const g of LEVELS.slice(1)) assert.ok(all.some((c) => c.garage === g));
});

test('la tenuta tattica si vende dopo il primo colpo in banca', async () => {
  const [a] = await band('tattica', ['a'], {
    garage: 1,
    money: 1e6,
    heist: { seed: 1, done: [], photos: [], wins: 1 },
  });
  const id = a!.lobby.players[0]!.id;
  assert.ok(a!.lobby.gang.trophies?.colpo, 'chi l’ha già fatto ha già l’achievement');
  a!.go(CLOTHES_CLERK);
  let n = 0;
  for (const part of PARTS)
    OUTFIT[part].forEach((c, i) => {
      if (c.trophy !== 'colpo') return;
      a!.say({ t: 'gear', buy: `vest:${part}:${i}` });
      assert.ok(ownsCloth(gearOf(a!.lobby.gang, id), part, i), c.name);
      n++;
    });
  assert.equal(n, 8, 'sette pezzi e la giacca di Navi');
});

test('«The shoes» si comprano dopo aver preso il primo paio di scarpe', async () => {
  const [a] = await band('shoes', ['a'], { garage: 1, money: 1000 });
  const id = a!.lobby.players[0]!.id;
  const i = OUTFIT.shoes.findIndex((c) => c.name === 'The shoes');
  const mine = () => ownsCloth(gearOf(a!.lobby.gang, id), 'shoes', i);
  a!.go(CLOTHES_CLERK);
  a!.say({ t: 'gear', buy: `vest:shoes:${i}` });
  assert.ok(!mine(), 'prima serve l’achievement');
  a!.say({ t: 'gear', buy: 'vest:shoes:1' });
  assert.ok(a!.lobby.gang.trophies?.shoes);
  const { money } = a!.lobby.gang;
  a!.say({ t: 'gear', buy: `vest:shoes:${i}` });
  assert.ok(mine());
  assert.equal(a!.lobby.gang.money, money - OUTFIT.shoes[i]!.price, 'non sono un regalo');
});

test('a gradini: potenziamenti, borse, suole e pezzi della macchina', async () => {
  for (const garage of LEVELS) {
    const [a] = await band(`pot${garage}`, ['a'], { garage, money: 1e6 });
    for (let i = 0; i < 4; i++) a!.say({ t: 'buy', upgrade: 'pile' });
    assert.equal(
      a!.lobby.gang.upgrades.length,
      Math.min(garage, UPGRADES.pile.prices.length as number),
    );
  }
  for (const list of Object.values(GEAR_LEVELS)) {
    const steps = list.map((l) => l.garage ?? 1);
    assert.deepEqual(steps, [...steps].sort());
  }
  for (const p of CAR_PARTS)
    if (p.id.includes('-') && p.slot !== 'paraurti-dietro')
      assert.equal(p.garage ?? 1, Math.max(1, p.level), p.id);
});

test('il server non monta i pezzi del garage dopo', async () => {
  const [a] = await band('pezzi', ['a'], { garage: 1, money: 1e6 });
  pass(0.2);
  toMechanic(a!);
  const fit = () => {
    for (const id of ['motore-1', 'motore-2', 'motore-3'])
      a!.say({ t: 'garage', action: { do: 'part', id } });
    return saved('pezzi').carParts!.owned.length;
  };
  assert.equal(fit(), 1);
  live('pezzi').garage = 2;
  assert.equal(fit(), 2);
  assert.ok(!saved('pezzi').trophies?.bolide);
  live('pezzi').garage = 3;
  assert.equal(fit(), 3);
  assert.ok(saved('pezzi').trophies?.bolide);
});

test('achievement: icone intere, e ogni traguardo parte da sotto in una banda nuova', () => {
  const fresh = { money: 0, nights: 0, upgrades: [], garage: 1 as const };
  for (const id of TROPHY_IDS) {
    const { icon, goal } = TROPHIES[id];
    assert.ok(icon.length === 8 && icon.every((r) => r.length === 8), id);
    if (goal) assert.ok(goal.now(fresh) < goal.need, id);
  }
  // un bit per ognuno nel modello della bacheca (trofei.ts)
  assert.ok(TROPHY_IDS.length <= 53);
});

test('i premi degli achievement: chiusi prima, in vendita dopo', async () => {
  const prizes = [
    ['biliardo', 'shirt'],
    ['nonnaVolo', 'hat'],
    ['notti', 'hat'],
    ['samovar', 'hat'],
    ['tvNonna', 'hat'],
    ['homerun', 'shirt'],
    ['pelliccia', 'jacket'],
  ] as const;
  const [a] = await band('premi', ['a'], { garage: 1, money: 1e6 });
  const id = a!.lobby.players[0]!.id;
  a!.go(CLOTHES_CLERK);
  for (const [trophy, part] of prizes) {
    const i = OUTFIT[part].findIndex((c) => c.trophy === trophy);
    assert.ok(i > 0, trophy);
    a!.say({ t: 'gear', buy: `vest:${part}:${i}` });
    assert.ok(!ownsCloth(gearOf(a!.lobby.gang, id), part, i), `${trophy}: ancora chiuso`);
    (live('premi').trophies ??= {})[trophy] = { at: 1, by: 'a' };
    a!.say({ t: 'gear', buy: `vest:${part}:${i}` });
    assert.ok(ownsCloth(gearOf(a!.lobby.gang, id), part, i), trophy);
  }
});

test('i profumini: niente soldi, solo il loro achievement', async () => {
  const [a] = await band('profumi', ['a'], { garage: 1, money: 0 });
  a!.go([-90, 0, 24]);
  const hang = (id: string) => {
    a!.say({ t: 'garage', action: { do: 'freshener', id } });
    return freshenerOf(live('profumi'));
  };
  assert.equal(freshenerOf(a!.lobby.gang), 'alberello');
  assert.equal(hang('toString'), 'alberello');
  for (const id of FRESHENER_IDS) {
    const { trophy } = FRESHENERS[id];
    if (!trophy) continue;
    const before = freshenerOf(live('profumi'));
    assert.equal(hang(id), before, `${id}: ancora chiuso`);
    (live('profumi').trophies ??= {})[trophy] = { at: 1, by: 'a' };
    assert.equal(hang(id), id);
  }
  assert.equal(hang('alberello'), 'alberello');
});

test('il cartone: un minuto di fila, seduti e sul canale giusto', async () => {
  const [a] = await band('cartone', ['a'], { garage: 3, luxury: ['tv'], money: 0 });
  const got = () => !!live('cartone').trophies?.cartone;
  const watch = (sit: number | undefined, s: number) => {
    for (let i = 0; i < s; i++) {
      a!.say({ t: 'move', pos: [-83, 0, 27], yaw: 0, carry: null, sit });
      pass(1);
    }
  };
  watch(0, CARTOON.seconds + 5);
  assert.ok(!got(), 'canale sbagliato');
  for (let i = 0; i < CARTOON.channel; i++)
    a!.say({ t: 'garage', action: { do: 'deco', id: 'tv' } });
  watch(undefined, CARTOON.seconds + 5);
  assert.ok(!got(), 'in piedi');
  watch(0, CARTOON.seconds - 10);
  watch(undefined, 2);
  watch(0, CARTOON.seconds - 10);
  assert.ok(!got(), 'si è alzato a metà');
  watch(0, 15);
  assert.ok(got());
});
