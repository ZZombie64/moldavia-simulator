import {
  ITEMS,
  shapeCells,
  shapeSize,
  type ItemKind,
  type Role,
  upgradeLevel,
  type GangState,
} from '@game/shared';

// Inventario a forme: ogni indumento ha tasche di forma diversa, ogni oggetto ha la sua forma.
// Si trascinano gli oggetti con il mouse, R li ruota; quelli grossi si portano in mano.

export interface Container {
  id: string;
  name: string;
  mask: string[];
}

interface Placed {
  kind: ItemKind;
  cont: string;
  x: number;
  y: number;
  rot: boolean;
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

export function createInventory(
  containers: Container[],
  onDrop: (id: string) => void,
  signal?: AbortSignal,
) {
  const opts = { signal };
  const placed = new Map<string, Placed>();
  let hands: { id: string; kind: ItemKind } | null = null;
  const contById = new Map(containers.map((c) => [c.id, c]));

  const occupied = (cont: string, except?: string) => {
    const set = new Set<string>();
    for (const [id, p] of placed) {
      if (p.cont !== cont || id === except) continue;
      for (const [cx, cy] of shapeCells(ITEMS[p.kind].shape, p.rot))
        set.add(`${p.x + cx},${p.y + cy}`);
    }
    return set;
  };
  const fits = (
    kind: ItemKind,
    cont: string,
    x: number,
    y: number,
    rot: boolean,
    except?: string,
  ) => {
    const c = contById.get(cont);
    if (!c) return false;
    const occ = occupied(cont, except);
    return shapeCells(ITEMS[kind].shape, rot).every(([cx, cy]) => {
      const gx = x + cx,
        gy = y + cy;
      return c.mask[gy]?.[gx] === 'X' && !occ.has(`${gx},${gy}`);
    });
  };

  const inv = {
    containers,
    get hands() {
      return hands;
    },
    /** Mette l'oggetto nel primo posto libero (o in mano). false se non c'è spazio. */
    add(id: string, kind: ItemKind): boolean {
      if (!ITEMS[kind].hands) {
        for (const c of containers)
          for (const rot of [false, true]) {
            const { w, h } = shapeSize(ITEMS[kind].shape, rot);
            const mw = Math.max(...c.mask.map((r) => r.length));
            for (let y = 0; y <= c.mask.length - h; y++)
              for (let x = 0; x <= mw - w; x++)
                if (fits(kind, c.id, x, y, rot)) {
                  placed.set(id, { kind, cont: c.id, x, y, rot });
                  render();
                  return true;
                }
          }
      }
      if (hands) return false;
      hands = { id, kind };
      render();
      return true;
    },
    remove(id: string) {
      placed.delete(id);
      if (hands?.id === id) hands = null;
      render();
    },
    /** tutti gli id che si porta addosso */
    all(): string[] {
      return [...placed.keys(), ...(hands ? [hands.id] : [])];
    },
    clear() {
      placed.clear();
      hands = null;
      render();
    },
    count: () => placed.size + (hands ? 1 : 0),
    value: () =>
      [...placed.values()].reduce((s, p) => s + ITEMS[p.kind].value, 0) +
      (hands ? ITEMS[hands.kind].value : 0),
  };

  // ---- interfaccia ----
  const CELL = 46;
  const root = document.getElementById('inv-grids')!;
  const handsEl = document.getElementById('inv-hands')!;
  const dropEl = document.getElementById('inv-drop')!;
  const valueEl = document.getElementById('inv-value')!;
  const ghost = document.getElementById('inv-ghost')!;
  let drag: {
    id: string;
    kind: ItemKind;
    rot: boolean;
    gx: number;
    gy: number;
    from: Placed | 'hands';
  } | null = null;

  function itemEl(kind: ItemKind, rot: boolean) {
    const el = document.createElement('div');
    el.className = 'inv-item';
    const { w, h } = shapeSize(ITEMS[kind].shape, rot);
    el.style.width = `${w * CELL}px`;
    el.style.height = `${h * CELL}px`;
    const [r, g, b] = ITEMS[kind].color.map((v) => Math.round(Math.min(1, v * 1.25 + 0.08) * 255));
    for (const [cx, cy] of shapeCells(ITEMS[kind].shape, rot)) {
      const c = document.createElement('div');
      c.className = 'inv-cell-fill';
      c.style.left = `${cx * CELL + 2}px`;
      c.style.top = `${cy * CELL + 2}px`;
      c.style.width = c.style.height = `${CELL - 4}px`;
      c.style.background = `rgb(${r},${g},${b})`;
      el.append(c);
    }
    const label = document.createElement('span');
    label.textContent = ITEMS[kind].name;
    el.append(label);
    el.title = `${ITEMS[kind].name} · ${ITEMS[kind].value} lei`;
    return el;
  }

  function render() {
    root.replaceChildren();
    for (const c of containers) {
      const box = document.createElement('div');
      box.className = 'inv-cont';
      const title = document.createElement('p');
      title.textContent = c.name.toUpperCase();
      const grid = document.createElement('div');
      grid.className = 'inv-grid';
      const mw = Math.max(...c.mask.map((r) => r.length));
      grid.style.width = `${mw * CELL}px`;
      grid.style.height = `${c.mask.length * CELL}px`;
      grid.dataset.cont = c.id;
      c.mask.forEach((row, y) =>
        [...row].forEach((m, x) => {
          if (m !== 'X') return;
          const cell = document.createElement('div');
          cell.className = 'inv-cell';
          cell.style.left = `${x * CELL}px`;
          cell.style.top = `${y * CELL}px`;
          cell.style.width = cell.style.height = `${CELL}px`;
          grid.append(cell);
        }),
      );
      for (const [id, p] of placed) {
        if (p.cont !== c.id || drag?.id === id) continue;
        const el = itemEl(p.kind, p.rot);
        el.style.left = `${p.x * CELL}px`;
        el.style.top = `${p.y * CELL}px`;
        el.onmousedown = (e) => startDrag(e, id, p.kind, p.rot, p, el);
        grid.append(el);
      }
      box.append(title, grid);
      root.append(box);
    }
    handsEl.replaceChildren();
    if (hands && drag?.id !== hands.id) {
      const h = hands;
      const el = itemEl(h.kind, false);
      el.classList.add('big');
      el.onmousedown = (e) => startDrag(e, h.id, h.kind, false, 'hands', el);
      handsEl.append(el);
    }
    valueEl.textContent = `${inv.value()} lei addosso`;
  }

  function startDrag(
    e: MouseEvent,
    id: string,
    kind: ItemKind,
    rot: boolean,
    from: Placed | 'hands',
    el: HTMLElement,
  ) {
    e.preventDefault();
    const r = el.getBoundingClientRect();
    drag = {
      id,
      kind,
      rot,
      gx: Math.floor((e.clientX - r.left) / CELL),
      gy: Math.floor((e.clientY - r.top) / CELL),
      from,
    };
    ghost.replaceChildren(itemEl(kind, rot));
    moveGhost(e);
    render();
  }
  function moveGhost(e: MouseEvent) {
    if (!drag) return;
    ghost.style.left = `${e.clientX - drag.gx * CELL - CELL / 2}px`;
    ghost.style.top = `${e.clientY - drag.gy * CELL - CELL / 2}px`;
  }
  addEventListener('mousemove', moveGhost, opts);
  addEventListener(
    'keydown',
    (e) => {
      if (!drag || e.code !== 'KeyR') return;
      drag.rot = !drag.rot;
      [drag.gx, drag.gy] = [drag.gy, drag.gx];
      ghost.replaceChildren(itemEl(drag.kind, drag.rot));
    },
    opts,
  );
  addEventListener(
    'mouseup',
    (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      ghost.replaceChildren();
      const under = document.elementsFromPoint(e.clientX, e.clientY);
      const grid = under.find((el) => (el as HTMLElement).dataset?.cont) as HTMLElement | undefined;
      const wasHands = d.from === 'hands';
      if (grid) {
        const r = grid.getBoundingClientRect();
        const x = Math.floor((e.clientX - r.left) / CELL) - d.gx;
        const y = Math.floor((e.clientY - r.top) / CELL) - d.gy;
        const cont = grid.dataset.cont!;
        if (!ITEMS[d.kind].hands && fits(d.kind, cont, x, y, d.rot, d.id)) {
          if (wasHands) hands = null;
          placed.set(d.id, { kind: d.kind, cont, x, y, rot: d.rot });
        }
      } else if (under.includes(handsEl) && !wasHands && !hands) {
        placed.delete(d.id);
        hands = { id: d.id, kind: d.kind };
      } else if (under.includes(dropEl)) {
        inv.remove(d.id);
        onDrop(d.id);
      }
      render();
    },
    opts,
  );

  render();
  return inv;
}

export type Inventory = ReturnType<typeof createInventory>;
