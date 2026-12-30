import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {
  L,
  ITEMS,
  itemValue,
  TOOLS,
  WEAPONS,
  type Gear,
  type ItemKind,
  type Role,
  type ToolId,
  type Weapon,
} from '@game/shared';
import { assetMesh } from '../assets';
import { pupazzoArm } from '../assets/pupazzo';
import { BAGS, type BagLook } from '../assets/catalog/oggetti/borse';
import { clayMaterial, clayShared } from '../render/clay';
import { makeItemModel } from './itemModels';

// Inventario con la fisica, in 3D: le borse sono aperte sul fondo dello schermo, viste dall'alto,
// e dentro la roba (i modellini veri) cade, rotola e si ammucchia storta. Una mano di plastilina fa
// da cursore: l'oggetto appena preso ci resta attaccato, lo porti sopra una borsa e lo molli.
// R o il tasto destro lo girano. Quello che resta fuori dalle borse rimbalza fuori: torna a terra.
// Dall'alto in basso: la cintura (gli attrezzi portati stanotte e l'arma), le tasche, le borse. Con tutto comprato in
// una fila sola erano larghe quanto lo schermo, e piccole. Ai lati di cintura e tasche due foglietti: l'elenco della
// roba e cosa fa ogni attrezzo.
// Un mondo di Rapier a parte; si disegna sopra il gioco, sotto il filtro VHS (vedi render/vhs.ts).

export interface Container {
  id: string;
  name: string;
  look: BagLook;
}

/** quello che si porta, oltre alla roba: lo sa night.ts */
export interface Kitted {
  tools: ToolId[];
  /** quanto resta di ogni attrezzo di `tools`, da 1 (nuovo) a 0; null per quelli che non si consumano */
  wear: (number | null)[];
  slots: number;
  weapon: Weapon | null;
  /** colonna di destra: attrezzi e arma, già in HTML */
  notes: string;
  /** sotto la roba: cosa sa fare il ruolo */
  skill: string;
  /** roba pesante in braccio */
  heavy: { id: string; kind: ItemKind } | null;
}

/**
 * Dove si mette la roba: si comincia con le sole tasche, le borse si comprano all'armadio (gear.ts).
 * Zaino del Forte e astuccio dello Scassinatore arrivano con la prima borsa.
 */
export function containersFor(role: Role | null, gear: Gear): Container[] {
  const bag = gear.borse;
  const list: Container[] = [
    {
      id: 'tasca-sx',
      name: L('Tasca sinistra', 'Left pocket', 'Bolsillo izquierdo'),
      look: 'tasca',
    },
    { id: 'tasca-dx', name: L('Tasca destra', 'Right pocket', 'Bolsillo derecho'), look: 'tasca' },
    {
      id: 'giubbotto',
      name: L('Tasca interna', 'Inside pocket', 'Bolsillo interior'),
      look: 'tasca-interna',
    },
  ];
  if (bag === 1)
    list.push({
      id: 'sacco',
      name: L('Sacco di plastica', 'Plastic bag', 'Bolsa de plástico'),
      look: 'sacco',
    });
  if (bag >= 2)
    list.push({
      id: 'sacco',
      name: L('Borsone a quadri', 'Checked holdall', 'Bolsón de cuadros'),
      look: 'borsone',
    });
  if (bag >= 3)
    list.push({
      id: 'sacco2',
      name: L('Secondo sacchetto', 'Second bag', 'Segunda bolsa'),
      look: 'sacchetto',
    });
  if (bag >= 4)
    list.push({
      id: 'carrello',
      name: L('Carrello della spesa', 'Shopping trolley', 'Carrito de la compra'),
      look: 'carrello',
    });
  if (bag >= 1 && role === 'forte')
    list.push({
      id: 'zaino',
      name: L('Zaino militare', 'Army backpack', 'Mochila militar'),
      look: 'zaino',
    });
  if (bag >= 1 && role === 'scassinatore')
    list.push({
      id: 'astuccio',
      name: L('Astuccio degli attrezzi', 'Tool pouch', 'Estuche de herramientas'),
      look: 'astuccio',
    });
  return list;
}

/**
 * Cadendo, quanto è facile che da una borsa piena a `fill` (0..1) scappi qualcosa: quasi mai se è
 * mezza vuota, quasi sempre se trabocca [proposta]
 */
export const spillChance = (fill: number) => 0.05 + 0.7 * fill * fill;

/** metri per casella della forma dell'oggetto: un orologio è 1x1, un'icona 2x3 */
const CELL = 0.11;
const GAP = 0.16;
/** secondi che un oggetto può restare fuori dalle borse prima di rimbalzare via */
const OUT_TIME = 1.6;
/** quante righe di roba stanno sul foglietto */
const LIST_MAX = 11;

interface Slot {
  c: Container;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  label: HTMLDivElement;
}

interface Item {
  id: string;
  kind: ItemKind;
  body: RAPIER.RigidBody;
  mesh: THREE.Object3D;
  /** centro dell'ingombro rispetto all'origine del modellino (già in scala) */
  center: THREE.Vector3;
  volume: number;
  out: number;
}

export function createInventory(
  containers: Container[],
  onDrop: (id: string) => void,
  kitted: () => Kitted,
  signal?: AbortSignal,
) {
  const opts = { signal };
  const root = document.getElementById('inv')!;
  const valueEl = document.getElementById('inv-value')!;
  const lootEl = document.getElementById('inv-loot')!;
  const notesEl = document.getElementById('inv-notes')!;
  const skillEl = document.getElementById('inv-skill')!;
  const shown = { loot: '', notes: '', skill: '', tall: 0 };
  /** un foglietto troppo pieno si scrive più piccolo, finché ci sta */
  const fit = (el: HTMLElement) => {
    el.style.fontSize = '';
    const px = parseFloat(getComputedStyle(el).fontSize);
    for (let f = 0.94; el.scrollHeight > el.clientHeight + 1 && f > 0.66; f -= 0.06)
      el.style.fontSize = `${px * f}px`;
  };
  const tip = document.createElement('div');
  tip.className = 'inv-tip';
  root.appendChild(tip);

  // ---- scena: le borse in fila, uno strato scuro davanti al gioco ----
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 40);
  const dimMat = clayMaterial({ unlit: true, color: [0.02, 0.03, 0.08], opacity: 0.8 });
  dimMat.depthTest = false;
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), dimMat);
  // una scena sua, disegnata prima: un velo trasparente nella stessa scena coprirebbe anche le borse
  const veil = new THREE.Scene();
  const veilCam = new THREE.PerspectiveCamera(34, 1, 0.05, 40);
  dim.position.z = -3;
  veil.add(dim);

  const world = new RAPIER.World({ x: 0, y: -9.8, z: 0 });
  const wall = (x: number, y: number, z: number, hx: number, hy: number, hz: number) =>
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(0.8),
    );
  wall(0, -0.25, 0, 30, 0.25, 30); // il pavimento sotto le borse

  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const tmpC = new THREE.Vector3();
  const slots: Slot[] = [];
  /** mezza larghezza di una fila */
  const halfOf = (row: Container[]) =>
    row.reduce((a, c) => a + BAGS[c.look].w + 0.07 + GAP, -GAP) / 2;
  const layRow = (row: Container[], z: number) => {
    let x = -halfOf(row);
    for (const c of row) {
      const { w, d, h } = BAGS[c.look];
      const cx = x + w / 2 + 0.035;
      const m = assetMesh('borsa-aperta', { variant: c.look }).group;
      m.position.set(cx, 0, z);
      scene.add(m);
      // pareti dei collisori un po' più alte del bordo: la roba non scivola fuori dai lati
      const t = 0.03,
        hh = (h + 0.03) / 2;
      for (const s of [-1, 1]) {
        wall(cx, hh, z + s * (d / 2 + t), w / 2 + 2 * t, hh, t);
        wall(cx + s * (w / 2 + t), hh, z, t, hh, d / 2 + 2 * t);
      }
      const label = document.createElement('div');
      label.className = 'inv-label';
      root.appendChild(label);
      slots.push({ c, x: cx, z, w, d, h, label });
      x += w + 0.07 + GAP;
    }
  };
  const pockets = containers.filter((c) => c.look.startsWith('tasca'));
  const bags = containers.filter((c) => !c.look.startsWith('tasca'));
  const deep = (row: Container[]) => Math.max(...row.map((c) => BAGS[c.look].d));
  layRow(pockets, 0);
  // fra le due file ci sta il nastro col nome delle tasche
  if (bags.length) layRow(bags, deep(pockets) / 2 + 0.3 + deep(bags) / 2);
  const TOP = Math.max(...slots.map((s) => s.h));
  /** mezze larghezze: in alto (cintura e tasche, fra i foglietti) e in basso */
  const HIGH = Math.max(halfOf(pockets), 0.7);
  const LOW = bags.length ? halfOf(bags) : 0;
  const SIDE = Math.max(HIGH, LOW);
  const FRONT = Math.max(...slots.map((s) => s.z + s.d / 2));
  const DRAG_Y = TOP + 0.22;

  // ---- la cintura: un posto per attrezzo, e in fondo la fondina ----
  const PITCH = 0.34;
  /** larga al più come le tasche: con quattro attrezzi e la doppietta si stringe */
  let big = 1;
  const BELT_Z = -deep(pockets) / 2 - 0.4;
  const belt = new THREE.Group();
  belt.position.set(0, 0, BELT_Z);
  scene.add(belt);
  let pegs: { x: number; half: number; label: HTMLDivElement }[] = [];
  let beltKey = '';
  const layBelt = () => {
    const k = kitted();
    const key = `${k.slots}|${k.tools.join()}|${k.wear.join()}|${k.weapon}`;
    if (key === beltKey) return;
    beltKey = key;
    belt.clear();
    for (const p of pegs) p.label.remove();
    pegs = [];
    const n = k.slots + (k.weapon ? 2 : 0);
    big = Math.min(1, (HIGH * 2) / (n * PITCH));
    belt.scale.setScalar(big);
    const strap = assetMesh('cintura-attrezzi', { n }).group;
    strap.scale.setScalar(PITCH / 0.4);
    belt.add(strap);
    const put = (
      i: number,
      o: THREE.Object3D | null,
      name: string,
      empty = false,
      long = 0.38,
      wide = 1,
      left: number | null = null,
    ) => {
      const px = (i - (n - 1) / 2) * PITCH;
      if (o) {
        // coricato e a misura del suo posto
        const holder = new THREE.Group();
        holder.add(o);
        box.setFromObject(holder).getSize(size);
        holder.scale.setScalar(long / Math.max(size.x, size.z, 0.01));
        box.setFromObject(holder).getCenter(tmpC);
        holder.position.set(px - tmpC.x, 0.05 - box.min.y, -tmpC.z - 0.05);
        belt.add(holder);
      }
      const label = document.createElement('div');
      label.className = `inv-label peg${empty ? ' empty' : ''}`;
      label.textContent = name;
      if (left !== null) {
        const bar = document.createElement('i');
        bar.className = left <= 0.25 ? 'low' : '';
        bar.style.setProperty('--p', `${left * 100}%`);
        label.append(bar);
      }
      root.appendChild(label);
      pegs.push({ x: px * big, half: (PITCH * big * wide) / 2, label });
    };
    for (let i = 0; i < k.slots; i++) {
      const t = k.tools[i];
      put(
        i,
        t ? assetMesh('attrezzo', { variant: t }).group : null,
        t ? TOOLS[t].name : L('vuoto', 'empty', 'vacío'),
        !t,
        0.38,
        1,
        k.wear[i],
      );
    }
    if (k.weapon) {
      const w = assetMesh(
        k.weapon === 'fucile'
          ? 'doppietta'
          : k.weapon === 'piombini'
            ? 'pistola-piombini'
            : 'pistola',
        { fine: true },
      ).group;
      // coricata di fianco, la canna verso sinistra: occupa due posti
      w.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ');
      put(k.slots + 0.5, w, WEAPONS[k.weapon].name, false, k.weapon === 'fucile' ? 0.66 : 0.4, 2);
    }
  };

  // la mano di plastilina che fa da cursore
  const hand = pupazzoArm(1, { tuta: [0.3, 0.3, 0.33] });
  hand.rotation.set(-1.1, 0.3, 0);
  hand.scale.setScalar(0.8);
  scene.add(hand);

  // ---- roba ----
  const items = new Map<string, Item>();
  let open = false;
  let drag: { item: Item; yaw: number } | null = null;
  let hover: Item | null = null;

  const slotOf = (it: Item) => {
    const p = it.body.translation();
    const c = it.center;
    return (
      slots.find(
        (s) =>
          Math.abs(p.x + c.x - s.x) < s.w / 2 &&
          Math.abs(p.z + c.z - s.z) < s.d / 2 &&
          p.y + c.y < s.h + 0.12,
      ) ?? null
    );
  };
  const inside = () => [...items.values()].filter((it) => slotOf(it) && drag?.item !== it);

  const spawn = (id: string, kind: ItemKind, at: THREE.Vector3) => {
    const mesh = makeItemModel(kind);
    // grande quanto è davvero (size in items.ts); se non è scritto, tante caselle della forma, tanto grande
    const shape = ITEMS[kind].shape;
    const cells = Math.max(shape.length, ...shape.map((r) => r.length));
    const long = ITEMS[kind].size ?? cells * CELL;
    mesh.updateMatrixWorld(true);
    box.setFromObject(mesh).getSize(size);
    mesh.scale.multiplyScalar(long / Math.max(size.x, size.y, size.z, 0.01));
    mesh.updateMatrixWorld(true);
    box.setFromObject(mesh).getSize(size);
    // il corpo ha l'origine nel centro dell'ingombro; il modellino gli sta dentro, spostato
    const center = box.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    mesh.position.sub(center);
    holder.add(mesh);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(at.x, at.y, at.z)
        .setLinearDamping(0.5)
        .setAngularDamping(1.0)
        .setCcdEnabled(true),
    );
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(
        Math.max(size.x / 2, 0.02),
        Math.max(size.y / 2, 0.015),
        Math.max(size.z / 2, 0.02),
      )
        .setFriction(0.7)
        .setRestitution(0.1)
        .setDensity(300),
      body,
    );
    scene.add(holder);
    const it: Item = {
      id,
      kind,
      body,
      mesh: holder,
      center: new THREE.Vector3(),
      volume: size.x * size.y * size.z,
      out: 0,
    };
    items.set(id, it);
    return it;
  };

  const drop = (it: Item) => {
    world.removeRigidBody(it.body);
    scene.remove(it.mesh);
    items.delete(it.id);
    if (drag?.item === it) drag = null;
    if (hover === it) hover = null;
  };

  // ---- mouse: raggio dalla videocamera, piano di trascinamento sopra le borse ----
  const ndc = new THREE.Vector2(0, -0.3);
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DRAG_Y);
  const aim = new THREE.Vector3(0, DRAG_Y, 0);
  const toNdc = (e: MouseEvent) =>
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  const itemAt = () => {
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(
      [...items.values()].map((i) => i.mesh),
      true,
    );
    for (const h of hits)
      for (const it of items.values()) {
        let o: THREE.Object3D | null = h.object;
        while (o && o !== it.mesh) o = o.parent;
        if (o) return it;
      }
    return null;
  };
  const yawOf = (q: RAPIER.Rotation) =>
    new THREE.Euler().setFromQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w), 'YXZ').y;
  const turn = () => {
    if (drag) drag.yaw += Math.PI / 2;
  };
  root.addEventListener(
    'mousedown',
    (e) => {
      if (!open) return;
      e.preventDefault();
      toNdc(e);
      if (e.button === 2) return turn();
      if (e.button !== 0) return;
      const it = itemAt();
      if (it) drag = { item: it, yaw: yawOf(it.body.rotation()) };
    },
    opts,
  );
  root.addEventListener('contextmenu', (e) => e.preventDefault(), opts);
  addEventListener(
    'mousemove',
    (e) => {
      if (open) toNdc(e);
    },
    opts,
  );
  addEventListener('mouseup', (e) => e.button === 0 && (drag = null), opts);
  addEventListener('keydown', (e) => e.code === 'KeyR' && open && turn(), opts);

  // ---- simulazione ----
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const step = (dt: number) => {
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, aim)) aim.set(0, DRAG_Y, 0);
    aim.x = THREE.MathUtils.clamp(aim.x, -SIDE - 0.4, SIDE + 0.4);
    aim.z = THREE.MathUtils.clamp(aim.z, -0.8, FRONT + 0.6);
    if (drag) {
      // l'oggetto va verso la mano, dritto, girato come si è scelto
      const b = drag.item.body;
      const t = b.translation();
      let vx = (aim.x - t.x) * 14,
        vy = (aim.y - t.y) * 14,
        vz = (aim.z - t.z) * 14;
      const l = Math.hypot(vx, vy, vz);
      if (l > 7) ((vx *= 7 / l), (vy *= 7 / l), (vz *= 7 / l));
      b.setLinvel({ x: vx, y: vy, z: vz }, true);
      b.setAngvel({ x: 0, y: 0, z: 0 }, true);
      q.setFromAxisAngle(up, drag.yaw);
      b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    }
    // mai un passo quasi nullo (due fotogrammi attaccati): la roba schizzerebbe via
    world.timestep = THREE.MathUtils.clamp(dt, 1 / 240, 1 / 30);
    world.step();
    for (const it of [...items.values()]) {
      const t = it.body.translation();
      if (drag?.item === it || slotOf(it)) it.out = 0;
      else if ((it.out += dt) > OUT_TIME || t.y < -2) {
        drop(it);
        onDrop(it.id);
      }
    }
    hover = drag ? drag.item : itemAt();
  };
  const sync = () => {
    for (const it of items.values()) {
      const t = it.body.translation();
      const r = it.body.rotation();
      it.mesh.position.set(t.x, t.y, t.z);
      it.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  };

  // ---- disegno: luce propria (fuori può essere notte), poi le scritte sopra ----
  const rsize = new THREE.Vector2();
  const tmp = new THREE.Vector3();
  const u = clayShared;
  const saved = {
    count: 0,
    pos: [new THREE.Vector3(), new THREE.Vector3()],
    col: [new THREE.Vector3(), new THREE.Vector3()],
    range: [0, 0],
    amb: new THREE.Vector3(),
    moon: new THREE.Vector3(),
    moonDir: new THREE.Vector3(),
    spot: new THREE.Vector3(),
    fogNear: 0,
    fogFar: 0,
    night: 0,
    sun: 0,
    torch: 0,
    dir: [new THREE.Vector4(), new THREE.Vector4()],
    shade: [0, 0],
    glow: new THREE.Vector3(),
  };
  const lightOn = () => {
    saved.count = u.uPointCount.value;
    for (let i = 0; i < 2; i++) {
      saved.pos[i]!.copy(u.uPointPos.value[i]!);
      saved.col[i]!.copy(u.uPointCol.value[i]!);
      saved.range[i] = u.uPointRange.value[i]!;
      saved.dir[i]!.copy(u.uPointDir.value[i]!);
      saved.shade[i] = u.uPointShade.value[i]!;
      u.uPointDir.value[i]!.w = -2;
      u.uPointShade.value[i] = 0;
    }
    saved.amb.copy(u.uAmbient.value);
    saved.moon.copy(u.uMoonCol.value);
    saved.moonDir.copy(u.uMoonDir.value);
    saved.spot.copy(u.uSpotCol.value);
    saved.fogNear = u.uFogNear.value;
    saved.fogFar = u.uFogFar.value;
    saved.night = u.uNight.value;
    saved.sun = u.uSunShade.value;
    saved.glow.copy(u.uGlow.value);
    saved.torch = u.uTorchShade.value;
    u.uSunShade.value = 0;
    u.uTorchShade.value = 0;
    u.uGlow.value.set(0, 0, 0);
    // una lampadina calda sopra, un riflesso freddo dal fondo
    u.uPointCount.value = 2;
    u.uPointPos.value[0]!.set(-0.2, 1.8, 0.9);
    u.uPointCol.value[0]!.set(2.2, 1.95, 1.55);
    u.uPointRange.value[0] = 4 + SIDE * 2;
    u.uPointPos.value[1]!.set(1.5, 0.8, -1.2);
    u.uPointCol.value[1]!.set(0.25, 0.3, 0.45);
    u.uPointRange.value[1] = 5;
    u.uAmbient.value.set(0.3, 0.28, 0.3);
    u.uMoonCol.value.set(0.35, 0.34, 0.36);
    u.uMoonDir.value.set(0.3, 1, 0.5).normalize();
    u.uSpotCol.value.set(0, 0, 0);
    u.uFogNear.value = 1000;
    u.uFogFar.value = 2000;
    u.uNight.value = 1;
  };
  const lightOff = () => {
    u.uPointCount.value = saved.count;
    for (let i = 0; i < 2; i++) {
      u.uPointPos.value[i]!.copy(saved.pos[i]!);
      u.uPointCol.value[i]!.copy(saved.col[i]!);
      u.uPointRange.value[i] = saved.range[i]!;
      u.uPointDir.value[i]!.copy(saved.dir[i]!);
      u.uPointShade.value[i] = saved.shade[i]!;
    }
    u.uAmbient.value.copy(saved.amb);
    u.uMoonCol.value.copy(saved.moon);
    u.uMoonDir.value.copy(saved.moonDir);
    u.uSpotCol.value.copy(saved.spot);
    u.uFogNear.value = saved.fogNear;
    u.uFogFar.value = saved.fogFar;
    u.uNight.value = saved.night;
    u.uSunShade.value = saved.sun;
    u.uTorchShade.value = saved.torch;
    u.uGlow.value.copy(saved.glow);
  };

  // tutto nell'inquadratura, dall'alto e un po' davanti: cintura e tasche fra i foglietti, le borse sotto, fra il titolo
  // e la riga dei comandi. Si rifà solo quando cambia la forma dello schermo
  const TILT = THREE.MathUtils.degToRad(62);
  const FRAME = { top: 0.6, bottom: -0.74, high: 0.43, low: 0.95 };
  const look = (dist: number, z: number) => {
    camera.position.set(0, Math.sin(TILT) * dist, z + Math.cos(TILT) * dist);
    camera.lookAt(0, 0, z);
    camera.updateMatrixWorld();
  };
  const at = (x: number, y: number, z: number) => tmp.set(x, y, z).project(camera);
  let framed = 0;
  const place = (r: THREE.WebGLRenderer) => {
    r.getSize(rsize);
    const aspect = rsize.x / Math.max(1, rsize.y);
    if (aspect === framed) return;
    framed = camera.aspect = aspect;
    camera.updateProjectionMatrix();
    let near = 2,
      far = 12;
    for (let i = 0; i < 22; i++) {
      const dist = (near + far) / 2;
      // prima al centro in altezza, poi si guarda se ci sta
      let z0 = -3,
        z1 = 3;
      for (let j = 0; j < 22; j++) {
        look(dist, (z0 + z1) / 2);
        const mid = (at(0, 0.15, BELT_Z - 0.2).y + at(0, 0, FRONT).y) / 2;
        if (mid < (FRAME.top + FRAME.bottom) / 2) z0 = (z0 + z1) / 2;
        else z1 = (z0 + z1) / 2;
      }
      const fits =
        at(0, 0.15, BELT_Z - 0.2).y < FRAME.top &&
        at(HIGH, 0.1, 0.2).x < FRAME.high &&
        at(LOW, 0.2, FRONT).x < FRAME.low;
      if (fits) far = dist;
      else near = dist;
    }
  };

  const screen = (p: THREE.Vector3) => {
    tmp.copy(p).project(camera);
    return [((tmp.x + 1) / 2) * innerWidth, ((1 - tmp.y) / 2) * innerHeight] as const;
  };
  const inSlot = (s: Slot) =>
    [...items.values()].filter((it) => slotOf(it) === s && drag?.item !== it);
  /** quanto è piena una borsa (0..1): la roba a mucchio non riempie mai tutto il volume */
  const fillOf = (s: Slot) =>
    Math.min(1, (inSlot(s).reduce((a, it) => a + it.volume, 0) / (s.w * s.d * s.h)) * 1.8);
  const labels = () => {
    for (const s of slots) {
      // il nastro adesivo sotto la borsa: nome e quanto è piena
      const pct = Math.round(fillOf(s) * 100);
      const [sx, sy] = screen(new THREE.Vector3(s.x, 0, s.z + s.d / 2 + 0.08));
      s.label.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, 0) rotate(-2deg)`;
      s.label.innerHTML = `${s.c.name}<i style="--p:${pct}%"></i>`;
    }
    for (const p of pegs) {
      const [sx, sy] = screen(new THREE.Vector3(p.x, 0, BELT_Z + 0.2 * big));
      const [ex] = screen(new THREE.Vector3(p.x + p.half, 0, BELT_Z));
      p.label.style.maxWidth = `${Math.round((ex - sx) * 2 - 4)}px`;
      p.label.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, 0) rotate(-1deg)`;
    }
    // a sinistra la roba, il pezzo più caro in cima; a destra gli attrezzi e cosa fanno
    const k = kitted();
    const count = new Map<ItemKind, { n: number; lei: number }>();
    for (const it of inside()) {
      const c = count.get(it.kind) ?? { n: 0, lei: 0 };
      count.set(it.kind, { n: c.n + 1, lei: c.lei + itemValue(it.id, it.kind) });
    }
    const list = [...count]
      .sort((a, b) => b[1].lei - a[1].lei)
      .map(
        ([kind, { n, lei }]) =>
          `<li><span>${ITEMS[kind].name}${n > 1 ? ` ×${n}` : ''}</span><b>${lei}</b></li>`,
      );
    if (k.heavy)
      list.unshift(
        `<li class="heavy"><span>${L('In braccio', 'Carrying', 'En brazos')}: ${ITEMS[k.heavy.kind].name}</span><b>${itemValue(k.heavy.id, k.heavy.kind)}</b></li>`,
      );
    // i pezzi migliori, gli altri in una riga: con le borse piene l'elenco copriva le tasche
    if (list.length > LIST_MAX) {
      const top = list.splice(LIST_MAX - 1);
      const kinds = [...count].sort((a, b) => b[1].lei - a[1].lei).slice(-top.length);
      const n = kinds.reduce((a, [, m]) => a + m.n, 0);
      const lei = kinds.reduce((a, [, m]) => a + m.lei, 0);
      list.push(
        `<li class="none"><span>${L(`e altre ${n} cose`, `and ${n} more things`, `y ${n} cosas más`)}</span><b>${lei}</b></li>`,
      );
    }
    const loot = list.length
      ? list.join('')
      : L(
          '<li class="none">Niente. Per ora.</li>',
          '<li class="none">Nothing. For now.</li>',
          '<li class="none">Nada. De momento.</li>',
        );
    // cosa sa fare il ruolo lo si legge a mani vuote; con le borse piene lo spazio serve alla roba
    const skill = list.length > 5 ? '' : k.skill;
    const dirty = loot !== shown.loot || k.notes !== shown.notes || skill !== shown.skill;
    if (loot !== shown.loot) lootEl.innerHTML = shown.loot = loot;
    if (k.notes !== shown.notes) notesEl.innerHTML = shown.notes = k.notes;
    if (skill !== shown.skill) skillEl.innerHTML = shown.skill = skill;
    if (dirty || shown.tall !== innerHeight) {
      shown.tall = innerHeight;
      fit(lootEl.parentElement!);
      fit(notesEl);
    }
    if (hover) {
      const [sx, sy] = screen(hover.mesh.position);
      const outside = !slotOf(hover) && drag?.item !== hover;
      tip.style.display = 'block';
      tip.classList.toggle('out', outside);
      tip.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -170%)`;
      tip.textContent = `${ITEMS[hover.kind].name} · ${itemValue(hover.id, hover.kind)} lei${outside ? L(' · CADE!', ' · FALLS!', ' · ¡SE CAE!') : ''}`;
    } else tip.style.display = 'none';
    valueEl.textContent = L(
      `${inv.value()} lei addosso`,
      `${inv.value()} lei on you`,
      `${inv.value()} lei encima`,
    );
  };

  let last = 0;
  let raf = 0;
  const loop = (now: number) => {
    if (!open) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    step(dt);
    raf = requestAnimationFrame(loop);
  };
  signal?.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    world.free();
    tip.remove();
    for (const s of [...slots, ...pegs]) s.label.remove();
  });

  const inv = {
    containers,
    /** Un oggetto appena preso: compare in mano, sopra le borse. */
    offer(id: string, kind: ItemKind) {
      if (items.has(id)) return;
      const it = spawn(id, kind, aim.clone());
      drag = { item: it, yaw: 0 };
    },
    remove(id: string) {
      const it = items.get(id);
      if (it) drop(it);
    },
    /** gli id di ciò che sta davvero dentro una borsa */
    all: () => inside().map((it) => it.id),
    /** gli id di ciò che sta nelle borse, tasche escluse: a nuoto va a fondo (game/bridge.ts) */
    bagged: () =>
      inside()
        .filter((it) => !slotOf(it)!.c.look.startsWith('tasca'))
        .map((it) => it.id),
    clear() {
      for (const it of [...items.values()]) drop(it);
    },
    count: () => inside().length,
    /**
     * Cadendo: per ogni borsa si tira a sorte, e più è piena più è facile che ne esca qualcosa (due
     * cose, se trabocca). `hard`: quanto è brutta la caduta. Restituisce quanta roba è finita a terra.
     */
    spill(hard = 1) {
      let n = 0;
      for (const s of slots) {
        const list = inSlot(s).sort(() => Math.random() - 0.5);
        const fill = fillOf(s);
        if (!list.length || Math.random() > spillChance(fill) * hard) continue;
        for (const it of list.slice(0, fill > 0.85 ? 2 : 1)) {
          drop(it);
          onDrop(it.id);
          n++;
        }
      }
      return n;
    },
    /** quanto è piena ogni borsa (0..1) */
    fills: () => slots.map((s) => ({ id: s.c.id, fill: fillOf(s) })),
    value: () => inside().reduce((s, it) => s + itemValue(it.id, it.kind), 0),
    get isOpen() {
      return open;
    },
    setOpen(on: boolean) {
      if (on === open) return;
      open = on;
      if (on) {
        layBelt();
        last = 0;
        raf = requestAnimationFrame(loop);
      } else {
        cancelAnimationFrame(raf);
        drag = null;
        tip.style.display = 'none';
        // chiudendo, ciò che è rimasto fuori dalle borse cade a terra
        for (const it of [...items.values()])
          if (!slotOf(it)) {
            drop(it);
            onDrop(it.id);
          }
      }
    },
    /** per le prove: la fisica un passo alla volta */
    step,
    /** per le prove */
    debug: () => ({
      aim: aim.toArray(),
      cam: camera.position.toArray(),
      slots: slots.map((s) => screen(new THREE.Vector3(s.x, DRAG_Y, s.z))),
      items: [...items.values()].map((it) => ({
        id: it.id,
        p: it.body.translation(),
        slot: slotOf(it)?.c.id ?? null,
        out: it.out,
      })),
    }),
    /** si disegna sopra il gioco (dal filtro VHS, prima dell'effetto) */
    render(r: THREE.WebGLRenderer) {
      if (!open) return;
      layBelt();
      place(r);
      sync();
      // la mano: sull'oggetto che si trascina, sennò dove punta il mouse
      if (drag) hand.position.copy(drag.item.mesh.position).y += 0.08;
      else hand.position.copy(aim).y -= 0.06;
      lightOn();
      const ac = r.autoClear;
      r.autoClear = false;
      r.clearDepth();
      r.render(veil, veilCam);
      r.render(scene, camera);
      r.autoClear = ac;
      lightOff();
      labels();
    },
  };
  return inv;
}

export type Inventory = ReturnType<typeof createInventory>;
