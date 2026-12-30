import { rollApartment, type SecretKind, type ServerMessage, type WorldState } from '@game/shared';

// Il rientro dopo una linea caduta (net.ts): dalle due fotografie del mondo, prima e adesso, si ricavano i messaggi
// persi. Senza pagina né connessione, così le prove lo usano da solo (server/test/rientro.test.ts).

const without = <T>(now: T[] | undefined, before: T[] | undefined) =>
  (now ?? []).filter((x) => !before?.includes(x));
const changed = <T>(now: Record<string, T>, before: Record<string, T>) =>
  [...new Set([...Object.keys(now), ...Object.keys(before)])].filter(
    (k) => JSON.stringify(now[k]) !== JSON.stringify(before[k]),
  );
/** quello che è successo mentre la linea era giù, come se i messaggi arrivassero adesso */
export function* missed(now: WorldState, was: WorldState, me: string): Generator<ServerMessage> {
  const by = '';
  /** la trappola di una chiave (trapKey), col tipo che le dà il seme della notte */
  const trapOf = (key: string) => {
    const cut = key.lastIndexOf(':');
    const [apt, n] = [key.slice(0, cut), Number(key.slice(cut + 1))];
    return { apt, n, trap: rollApartment(now.lootSeed, apt).traps[n]! };
  };
  for (const door of without(now.openDoors, was.openDoors))
    yield { t: 'door', door, by, quiet: now.shut?.includes(door) };
  // la villetta in cui si era entrati dalla finestrella: intanto qualcuno ha aperto la porta da dentro
  for (const door of without(was.shut, now.shut)) yield { t: 'door', door, by };
  for (const door of without(now.shut, was.shut))
    if (was.openDoors.includes(door)) yield { t: 'shut', door, by };
  for (const apt of without(now.gates, was.gates)) yield { t: 'gate', apt, by };
  for (const bi of without(now.barricades, was.barricades)) yield { t: 'barricade', bi, by };
  for (const item of changed(now.items, was.items)) {
    const [a, b] = [now.items[item], was.items[item]];
    const mine = [a, b].some((s) => s?.at === 'held' && s.by === me);
    yield { t: 'item', item, state: a ?? null, by: mine ? me : by };
  }
  for (const apt of changed(now.residents, was.residents))
    yield { t: 'resident', apt, level: now.residents[apt] ?? 0, by };
  for (const apt of changed(now.rmode, was.rmode))
    yield { t: 'rmode', apt, state: now.rmode[apt] ?? null, by };
  for (const body of changed(now.bodies, was.bodies))
    yield { t: 'body', body, state: now.bodies[body] ?? null, by };
  // prima le scattate, poi le disarmate: il cane può essere tutt'e due, e vince il salame
  for (const key of without(now.sprung, was.sprung)) yield { t: 'trap', ...trapOf(key), by };
  for (const key of without(now.disarmed, was.disarmed))
    yield { t: 'disarmed', ...trapOf(key), by };
  for (const apt of without(now.phones, was.phones)) yield { t: 'phone', apt, by };
  for (const apt of without(now.tanks, was.tanks)) yield { t: 'tank', apt, by };
  for (const key of without(now.opened, was.opened)) {
    const cut = key.lastIndexOf(':');
    const [apt, what] = [key.slice(0, cut), key.slice(cut + 1)];
    if (/^m\d+$/.test(what)) yield { t: 'rummaged', apt, n: Number(what.slice(1)), by };
    else yield { t: 'opened', apt, secret: what as SecretKind, by };
  }
  if (now.heist) yield { t: 'heist', heist: now.heist };
}
