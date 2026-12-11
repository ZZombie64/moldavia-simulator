import RAPIER from '@dimforge/rapier3d-compat';
import {
  ITEMS,
  shapeCells,
  type ItemKind,
  type Role,
  upgradeLevel,
  type GangState,
} from '@game/shared';

// Inventario con la fisica: tasche e borse sono contenitori aperti in alto, visti di lato.
// L'oggetto appena preso compare sopra, attaccato al mouse: lo trascini dentro una borsa e lo molli.
// Gli oggetti hanno peso e attrito, si appoggiano, scivolano, si incastrano male; R li gira.
// Quello che resta fuori da ogni borsa rimbalza fuori: torna a terra, davanti a te.
// Un mondo di Rapier a parte, bloccato sul piano (x, y): 1 unità = 1 casella della forma dell'oggetto.

export interface Container {
  id: string;
  name: string;
  mask: string[];
}

export function containersFor(role: Role | null, gang: GangState): Container[] {
  const bag = upgradeLevel(gang, 'borsone');
  const list: Container[] = [
    { id: 'tasca-sx', name: 'Tasca sinistra', mask: ['XX', 'XX'] },
    { id: 'tasca-dx', name: 'Tasca destra', mask: ['XX', 'XX'] },
    { id: 'giubbotto', name: 'Tasca interna', mask: ['X', 'X', 'X'] },
    bag >= 1
      ? { id: 'sacco', name: 'Borsone a quadri', mask: ['XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX'] }
      : { id: 'sacco', name: 'Sacco di plastica', mask: ['XXXX', 'XXXX', '.XX.'] },
  ];
  if (bag >= 2) list.push({ id: 'sacco2', name: 'Secondo sacchetto', mask: ['XXX', 'XXX'] });
  if (bag >= 3)
    list.push({ id: 'carrello', name: 'Carrello della spesa', mask: ['XXXXX', 'XXXXX', 'XXXXX'] });
  if (role === 'forte')
    list.push({ id: 'zaino', name: 'Zaino militare', mask: ['.XX.', 'XXXX', 'XXXX'] });
  if (role === 'scassinatore')
    list.push({ id: 'astuccio', name: 'Astuccio degli attrezzi', mask: ['XXX'] });
  return list;
}

const CELL = 40; // pixel per unità
const WALL = 0.18;
const TRAY = 3.2; // altezza della zona sopra le borse
const GAP = 0.9;
/** secondi che un oggetto può restare fuori dalle borse prima di rimbalzare via */
const OUT_TIME = 1.6;

interface Slot {
  c: Container;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface Item {
  id: string;
  kind: ItemKind;
  body: RAPIER.RigidBody;
  /** celle della forma, relative al centro del corpo */
  cells: [number, number][];
  out: number;
  color: string;
}

export function createInventory(
  containers: Container[],
  onDrop: (id: string) => void,
  signal?: AbortSignal,
) {
  const opts = { signal };
  const canvas = document.getElementById('inv-canvas') as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  const valueEl = document.getElementById('inv-value')!;

  // ---- disposizione: borse in fila sul pavimento, il vassoio sopra ----
  const slots: Slot[] = [];
  let x = 0.6;
  for (const c of containers) {
    const w = Math.max(...c.mask.map((r) => r.length));
    slots.push({ c, x0: x, x1: x + w, y0: 0, y1: c.mask.length });
    x += w + GAP;
  }
  const W = x - GAP + 0.6;
  const H = Math.max(...slots.map((s) => s.y1)) + TRAY;

  const world = new RAPIER.World({ x: 0, y: -14, z: 0 });
  const wall = (cx: number, cy: number, hx: number, hy: number) =>
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, 1).setTranslation(cx, cy, 0).setFriction(0.7),
    );
  // pavimento, pareti e soffitto del pannello
  wall(W / 2, -0.5, W, 0.5);
  wall(-0.5, H / 2, 0.5, H);
  wall(W + 0.5, H / 2, 0.5, H);
  wall(W / 2, H + 0.5, W, 0.5);
  for (const s of slots) {
    // borse: fondo e lati, aperte in alto; le caselle "." sono pieghe della stoffa
    wall((s.x0 + s.x1) / 2, -WALL / 2 + 0.001, (s.x1 - s.x0) / 2 + WALL, WALL / 2);
    wall(s.x0 - WALL / 2, s.y1 / 2, WALL / 2, s.y1 / 2);
    wall(s.x1 + WALL / 2, s.y1 / 2, WALL / 2, s.y1 / 2);
    s.c.mask.forEach((row, r) =>
      [...row].forEach((m, k) => {
        if (m !== 'X') wall(s.x0 + k + 0.5, s.y1 - r - 0.5, 0.5, 0.5);
      }),
    );
  }

  const items = new Map<string, Item>();
  let open = false;
  let drag: { item: Item; dx: number; dy: number } | null = null;
  const mouse = { x: W / 2, y: H - 1.2 };

  const slotOf = (it: Item) => {
    const p = it.body.translation();
    return slots.find((s) => p.x > s.x0 && p.x < s.x1 && p.y > s.y0 && p.y < s.y1 + 0.05) ?? null;
  };
  const inside = () => [...items.values()].filter((it) => slotOf(it) && drag?.item !== it);

  const spawn = (id: string, kind: ItemKind, px: number, py: number) => {
    const raw = shapeCells(ITEMS[kind].shape, false);
    const cx = raw.reduce((a, [c]) => a + c, 0) / raw.length + 0.5;
    const cy = raw.reduce((a, [, r]) => a + r, 0) / raw.length + 0.5;
    // le righe della forma scendono verso il basso: qui y va in su
    const cells = raw.map(([c, r]) => [c + 0.5 - cx, -(r + 0.5 - cy)] as [number, number]);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(px, py, 0)
        .enabledTranslations(true, true, false)
        .enabledRotations(false, false, true)
        .setLinearDamping(0.4)
        .setAngularDamping(1.2)
        .setCcdEnabled(true),
    );
    for (const [ox, oy] of cells)
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(0.47, 0.47, 0.4)
          .setTranslation(ox, oy, 0)
          .setFriction(0.55)
          .setRestitution(0.12)
          .setDensity(1),
        body,
      );
    const [r, gg, b] = ITEMS[kind].color.map((v) => Math.round(Math.min(1, v * 1.2 + 0.08) * 255));
    const it: Item = { id, kind, body, cells, out: 0, color: `rgb(${r},${gg},${b})` };
    items.set(id, it);
    return it;
  };

  const drop = (it: Item) => {
    world.removeRigidBody(it.body);
    items.delete(it.id);
    if (drag?.item === it) drag = null;
  };

  // ---- mouse ----
  const toWorld = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: H - ((e.clientY - r.top) / r.height) * H,
    };
  };
  const hit = (p: { x: number; y: number }) => {
    for (const it of items.values()) {
      const t = it.body.translation();
      const a = it.body.rotation();
      const ang = 2 * Math.atan2(a.z, a.w);
      const c = Math.cos(-ang),
        s = Math.sin(-ang);
      const lx = (p.x - t.x) * c - (p.y - t.y) * s,
        ly = (p.x - t.x) * s + (p.y - t.y) * c;
      if (it.cells.some(([ox, oy]) => Math.abs(lx - ox) < 0.5 && Math.abs(ly - oy) < 0.5))
        return { it, lx, ly };
    }
    return null;
  };
  canvas.addEventListener(
    'mousedown',
    (e) => {
      e.preventDefault();
      const p = toWorld(e);
      Object.assign(mouse, p);
      const h = hit(p);
      if (h) drag = { item: h.it, dx: h.lx, dy: h.ly };
    },
    opts,
  );
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opts);
  addEventListener(
    'mousemove',
    (e) => {
      if (open) Object.assign(mouse, toWorld(e));
    },
    opts,
  );
  addEventListener('mouseup', () => (drag = null), opts);
  const turn = () => {
    if (!drag) return;
    const b = drag.item.body;
    const a = b.rotation();
    const ang = 2 * Math.atan2(a.z, a.w) + Math.PI / 2;
    b.setRotation({ x: 0, y: 0, z: Math.sin(ang / 2), w: Math.cos(ang / 2) }, true);
    [drag.dx, drag.dy] = [-drag.dy, drag.dx];
  };
  addEventListener('keydown', (e) => e.code === 'KeyR' && open && turn(), opts);
  canvas.addEventListener('mousedown', (e) => e.button === 2 && turn(), opts);

  // ---- simulazione e disegno ----
  const step = (dt: number) => {
    if (drag) {
      const b = drag.item.body;
      const t = b.translation();
      const a = b.rotation();
      const ang = 2 * Math.atan2(a.z, a.w);
      // il punto afferrato va verso il mouse
      const gx = t.x + drag.dx * Math.cos(ang) - drag.dy * Math.sin(ang);
      const gy = t.y + drag.dx * Math.sin(ang) + drag.dy * Math.cos(ang);
      let vx = (mouse.x - gx) * 16,
        vy = (mouse.y - gy) * 16;
      const l = Math.hypot(vx, vy);
      if (l > 30) ((vx *= 30 / l), (vy *= 30 / l));
      b.setLinvel({ x: vx, y: vy, z: 0 }, true);
      const w = b.angvel();
      b.setAngvel({ x: 0, y: 0, z: w.z * 0.8 }, true);
    }
    world.timestep = Math.min(dt, 1 / 30);
    world.step();
    for (const it of [...items.values()]) {
      if (drag?.item === it || slotOf(it)) it.out = 0;
      else if ((it.out += dt) > OUT_TIME) {
        drop(it);
        onDrop(it.id);
      }
    }
  };

  const draw = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * CELL * dpr);
    canvas.height = Math.round(H * CELL * dpr);
    canvas.style.width = `${W * CELL}px`;
    canvas.style.height = `${H * CELL}px`;
    g.setTransform(dpr * CELL, 0, 0, -dpr * CELL, 0, H * CELL * dpr);
    g.clearRect(0, 0, W, H);
    // vassoio
    g.fillStyle = 'rgba(255,240,200,0.05)';
    g.fillRect(0, slots.length ? Math.max(...slots.map((s) => s.y1)) + 0.2 : 0, W, H);
    for (const s of slots) {
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
      g.fillStyle = '#6b4a2e';
      g.fillRect(s.x0 - WALL, -WALL, s.x1 - s.x0 + WALL * 2, WALL);
      g.fillRect(s.x0 - WALL, 0, WALL, s.y1);
      g.fillRect(s.x1, 0, WALL, s.y1);
      s.c.mask.forEach((row, r) =>
        [...row].forEach((m, k) => {
          if (m !== 'X') g.fillRect(s.x0 + k, s.y1 - r - 1, 1, 1);
        }),
      );
    }
    for (const it of items.values()) {
      const t = it.body.translation();
      const a = it.body.rotation();
      g.save();
      g.translate(t.x, t.y);
      g.rotate(2 * Math.atan2(a.z, a.w));
      g.fillStyle = it.color;
      g.strokeStyle = drag?.item === it ? '#fff6d0' : 'rgba(0,0,0,0.6)';
      g.lineWidth = 0.06;
      for (const [ox, oy] of it.cells) {
        g.beginPath();
        g.roundRect(ox - 0.46, oy - 0.46, 0.92, 0.92, 0.18);
        g.fill();
        g.stroke();
      }
      g.restore();
    }
    // scritte (in pixel, non capovolte)
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.font = '12px monospace';
    g.textAlign = 'center';
    for (const s of slots) {
      g.fillStyle = '#d8c9a8';
      g.fillText(
        s.c.name.toUpperCase(),
        ((s.x0 + s.x1) / 2) * CELL,
        (H - s.y1) * CELL - 6,
      );
    }
    for (const it of items.values()) {
      const t = it.body.translation();
      const outside = !slotOf(it) && drag?.item !== it;
      g.fillStyle = outside ? '#ffb070' : '#fff';
      g.fillText(ITEMS[it.kind].name, t.x * CELL, (H - t.y) * CELL + 4);
    }
    valueEl.textContent = `${inv.value()} lei addosso`;
  };

  let last = 0;
  let raf = 0;
  const loop = (now: number) => {
    if (!open) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  };
  signal?.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    world.free();
  });

  const inv = {
    containers,
    /** Un oggetto appena preso: compare sopra le borse, attaccato al mouse. */
    offer(id: string, kind: ItemKind) {
      if (items.has(id)) return;
      const it = spawn(id, kind, Math.min(W - 1, Math.max(1, mouse.x)), H - 1.2);
      drag = { item: it, dx: 0, dy: 0 };
    },
    remove(id: string) {
      const it = items.get(id);
      if (it) drop(it);
    },
    /** gli id di ciò che sta davvero dentro una borsa */
    all: () => inside().map((it) => it.id),
    clear() {
      for (const it of [...items.values()]) drop(it);
    },
    count: () => inside().length,
    value: () => inside().reduce((s, it) => s + ITEMS[it.kind].value, 0),
    get isOpen() {
      return open;
    },
    setOpen(on: boolean) {
      if (on === open) return;
      open = on;
      if (on) {
        last = 0;
        draw();
        raf = requestAnimationFrame(loop);
      } else {
        cancelAnimationFrame(raf);
        drag = null;
        // chiudendo, ciò che è rimasto fuori dalle borse cade a terra
        for (const it of [...items.values()])
          if (!slotOf(it)) {
            drop(it);
            onDrop(it.id);
          }
      }
    },
  };
  return inv;
}

export type Inventory = ReturnType<typeof createInventory>;
