import * as THREE from 'three';
import { L, QUOTAS, WEEK_NIGHTS, quotaDue, quotaOf, type LobbyState } from '@game/shared';
import { SPOT, onGarage } from '../world/garage/layout';

// Il foglio della quota (shared/src/quota.ts), appeso dove lo vede chi parla con lo Zio Tolea: quanto si deve, quanto è già
// versato e le notti passate, segnate a stecche. Se una settimana è mancata, accanto c'è l'avviso.

const W = 256;
const H = 340;
export const HAND = "'Segoe Print', 'Bradley Hand', 'Marker Felt', 'Comic Sans MS', cursive";
const TYPED = "'Courier New', Courier, monospace";
export const STAMP = "Impact, Haettenschweiler, 'Arial Narrow', sans-serif";

export type Pen = CanvasRenderingContext2D;

/** una scritta, stretta quanto basta per starci */
export function write(
  g: Pen,
  text: string,
  x: number,
  y: number,
  font: string,
  color: string,
  max: number,
) {
  g.font = font;
  g.fillStyle = color;
  g.fillText(text, x, y, max);
}

/** la carta, coi bordi scuriti e la puntina */
export function paper(g: Pen, w: number, h: number, color: string) {
  g.clearRect(0, 0, w, h);
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  const dirt = g.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.75);
  dirt.addColorStop(0, 'rgba(90,60,20,0)');
  dirt.addColorStop(1, 'rgba(90,60,20,0.4)');
  g.fillStyle = dirt;
  g.fillRect(0, 0, w, h);
}
export function pin(g: Pen, w: number) {
  g.fillStyle = '#8f1d14';
  g.beginPath();
  g.arc(w / 2, 13, 7, 0, 7);
  g.fill();
}

function drawBill(g: Pen, lobby: LobbyState) {
  const q = quotaOf(lobby.gang);
  const due = quotaDue(q, lobby.players.length);
  const left = Math.max(0, due - q.paid);
  const ink = '#2b2620';
  paper(g, W, H, '#d9cba4');
  pin(g, W);
  g.textAlign = 'center';
  const top = q.week >= QUOTAS.length - 1;
  write(g, L('QUOTA', 'QUOTA', 'CUOTA'), W / 2, 58, `38px ${STAMP}`, ink, W - 30);
  write(
    g,
    `${L('settimana', 'week', 'semana')} ${q.week + 1}${top ? L(' · il massimo', ' · the most', ' · el máximo') : ''}`,
    W / 2,
    82,
    `bold 19px ${TYPED}`,
    ink,
    W - 30,
  );
  write(g, `${due} lei`, W / 2, 134, `bold 42px ${HAND}`, '#1d3a7a', W - 24);
  g.textAlign = 'left';
  const row = (y: number, a: string, b: string, color: string) => {
    write(g, a, 20, y, `bold 21px ${TYPED}`, ink, 118);
    g.textAlign = 'right';
    write(g, b, W - 20, y, `bold 28px ${HAND}`, color, 100);
    g.textAlign = 'left';
  };
  row(178, L('versati', 'paid', 'pagados'), `${q.paid}`, '#1d3a7a');
  row(210, L('mancano', 'to go', 'faltan'), `${left}`, left ? '#a3231a' : '#2f6b2c');
  // le notti: una stecca per ognuna, barrate quelle passate
  write(g, L('notti', 'nights', 'noches'), 20, 252, `bold 21px ${TYPED}`, ink, 200);
  for (let i = 0; i < WEEK_NIGHTS; i++) {
    const x = 26 + i * 31;
    g.strokeStyle = 'rgba(43,38,32,0.75)';
    g.lineWidth = 2;
    g.strokeRect(x - 6, 266, 24, 26);
    if (i >= q.night) continue;
    g.strokeStyle = '#a3231a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x - 7 + (i % 3), 268);
    g.lineTo(x + 18, 290 - (i % 2) * 3);
    g.moveTo(x + 17, 267);
    g.lineTo(x - 5, 291);
    g.stroke();
  }
  g.textAlign = 'center';
  if (!left)
    write(g, L('A POSTO', 'ALL SQUARE', 'EN PAZ'), W / 2, 326, `26px ${STAMP}`, '#2f6b2c', W - 40);
  else if (q.night >= WEEK_NIGHTS)
    write(
      g,
      L('SI PAGA OGGI', 'PAY TODAY', 'SE PAGA HOY'),
      W / 2,
      326,
      `26px ${STAMP}`,
      '#a3231a',
      W - 40,
    );
}

function drawWarning(g: Pen) {
  paper(g, W, W, '#b8483a');
  pin(g, W);
  g.textAlign = 'center';
  const ink = '#1f0f0c';
  write(g, L('AVVISO', 'WARNING', 'AVISO'), W / 2, 92, `64px ${STAMP}`, ink, W - 30);
  write(
    g,
    L('Una è saltata.', 'You missed one.', 'Una fallida.'),
    W / 2,
    140,
    `bold 24px ${HAND}`,
    ink,
    W - 26,
  );
  write(
    g,
    L('Alla prossima', 'Miss another', 'A la próxima'),
    W / 2,
    180,
    `bold 24px ${HAND}`,
    ink,
    W - 26,
  );
  write(
    g,
    L('è finita. — T.', 'and it’s over. — T.', 'se acabó. — T.'),
    W / 2,
    216,
    `bold 24px ${HAND}`,
    ink,
    W - 26,
  );
}

/** un foglio attaccato al muro: col davanti verso +x, come i mobili */
export function sheet(w: number, h: number, k: number) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  const paint = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * k, h * k), paint);
  mesh.rotation.set(0, Math.PI / 2, 0);
  return { mesh, map, paint, pen: canvas.getContext('2d')! };
}

export function createQuotaSheet(scene: THREE.Scene, lit: () => boolean) {
  const bill = sheet(W, H, 0.0016);
  const warning = sheet(W, W, 0.0013);
  bill.mesh.rotation.x = 0.02;
  const wall = new THREE.Group();
  wall.add(bill.mesh, warning.mesh);
  scene.add(wall);
  onGarage(({ yaw }, level) => {
    // l'avviso accanto, dalla parte dove il muro è libero; nel box più in alto, se no lo copre la testa dello Zio Tolea
    warning.mesh.position.set(0.002, level === 1 ? 0.3 : 0.1, level === 3 ? 0.42 : -0.42);
    wall.position.copy(SPOT.quota);
    wall.rotation.y = yaw.quota;
  });
  let was = '';
  let shade = 0;
  return {
    sync(lobby: LobbyState) {
      const q = quotaOf(lobby.gang);
      const now = JSON.stringify([q, quotaDue(q, lobby.players.length), L('it', 'en', 'es')]);
      if (now === was) return;
      was = now;
      drawBill(bill.pen, lobby);
      drawWarning(warning.pen);
      bill.map.needsUpdate = warning.map.needsUpdate = true;
      warning.mesh.visible = !!q.warned;
    },
    update() {
      const k = lit() ? 0.8 : 0.16;
      if (k === shade) return;
      shade = k;
      for (const s of [bill, warning]) s.paint.color.setScalar(k);
    },
  };
}
