import * as THREE from 'three';
import { BULB_COLOR, BULB_POS, COLORS, type Maker, type Role } from './scene';

// Stile 2 — collage: ambienti con texture "fotografiche" sgranate, personaggi sagome di cartone
// con giunture a fermacampioni. Qui le "foto" sono generate: nel gioco vero sarebbero foto nostre.

type Draw = (g: CanvasRenderingContext2D, s: number) => void;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function canvasTex(draw: Draw, size = 512): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, size);
  // grana da pellicola
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 34;
    img.data[i]! += n;
    img.data[i + 1]! += n;
    img.data[i + 2]! += n;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function blotches(
  g: CanvasRenderingContext2D,
  s: number,
  color: string,
  count: number,
  rmin: number,
  rmax: number,
) {
  for (let i = 0; i < count; i++) {
    const x = rnd(0, s),
      y = rnd(0, s),
      r = rnd(rmin, rmax);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function scratches(g: CanvasRenderingContext2D, s: number, color: string, count: number) {
  g.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    g.lineWidth = rnd(0.5, 1.5);
    g.beginPath();
    let x = rnd(0, s),
      y = rnd(0, s);
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) g.lineTo((x += rnd(-30, 30)), (y += rnd(-10, 10)));
    g.stroke();
  }
}

const DRAW: Partial<Record<Role, Draw>> = {
  wallLow(g, s) {
    g.fillStyle = '#4c775f';
    g.fillRect(0, 0, s, s);
    blotches(g, s, 'rgba(20,40,30,0.35)', 40, 20, 90);
    blotches(g, s, 'rgba(150,180,150,0.25)', 25, 10, 50);
    // intonaco scrostato
    for (let i = 0; i < 9; i++) {
      const x = rnd(0, s),
        y = rnd(0, s);
      g.fillStyle = '#cfc7b1';
      g.strokeStyle = 'rgba(40,30,20,0.6)';
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) g.lineTo(x + rnd(-28, 28), y + rnd(-18, 18));
      g.closePath();
      g.fill();
      g.stroke();
    }
    scratches(g, s, 'rgba(20,20,20,0.5)', 30);
    g.save();
    g.translate(s * 0.18, s * 0.42);
    g.rotate(-0.08);
    g.font = 'bold 34px "Comic Sans MS", cursive';
    g.fillStyle = 'rgba(30,30,90,0.85)';
    g.fillText('VASEA + LENA', 0, 0);
    g.font = 'bold 26px monospace';
    g.fillStyle = 'rgba(120,20,20,0.8)';
    g.fillText('CODRU 96', 40, 70);
    g.restore();
    g.fillStyle = 'rgba(30,20,10,0.9)';
    g.fillRect(0, s - 6, s, 6);
  },
  wallHigh(g, s) {
    g.fillStyle = '#d3ccb9';
    g.fillRect(0, 0, s, s);
    blotches(g, s, 'rgba(150,120,60,0.22)', 25, 20, 120);
    blotches(g, s, 'rgba(60,50,40,0.15)', 15, 5, 30);
    scratches(g, s, 'rgba(90,80,70,0.5)', 12);
  },
  ceiling(g, s) {
    DRAW.wallHigh!(g, s);
    blotches(g, s, 'rgba(30,25,20,0.35)', 6, 30, 80); // fumo
  },
  floor(g, s) {
    const n = 16,
      t = s / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = rnd(-14, 14);
        g.fillStyle =
          (x + y) % 2
            ? `rgb(${140 + k},${92 + k},${60 + k})`
            : `rgb(${168 + k},${122 + k},${82 + k})`;
        g.fillRect(x * t, y * t, t, t);
      }
    g.strokeStyle = 'rgba(30,20,10,0.8)';
    g.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      g.beginPath();
      g.moveTo(i * t, 0);
      g.lineTo(i * t, s);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i * t);
      g.lineTo(s, i * t);
      g.stroke();
    }
    blotches(g, s, 'rgba(40,30,20,0.35)', 30, 20, 80);
  },
  concrete(g, s) {
    g.fillStyle = '#8b877e';
    g.fillRect(0, 0, s, s);
    blotches(g, s, 'rgba(50,50,45,0.3)', 40, 10, 60);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(40,40,40,0.5)' : 'rgba(220,215,200,0.5)';
      g.fillRect(rnd(0, s), rnd(0, s), rnd(1, 3), rnd(1, 3));
    }
  },
  door(g, s) {
    g.fillStyle = '#5a2c1c';
    g.fillRect(0, 0, s, s);
    blotches(g, s, 'rgba(255,200,160,0.12)', 30, 10, 40);
    const step = s / 6;
    g.strokeStyle = 'rgba(20,8,4,0.8)';
    g.lineWidth = 3;
    for (let i = -6; i < 12; i++) {
      g.beginPath();
      g.moveTo(i * step, 0);
      g.lineTo(i * step + s, s);
      g.stroke();
      g.beginPath();
      g.moveTo(i * step, s);
      g.lineTo(i * step + s, 0);
      g.stroke();
    }
    for (let y = 0; y <= 6; y++)
      for (let x = 0; x <= 6; x++) {
        g.fillStyle = '#c8a050';
        g.beginPath();
        g.arc(x * step, y * step, 5, 0, 7);
        g.fill();
      }
  },
  metal(g, s) {
    g.fillStyle = '#cdc5ae';
    g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(60,50,40,0.35)';
    for (let x = 0; x < s; x += 22) g.fillRect(x, 0, 5, s);
    blotches(g, s, 'rgba(130,60,20,0.4)', 18, 4, 22);
  },
  rail(g, s) {
    g.fillStyle = '#74241b';
    g.fillRect(0, 0, s, s);
    blotches(g, s, 'rgba(20,10,10,0.5)', 30, 5, 30);
  },
  elec(g, s) {
    g.fillStyle = '#7d827a';
    g.fillRect(0, 0, s, s);
    blotches(g, s, 'rgba(30,30,30,0.3)', 20, 10, 60);
    g.fillStyle = '#e2c22a';
    g.beginPath();
    g.moveTo(s * 0.5, s * 0.25);
    g.lineTo(s * 0.68, s * 0.58);
    g.lineTo(s * 0.32, s * 0.58);
    g.fill();
    g.fillStyle = '#111';
    g.font = 'bold 60px sans-serif';
    g.fillText('⚡', s * 0.44, s * 0.55);
  },
  tvBody(g, s) {
    g.fillStyle = '#5c3a22';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(${rnd(20, 60)},${rnd(10, 30)},5,0.5)`;
      g.lineWidth = rnd(1, 4);
      const y = rnd(0, s);
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(s * 0.3, y + rnd(-15, 15), s * 0.6, y + rnd(-15, 15), s, y);
      g.stroke();
    }
  },
  screen(g, s) {
    g.fillStyle = '#1b2422';
    g.fillRect(0, 0, s, s);
    blotches(g, s, 'rgba(200,220,220,0.18)', 3, 80, 160);
  },
};

const triplanarVert = /* glsl */ `
varying vec3 vW; varying vec3 vN;
void main(){
  vec4 w = modelMatrix*vec4(position,1.0);
  vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal);
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

const photoFrag = /* glsl */ `
uniform sampler2D uTex; uniform float uScale; uniform vec3 uLightPos, uLightCol;
varying vec3 vW; varying vec3 vN;
void main(){
  vec3 an = abs(vN);
  vec2 uv = an.x > an.y && an.x > an.z ? vW.zy : (an.y > an.z ? vW.xz : vW.xy);
  vec3 tex = texture2D(uTex, uv*uScale).rgb;
  vec3 L = uLightPos - vW; float d = length(L);
  float diff = max(dot(normalize(vN), L/d), 0.0) / (1.0 + 0.35*d*d);
  gl_FragColor = vec4(tex*(0.32 + uLightCol*diff*1.6), 1.0);
}`;

// stampa sul fronte delle sagome: tuta con strisce, faccia con occhi a X
const printVert = /* glsl */ `
varying vec3 vL; varying vec3 vW; varying vec3 vN;
void main(){
  vL = position;
  vec4 w = modelMatrix*vec4(position,1.0);
  vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal);
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

const printFrag = /* glsl */ `
uniform vec3 uColor, uLightPos, uLightCol; uniform int uKind; uniform vec2 uHalf;
varying vec3 vL; varying vec3 vW; varying vec3 vN;
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0); return length(pa-ba*h); }
void main(){
  vec3 c = uColor;
  vec2 p = vL.xz;
  if (uKind == 1) { // giacca: zip centrale e bande bianche ai lati
    if (abs(p.y) < 0.008) c = vec3(0.75);
    if (abs(abs(p.y) - uHalf.y*0.8) < 0.018) c = vec3(0.92);
  } else if (uKind == 2) { // maniche e pantaloni: due strisce
    float e = abs(p.y);
    if (abs(e - uHalf.y*0.55) < uHalf.y*0.12) c = vec3(0.92);
  } else if (uKind == 3) { // faccia: capelli, occhi a X, bocca storta
    if (p.x < -0.075) c = vec3(0.2,0.14,0.1);
    float x1 = min(seg(p, vec2(-0.035,0.02), vec2(0.0,0.055)), seg(p, vec2(0.0,0.02), vec2(-0.035,0.055)));
    float x2 = min(seg(p, vec2(-0.035,-0.02), vec2(0.0,-0.055)), seg(p, vec2(0.0,-0.02), vec2(-0.035,-0.055)));
    if (min(x1,x2) < 0.007) c = vec3(0.08);
    if (seg(p, vec2(0.06,-0.05), vec2(0.075,0.045)) < 0.008) c = vec3(0.45,0.1,0.1);
  }
  // inchiostro di stampa leggermente fuori registro
  c *= 0.92 + 0.08*sin(vL.x*300.0)*sin(vL.z*300.0);
  vec3 L = uLightPos - vW; float d = length(L);
  float diff = max(dot(normalize(vN), L/d), 0.0) / (1.0 + 0.35*d*d);
  gl_FragColor = vec4(c*(0.45 + uLightCol*diff*1.3), 1.0);
}`;

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

const texCache = new Map<Role, THREE.Texture>();
const tex = (role: Role) => {
  let t = texCache.get(role);
  if (!t) {
    t = canvasTex(
      DRAW[role] ??
        ((g, s) => {
          const [r, gg, b] = COLORS[role];
          g.fillStyle = `rgb(${r * 255},${gg * 255},${b * 255})`;
          g.fillRect(0, 0, s, s);
        }),
    );
    texCache.set(role, t);
  }
  return t;
};
const SCALE: Partial<Record<Role, number>> = {
  wallLow: 1 / 2.4,
  wallHigh: 1 / 2.4,
  ceiling: 1 / 2.4,
  floor: 1 / 1.3,
  door: 1 / 0.9,
  tvBody: 1 / 0.6,
  screen: 1 / 0.5,
  elec: 1 / 0.6,
  metal: 1 / 0.5,
};

const edgeMat = new THREE.MeshBasicMaterial({ color: 0x8a6a45 });

export const cartonMaker: Maker = (p) => {
  const [sx, sy, sz] = p.size;
  if (p.role === 'bulb')
    return new THREE.Mesh(
      new THREE.SphereGeometry(sx, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 }),
    );
  if (p.role === 'pin') {
    return new THREE.Mesh(
      new THREE.CylinderGeometry(sx, sx, 0.01, 12),
      new THREE.MeshBasicMaterial({ color: 0xb8b29a }),
    );
  }

  if (p.char) {
    // sagoma piatta: forma ritagliata, spessore di cartone, stampa sopra
    const flatW = sx,
      flatH = p.shape === 'box' ? sz : sx;
    const shape =
      p.shape === 'box'
        ? roundedRect(flatW, flatH, Math.min(flatW, flatH) * 0.35)
        : new THREE.Shape().absarc(0, 0, sx, 0, Math.PI * 2, false);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.012,
      bevelEnabled: false,
      curveSegments: 16,
    });
    geo.translate(0, 0, -0.006);
    geo.rotateX(-Math.PI / 2);
    const kind = { plain: 0, jacket: 1, stripes: 2, face: 3 }[p.print ?? 'plain'];
    const print = new THREE.ShaderMaterial({
      vertexShader: printVert,
      fragmentShader: printFrag,
      uniforms: {
        uColor: { value: new THREE.Vector3(...COLORS[p.role]) },
        uKind: { value: kind },
        uHalf: { value: new THREE.Vector2(flatW / 2, flatH / 2) },
        uLightPos: { value: BULB_POS },
        uLightCol: { value: BULB_COLOR },
      },
    });
    return new THREE.Mesh(geo, [print, edgeMat]);
  }

  let geo: THREE.BufferGeometry;
  if (p.shape === 'sphere') geo = new THREE.SphereGeometry(sx, 16, 12);
  else if (p.shape === 'cyl') geo = new THREE.CylinderGeometry(sx, sx, sy, 12);
  else geo = new THREE.BoxGeometry(sx, sy, sz);
  const mat = new THREE.ShaderMaterial({
    vertexShader: triplanarVert,
    fragmentShader: photoFrag,
    uniforms: {
      uTex: { value: tex(p.role) },
      uScale: { value: SCALE[p.role] ?? 1 / 1.2 },
      uLightPos: { value: BULB_POS },
      uLightCol: { value: BULB_COLOR },
    },
  });
  return new THREE.Mesh(geo, mat);
};
