import * as THREE from 'three';

// Scena unica per confrontare gli stili: pianerottolo di un palazzo popolare anni '90,
// un televisore caduto e un ladro finito in ragdoll ai piedi delle scale.

export type Role =
  | 'floor'
  | 'wallLow'
  | 'wallHigh'
  | 'ceiling'
  | 'concrete'
  | 'door'
  | 'metal'
  | 'rail'
  | 'elec'
  | 'tvBody'
  | 'screen'
  | 'track'
  | 'skin'
  | 'shoe'
  | 'hair'
  | 'bulb'
  | 'pin';

export type RGB = [number, number, number];

export const COLORS: Record<Role, RGB> = {
  floor: [0.48, 0.33, 0.24],
  wallLow: [0.3, 0.47, 0.38],
  wallHigh: [0.8, 0.77, 0.68],
  ceiling: [0.74, 0.72, 0.64],
  concrete: [0.56, 0.54, 0.5],
  door: [0.38, 0.19, 0.12],
  metal: [0.76, 0.73, 0.63],
  rail: [0.45, 0.13, 0.1],
  elec: [0.5, 0.53, 0.49],
  tvBody: [0.36, 0.22, 0.13],
  screen: [0.09, 0.12, 0.12],
  track: [0.13, 0.2, 0.52],
  skin: [0.88, 0.66, 0.52],
  shoe: [0.12, 0.1, 0.1],
  hair: [0.2, 0.14, 0.1],
  bulb: [1, 0.92, 0.65],
  pin: [0.7, 0.7, 0.66],
};

export const BULB_POS = new THREE.Vector3(0.3, 2.45, 0.4);
export const BULB_COLOR = new THREE.Vector3(1.0, 0.78, 0.45);

export type Vec = [number, number, number];

export interface Part {
  shape: 'box' | 'sphere' | 'cyl';
  /** box: lati · sphere: [r, r, r] · cyl: [r, h, r] */
  size: Vec;
  pos: Vec;
  rot?: Vec;
  order?: THREE.EulerOrder;
  role: Role;
  char?: boolean;
  print?: 'plain' | 'jacket' | 'stripes' | 'face';
}

const box = (size: Vec, pos: Vec, role: Role, rot?: Vec): Part => ({
  shape: 'box',
  size,
  pos,
  role,
  rot,
});

function env(): Part[] {
  const parts: Part[] = [
    box([5.4, 0.1, 5.2], [0, -0.05, 0.8], 'floor'),
    box([5.4, 1.4, 0.15], [0, 0.7, -1.875], 'wallLow'),
    box([5.4, 1.4, 0.15], [0, 2.1, -1.875], 'wallHigh'),
    box([0.15, 1.4, 5.2], [-2.775, 0.7, 0.8], 'wallLow'),
    box([0.15, 1.4, 5.2], [-2.775, 2.1, 0.8], 'wallHigh'),
    box([5.4, 0.1, 5.2], [0, 2.85, 0.8], 'ceiling'),
    // porta imbottita in finta pelle, con maniglia e numero
    box([0.92, 2.02, 0.07], [0.5, 1.01, -1.77], 'door'),
    box([0.1, 0.035, 0.05], [0.82, 1.0, -1.72], 'metal'),
    box([0.13, 0.08, 0.015], [0.5, 1.68, -1.73], 'metal'),
    // termosifone, quadro elettrico, lampadina nuda
    box([0.95, 0.55, 0.12], [1.75, 0.5, -1.72], 'metal'),
    box([0.5, 0.62, 0.13], [-1.05, 1.85, -1.74], 'elec'),
    { shape: 'sphere', size: [0.055, 0.055, 0.055], pos: BULB_POS.toArray() as Vec, role: 'bulb' },
    { shape: 'cyl', size: [0.006, 0.36, 0.006], pos: [0.3, 2.65, 0.4], role: 'shoe' },
  ];
  // scale lungo il muro sinistro, con ringhiera
  for (let i = 0; i < 10; i++) {
    const h = (i + 1) * 0.17;
    const z = 1.05 - 0.3 * i;
    parts.push(box([1.1, h, 0.3], [-2.15, h / 2, z], 'concrete'));
    if (i % 2 === 0) {
      parts.push({
        shape: 'cyl',
        size: [0.014, 0.9, 0.014],
        pos: [-1.63, h + 0.45, z],
        role: 'shoe',
      });
    }
  }
  parts.push(box([0.06, 0.05, 3.12], [-1.63, 1.86, -0.3], 'rail', [0.515, 0, 0]));
  return parts;
}

function tv(): Part[] {
  return [
    box([0.62, 0.5, 0.48], [0, 0, 0], 'tvBody'),
    box([0.46, 0.36, 0.02], [-0.04, 0.02, 0.245], 'screen'),
    {
      shape: 'cyl',
      size: [0.025, 0.02, 0.025],
      pos: [0.24, 0.08, 0.25],
      rot: [Math.PI / 2, 0, 0],
      role: 'shoe',
    },
    {
      shape: 'cyl',
      size: [0.025, 0.02, 0.025],
      pos: [0.24, -0.04, 0.25],
      rot: [Math.PI / 2, 0, 0],
      role: 'shoe',
    },
    // antenna a "orecchie di coniglio", una piegata
    {
      shape: 'cyl',
      size: [0.006, 0.45, 0.006],
      pos: [-0.08, 0.42, -0.05],
      rot: [0, 0, 0.45],
      role: 'metal',
    },
    {
      shape: 'cyl',
      size: [0.006, 0.45, 0.006],
      pos: [0.12, 0.38, -0.05],
      rot: [0.3, 0, -1.1],
      role: 'metal',
    },
  ];
}

/** Segmento fra due giunture, come parte "box" allungata lungo x. */
function limb(a: Vec, b: Vec, t: number, role: Role, print: Part['print'] = 'stripes'): Part {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const yaw = Math.atan2(-d.z, d.x);
  const pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  return {
    shape: 'box',
    size: [len + t * 0.6, t, t * 1.1],
    pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    rot: [0, yaw, pitch],
    order: 'YZX',
    role,
    char: true,
    print,
  };
}

function character(): Part[] {
  const j = {
    shL: [-0.2, 0.13, 0.2] as Vec,
    elL: [-0.36, 0.1, 0.47] as Vec,
    haL: [-0.63, 0.08, 0.56] as Vec,
    shR: [-0.2, 0.13, -0.2] as Vec,
    elR: [0.02, 0.1, -0.48] as Vec,
    haR: [0.27, 0.08, -0.6] as Vec,
    hiL: [0.27, 0.12, 0.1] as Vec,
    knL: [0.62, 0.12, 0.26] as Vec,
    ftL: [0.98, 0.09, 0.2] as Vec,
    hiR: [0.27, 0.12, -0.1] as Vec,
    knR: [0.6, 0.32, -0.14] as Vec,
    ftR: [0.9, 0.3, -0.06] as Vec,
  };
  const pin = (p: Vec): Part => ({
    shape: 'cyl',
    size: [0.018, 0.03, 0.018],
    pos: [p[0], p[1] + 0.03, p[2]],
    role: 'pin',
    char: true,
  });
  return [
    {
      shape: 'box',
      size: [0.56, 0.2, 0.42],
      pos: [0, 0.12, 0],
      role: 'track',
      char: true,
      print: 'jacket',
    },
    {
      shape: 'sphere',
      size: [0.14, 0.14, 0.14],
      pos: [-0.43, 0.14, 0.03],
      role: 'skin',
      char: true,
      print: 'face',
    },
    limb(j.shL, j.elL, 0.1, 'track'),
    limb(j.elL, j.haL, 0.09, 'track'),
    limb(j.shR, j.elR, 0.1, 'track'),
    limb(j.elR, j.haR, 0.09, 'track'),
    limb(j.hiL, j.knL, 0.13, 'track'),
    limb(j.knL, j.ftL, 0.12, 'track'),
    limb(j.hiR, j.knR, 0.13, 'track'),
    limb(j.knR, j.ftR, 0.12, 'track'),
    {
      shape: 'sphere',
      size: [0.05, 0.05, 0.05],
      pos: j.haL,
      role: 'skin',
      char: true,
      print: 'plain',
    },
    {
      shape: 'sphere',
      size: [0.05, 0.05, 0.05],
      pos: j.haR,
      role: 'skin',
      char: true,
      print: 'plain',
    },
    limb(j.ftL, [1.06, 0.12, 0.2], 0.1, 'shoe', 'plain'),
    limb(j.ftR, [0.97, 0.36, -0.06], 0.1, 'shoe', 'plain'),
    // la coppola volata via
    {
      shape: 'cyl',
      size: [0.12, 0.05, 0.12],
      pos: [-0.66, 0.03, -0.22],
      role: 'hair',
      char: true,
      print: 'plain',
    },
    pin(j.shL),
    pin(j.elL),
    pin(j.shR),
    pin(j.elR),
    pin(j.hiL),
    pin(j.knL),
    pin(j.hiR),
    pin(j.knR),
  ];
}

export type Maker = (p: Part) => THREE.Object3D | null;

export function buildScene(make: Maker): THREE.Group {
  const root = new THREE.Group();
  const place = (parent: THREE.Object3D, p: Part) => {
    const o = make(p);
    if (!o) return;
    o.position.set(...p.pos);
    if (p.rot) o.rotation.set(p.rot[0], p.rot[1], p.rot[2], p.order ?? 'XYZ');
    parent.add(o);
  };
  for (const p of env()) place(root, p);

  const tvGroup = new THREE.Group();
  tvGroup.position.set(0.75, 0.3, 0.45);
  tvGroup.rotation.set(0, 0.75, 0.42);
  root.add(tvGroup);
  for (const p of tv()) place(tvGroup, p);

  const thief = new THREE.Group();
  thief.position.set(-0.85, 0, 1.55);
  thief.rotation.y = Math.PI - 0.3;
  root.add(thief);
  for (const p of character()) place(thief, p);

  root.updateMatrixWorld(true);
  return root;
}
