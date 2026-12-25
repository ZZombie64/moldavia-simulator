// Partite simulate dell'assalto alla banca: una banda finta, di bravura media, trapana le due porte e prende l'oro con
// l'allarme che suona dal primo secondo. Serve a tarare quanto è dura (`npx tsx scripts/partite.ts`), non a giocare bene.
import { mock } from 'node:test';
import {
  HEIST_NEEDS,
  HEIST_ROLES,
  LOUD_DOORS,
  WEAPONS,
  bankClear,
  bankPlan,
  bankRoute,
  bankSees,
  bankWorld,
  freshPrep,
  loadsOf,
  roomAt,
  type HeistRole,
  type ServerMessage,
  type Vec3,
} from '@game/shared';
import { HeistRun } from '../src/heist.js';
import type { Guard } from '../src/assalto.js';

interface XZ {
  x: number;
  z: number;
}
const gap = (a: XZ, b: XZ) => Math.hypot(a.x - b.x, a.z - b.z);

interface Bot {
  id: string;
  role: HeistRole;
  at: XZ;
  way: XZ[];
  crouch: boolean;
  out: boolean;
  target: string;
  /** quando può sparare di nuovo, quando ripensa a dove stare, quando finisce quello che tiene premuto */
  shootAt: number;
  thinkAt: number;
  busy: { until: number; done(): void; key: string } | null;
  clip: number;
  shots: number;
  spot: XZ | null;
  hide: number;
  downAt: number;
}
export interface Match {
  /** hanno aperto il caveau e preso il primo oro; qualcuno è uscito con l'oro addosso */
  gold: boolean;
  out: boolean;
  /** quanto è durata (s), a che ondata si è arrivati, quanti insieme al massimo, quanti stesi */
  secs: number;
  wave: number;
  most: number;
  felled: number;
  /** colpi sparati a testa (il più sprecone), e chi li ha finiti */
  shots: number;
  /** ms di calcolo del server per giro, in media e nel peggiore */
  cost: number;
}

/** 1 è il gruppo medio: con questo valore i numeri del 24 dicembre danno in media 76% da uno a cinque, come allora */
const MEDIO = 1.15;
/** gioca una partita; skill: quanto sono più bravi (o meno) del gruppo medio */
export function play(crew: number, seed: number, skill = 1): Match {
  mock.timers.enable({ apis: ['Date'], now: 1e9 });
  try {
    return match(crew, seed, skill * MEDIO);
  } finally {
    mock.timers.reset();
  }
}

function match(crew: number, seed: number, skill: number): Match {
  const plan = bankPlan(seed);
  const start = bankClear(plan, plan.trapani.blindata);
  const bots = Array.from({ length: crew }, (_, i): Bot => ({
    id: `p${i}`,
    role: HEIST_ROLES[i]!,
    at: bankClear(plan, { x: start.x + (i - crew / 2) * 0.8, z: start.z }),
    way: [],
    crouch: false,
    out: false,
    target: '',
    shootAt: 0,
    thinkAt: 0,
    busy: null,
    clip: 15,
    shots: 0,
    spot: null,
    hide: 0,
    downAt: 0,
  }));
  const pos = (b: Bot) => bankWorld(b.at) as Vec3;
  const msgs: ServerMessage[] = [];
  const run = new HeistRun(
    {
      people: () =>
        bots.map((b) => ({ id: b.id, pos: pos(b), crouch: b.crouch, out: b.out || false })),
      broadcast: (m) => void (m.t === 'heistGas' && msgs.push(m)),
      dead: (id) => void (bots.find((b) => b.id === id)!.out = true),
      police: () => {},
      car: () => [0, 0, 0],
      escort: () => {},
      trunk: () => false,
      sunk: () => {},
    },
    { ...freshPrep(seed), done: [...HEIST_NEEDS] },
    Object.fromEntries(bots.map((b) => [b.id, b.role])),
    false,
  );
  const s = run.state;
  const men = () => (run as unknown as { guards: Guard[] }).guards;
  s.men.p0!.tool = true;
  s.tool = 'preso';
  s.inside = true;
  run.alarm('guardia');
  const t0 = Date.now();
  const res = { most: 0, cost: 0, ticks: 0 };
  let felled = 0,
    fallen = new Set<string>();
  const gases: { x: number; z: number; until: number }[] = [];
  const ways = () => [...LOUD_DOORS, ...s.open];
  const walk = (b: Bot, goal: XZ) => {
    const to = bankClear(plan, goal);
    const end = b.way.at(-1);
    if (gap(b.at, to) < 0.25) return void (b.way = []);
    if (!end || gap(end, to) > 0.3) b.way = bankRoute(plan, ways(), b.at, to) ?? [];
  };
  const step = (b: Bot, dt: number, speed: number) => {
    let left = speed * dt;
    while (left > 0 && b.way.length) {
      const p = b.way[0]!;
      const d = gap(b.at, p);
      if (d <= left) {
        b.at = { ...p };
        b.way.shift();
        left -= d;
        continue;
      }
      b.at = { x: b.at.x + ((p.x - b.at.x) / d) * left, z: b.at.z + ((p.z - b.at.z) / d) * left };
      left = 0;
    }
  };
  /** tenere premuto E per tot secondi, restando lì */
  const hold = (b: Bot, key: string, secs: number, done: () => void) => {
    if (b.busy?.key !== key) b.busy = { key, until: Date.now() + secs * 1000, done };
  };
  const end = (gold: boolean, out: boolean): Match => ({
    gold,
    out,
    secs: (Date.now() - t0) / 1000,
    wave: s.wave.n,
    most: res.most,
    felled,
    shots: Math.max(...bots.map((b) => b.shots)),
    cost: res.cost / res.ticks,
  });
  let gold = false;
  for (let t = 0; t < 9000; t++) {
    mock.timers.tick(100);
    const now = Date.now();
    const c0 = performance.now();
    run.tick(now);
    res.cost += performance.now() - c0;
    res.ticks++;
    for (const k of Object.keys(s.fallen)) if (!fallen.has(k)) (fallen.add(k), felled++);
    for (const m of msgs.splice(0))
      if (m.t === 'heistGas') gases.push({ x: m.x, z: m.z, until: now + 9000 });
    const foes = men();
    res.most = Math.max(res.most, foes.length);
    const alive = bots.filter((b) => !b.out && s.men[b.id]!.hp > 0 && !s.men[b.id]!.down);
    if (!alive.length && bots.every((b) => b.out || s.men[b.id]!.self || s.men[b.id]!.hp <= 0))
      if (!bots.some((b) => !b.out && s.men[b.id]!.down && !s.men[b.id]!.self))
        return end(gold, false);
    const door = !s.open.includes('blindata')
      ? ('blindata' as const)
      : !s.open.includes('caveau')
        ? ('caveau' as const)
        : null;
    const post = door ? plan.trapani[door] : plan.piles[0]!;
    // chi pensa al trapano: il primo in piedi
    const driller = alive.find((b) => s.men[b.id]!.tool) ?? alive[0];
    for (const b of bots) {
      const m = s.men[b.id]!;
      if (b.out) continue;
      if (m.down) {
        b.busy = null;
        b.way = [];
        b.downAt ||= now;
        // ci si rialza da soli una volta: subito se non c'è nessuno, se no si aspetta un po'
        if (!m.self && now - b.downAt > (alive.length ? 9000 : 2500))
          run.act(b.id, pos(b), { a: 'self' });
        continue;
      }
      b.downAt = 0;
      if (m.hp <= 0) continue;
      const seen = foes
        .filter((g) => gap(g, b.at) < 22 && bankSees(plan, s.open, b.at, g, 1.5))
        .sort((x, y) => gap(x, b.at) - gap(y, b.at));
      // ---- cosa fare
      const mate = bots.find((o) => o !== b && !o.out && s.men[o.id]!.down);
      const helper =
        mate && alive.slice().sort((x, y) => gap(x.at, mate.at) - gap(y.at, mate.at))[0] === b;
      const full = m.role === 'armato' ? 150 : 100;
      const gas = gases.find((g) => now < g.until && gap(g, b.at) < 2.8);
      if (m.hp < 38 && seen.length && !b.hide && !b.busy) b.hide = now + 9000;
      if (b.hide && (now > b.hide || m.hp >= 50)) b.hide = 0;
      if (b.busy) {
        if (now >= b.busy.until) {
          const { done } = b.busy;
          b.busy = null;
          done();
        }
      } else if (helper && gap(b.at, mate!.at) < 2.4) {
        const o = mate!;
        hold(b, 'rialza', 3, () => run.act(b.id, pos(b), { a: 'revive', id: o.id }));
      } else if (helper && m.hp > 30) walk(b, mate!.at);
      else if (gas && now > b.thinkAt) {
        // via dal fumo
        b.thinkAt = now + 1200;
        const a = Math.atan2(b.at.z - gas.z, b.at.x - gas.x) + (Math.random() - 0.5);
        b.spot = bankClear(plan, { x: gas.x + Math.cos(a) * 4, z: gas.z + Math.sin(a) * 4 });
        walk(b, b.spot);
      } else if (b.hide) {
        if (now > b.thinkAt) {
          b.thinkAt = now + 1500;
          b.spot = cover(b, seen, b.at, 9) ?? b.spot;
          if (b.spot) walk(b, b.spot);
        }
      } else if (b === driller && door) {
        if (m.tool || (s.drill && s.drill.jam)) {
          if (gap(b.at, post) > 1.6) walk(b, post);
          else
            hold(b, 'trapano', b.role === 'scassinatore' ? 2 : 4, () =>
              run.act(b.id, pos(b), { a: 'drill' }),
            );
        } else if (!s.drill) {
          const lying = s.drops.findIndex((q) => q.tool);
          if ((s.tool as string) === 'blindata') {
            const was = plan.trapani.blindata;
            if (gap(b.at, was) > 1.6) walk(b, was);
            else hold(b, 'smonta', 2, () => run.act(b.id, pos(b), { a: 'tool' }));
          } else if (lying >= 0) {
            const q = s.drops[lying]!.pos;
            const p = {
              x: q[0] - bankWorld({ x: 0, z: 0 })[0],
              z: q[2] - bankWorld({ x: 0, z: 0 })[2],
            };
            if (gap(b.at, p) > 1.6) walk(b, p);
            else run.act(b.id, pos(b), { a: 'drop', i: lying });
          }
        } else guardPost(b, post, 3, seen, now);
      } else if (!door) {
        // il caveau è aperto: si riempie il borsone e si esce dalla porta più vicina
        const pile = s.piles.findIndex((n) => n > 0);
        if (pile >= 0 && m.bag < loadsOf(m.role)) {
          const p = plan.piles[pile]!;
          if (gap(b.at, p) > 1.7) walk(b, p);
          else
            hold(b, 'oro', 2, () => {
              run.act(b.id, pos(b), { a: 'gold', i: pile });
              gold ||= m.bag > 0;
            });
        } else {
          const gates = plan.doors.filter((d) => d.id === 'strada' || d.id === 'retro');
          const best = gates
            .map((d) => ({ d, way: bankRoute(plan, ways(), b.at, bankClear(plan, d)) ?? [] }))
            .sort((x, y) => far(b.at, x.way) - far(b.at, y.way))[0]!;
          if (gap(b.at, best.d) < 1.6) return end(gold, true);
          walk(b, best.d);
        }
      } else guardPost(b, post, 6.5, seen, now);
      const moving = b.way.length > 0 && !b.busy;
      const shy = m.hp < full * 0.6;
      b.crouch = !moving && !b.busy && (shy || now < b.shootAt - 700);
      if (!b.busy) step(b, 0.1, (b.crouch ? 2 : 4.1) * (m.tool ? 0.76 : 1 - m.bag * 0.06));
      // ---- sparare
      const g =
        seen.find((q) => q.k === b.target) && gap(seen[0]!, b.at) > 3
          ? seen.find((q) => q.k === b.target)!
          : seen[0];
      if (!g || b.busy?.key === 'rialza' || b.busy?.key === 'trapano') continue;
      if (g.k !== b.target) {
        b.target = g.k;
        b.shootAt = Math.max(b.shootAt, now + 450 / skill);
      }
      if (now < b.shootAt) continue;
      const auto = b.role === 'armato';
      const arm = auto ? WEAPONS.mitra9 : WEAPONS.pistola9;
      if (--b.clip < 0) {
        b.clip = arm.clip;
        b.shootAt = now + arm.reload * 1000 + 300;
        continue;
      }
      b.shots++;
      b.shootAt = now + (auto ? 140 : 360);
      const low = g.mode === 'coperto' || g.mode === 'ricarica';
      const p =
        skill *
        (auto ? 0.42 : 0.62) *
        (1 - gap(g, b.at) * 0.026) *
        (moving ? 0.6 : 1) *
        (low ? 0.55 : 1);
      const head = Math.random() < (g.kind === 'tank' ? 0.55 : 0.18);
      const hits =
        Math.random() < p ? [{ who: 'banca' as const, k: g.k, ...(head ? { head } : {}) }] : [];
      const from = bankWorld({ ...b.at, y: 1.5 }) as Vec3;
      run.shot(b.id, from, bankWorld({ x: g.x, z: g.z, y: 1.2 }) as Vec3, hits, auto, false);
    }
  }
  return end(gold, false);

  function far(a: XZ, way: XZ[]) {
    return way.reduce((n, p, i) => n + gap(p, way[i - 1] ?? a), 0);
  }
  /** un posto accanto a un mobile da cui chi si vede adesso non vede me accovacciato */
  function cover(b: Bot, seen: Guard[], near: XZ, reach: number): XZ | null {
    const list = plan.covers.flatMap((c) =>
      [
        { x: c.x + c.hx + 0.5, z: c.z },
        { x: c.x - c.hx - 0.5, z: c.z },
        { x: c.x, z: c.z + c.hz + 0.5 },
        { x: c.x, z: c.z - c.hz - 0.5 },
      ].filter((p) => gap(p, near) < reach && roomAt(plan, p.x, p.z)),
    );
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2,
        d = Math.random() * reach;
      const p = { x: near.x + Math.cos(a) * d, z: near.z + Math.sin(a) * d };
      if (roomAt(plan, p.x, p.z)) list.push(p);
    }
    let best: XZ | null = null,
      score = Infinity;
    for (const q of list) {
      const p = bankClear(plan, q);
      if (bots.some((o) => o !== b && gap(o.spot ?? o.at, p) < 0.9)) continue;
      const open = seen.filter((g) => bankSees(plan, s.open, g, p, 0.95)).length;
      const v = open * 6 + gap(p, b.at) + Math.random() * 2;
      if (v >= score || !bankRoute(plan, ways(), b.at, p)) continue;
      score = v;
      best = p;
    }
    return best;
  }
  /** resta attorno al trapano, a un riparo se c'è */
  function guardPost(b: Bot, post: XZ, reach: number, seen: Guard[], now: number) {
    const kit = plan.medicazioni.findIndex((_, i) => s.medkits.includes(i));
    const m = s.men[b.id]!;
    const at = kit >= 0 ? plan.medicazioni[kit]! : null;
    // nella calma, chi sta male va a medicarsi
    if (at && m.hp < 45 && !seen.length && s.wave.phase !== 'assalto') {
      if (gap(b.at, at) < 1.9)
        hold(b, 'cura', 3, () => run.act(b.id, pos(b), { a: 'medkit', i: kit }));
      else walk(b, at);
      return;
    }
    if (now < b.thinkAt) return;
    b.thinkAt = now + 3500 + Math.random() * 3000;
    b.spot = cover(b, seen, bankClear(plan, post), reach);
    if (b.spot) walk(b, b.spot);
  }
}

/** tante partite per ogni numero di giocatori, su banche diverse */
export function table(games: number, skill = 1, crews = [1, 2, 3, 4, 5], from = 1) {
  return crews.map((crew) => {
    const all = Array.from({ length: games }, (_, i) => play(crew, from + i, skill));
    const mean = (f: (m: Match) => number) => all.reduce((n, m) => n + f(m), 0) / games;
    return {
      crew,
      oro: Math.round(100 * mean((m) => +m.gold)),
      fuori: Math.round(100 * mean((m) => +m.out)),
      secondi: Math.round(mean((m) => m.secs)),
      ondata: +mean((m) => m.wave).toFixed(1),
      insieme: Math.max(...all.map((m) => m.most)),
      stesi: Math.round(mean((m) => m.felled)),
      colpi: Math.round(mean((m) => m.shots)),
      ms: +mean((m) => m.cost).toFixed(3),
    };
  });
}
