import * as THREE from 'three';
import {
  BALL_R,
  BILLIARD,
  BILLIARD_WIN,
  L,
  Rolling,
  aimLength,
  garageOf,
  newTable,
  type Ball,
  type GangState,
  type LobbyPlayer,
  type ServerMessage,
  type TableState,
} from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { NORTH } from '../world/garage/layout';
import type { Act, Device } from './device';

/** altezza del panno, col tappeto sotto */
const FELT = 0.03 + 0.84;
/** quanto ci mette la forza ad arrivare in cima tenendo premuto (s) */
const CHARGE = 1.3;
/** fin dove può andare la videocamera (dal centro del tavolo): oltre ci sono i muri e i mobili */
const ROOM = { x: [-2.6, 1.2], z: [-2.35, 2.4] } as const;

/** Il biliardo: le palle per tutti; con la stecca in mano la videocamera sta dietro la battente e si tira col mouse. */
export class Billiards implements Device {
  points: THREE.Vector3[] = [];
  private readonly root = new THREE.Group();
  private readonly balls = newTable().balls.map(
    (_, i) => assetMesh('palla-biliardo', { variant: i ? 'bianca' : 'battente' }).group,
  );
  private readonly cue = assetMesh('stecca').group;
  private readonly line = assetMesh('mira-biliardo').group;
  private readonly hud = document.createElement('div');
  private table: TableState = newTable();
  /** quello che si vede: fermo, o mentre rotola */
  private shown: Ball[] = this.table.balls;
  private roll: Rolling | null = null;
  private opened = false;
  private yaw = 0;
  private pitch = 0.4;
  /** 0–1 mentre si carica; null: mouse libero */
  private power: number | null = null;
  private selfId = '';
  private players: () => LobbyPlayer[] = () => [];
  private readonly eye = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private fresh = false;

  constructor(
    scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
    private readonly act: Act,
  ) {
    this.root.position.set(BILLIARD.x, FELT + BALL_R, BILLIARD.z);
    this.root.rotation.y = NORTH;
    this.root.visible = this.cue.visible = this.line.visible = false;
    this.root.add(...this.balls, this.cue, this.line);
    scene.add(this.root);
    this.hud.id = 'billiards';
    this.hud.className = 'hidden';
    document.body.appendChild(this.hud);
    addEventListener('mousemove', (e) => {
      if (!this.opened || this.power !== null) return;
      // più si guarda da vicino, più la mira è fine
      this.yaw -= e.movementX * 0.0016;
      this.pitch = Math.min(1.25, Math.max(0.16, this.pitch + e.movementY * 0.002));
    });
    addEventListener('mousedown', (e) => {
      if (e.button === 0 && this.mine) this.power = 0;
      if (e.button === 2) this.power = null;
    });
    addEventListener('mouseup', (e) => e.button === 0 && this.shoot());
    addEventListener('blur', () => (this.power = null));
  }

  attach(selfId: string, players: () => LobbyPlayer[]) {
    this.selfId = selfId;
    this.players = players;
  }

  sync(gang: GangState) {
    const on = garageOf(gang) === 3 && !!gang.luxury?.includes('biliardo');
    this.root.visible = on;
    const at = (x: number) => new THREE.Vector3(BILLIARD.x + x, FELT, BILLIARD.z);
    if (on !== !!this.points.length) this.points = on ? [at(-0.7), at(0), at(0.7)] : [];
    if (!on) this.close();
  }

  prompt() {
    return L('E · gioca a biliardo', 'E · play billiards', 'E · juega al billar');
  }
  use() {
    this.act({ do: 'cue' });
    return 'billiards' as const;
  }

  apply({ table, shot, from }: Extract<ServerMessage, { t: 'table' }>) {
    this.table = table;
    this.power = null;
    if (shot && from) {
      this.roll = new Rolling(from, shot);
      this.shown = this.roll.balls;
      sfx.ball(this.root.position.toArray(), 0.4 + shot.power * 0.6);
    } else if (!this.roll) this.shown = table.balls;
    this.write();
  }

  get isOpen() {
    return this.opened;
  }
  open() {
    this.opened = this.fresh = true;
    this.power = null;
    // si parte guardando la piramide
    const c = this.shown[0] ?? [0, 0.6];
    this.yaw = Math.atan2(c[0], c[1] + 0.64);
    this.hud.classList.remove('hidden');
    this.write();
  }
  close() {
    this.opened = false;
    this.power = null;
    this.cue.visible = this.line.visible = false;
    this.hud.classList.add('hidden');
  }

  /** tocca a me, e le palle sono ferme */
  private get mine() {
    const { turn } = this.table;
    return this.opened && !this.roll && (turn === null || turn === this.selfId || !this.waitFor);
  }
  /** chi si aspetta (il server passa oltre se se n'è andato: qui basta che sia ancora nella banda) */
  private get waitFor() {
    return this.players().find((p) => p.id === this.table.turn);
  }
  /** dove si tira: la videocamera sta dalla parte opposta */
  private get dir(): [number, number] {
    return [-Math.sin(this.yaw), -Math.cos(this.yaw)];
  }

  private shoot() {
    const { power } = this;
    this.power = null;
    if (power === null || power < 0.03 || !this.mine) return;
    const [dx, dz] = this.dir;
    this.act({ do: 'shot', dx, dz, power });
  }

  private write() {
    if (!this.opened) return;
    const { score, turn } = this.table;
    const esc = document.createElement('i');
    const name = (id: string) => {
      esc.textContent = this.players().find((p) => p.id === id)?.name ?? '…';
      return esc.innerHTML;
    };
    const rows = Object.entries(score)
      .map(
        ([id, n]) =>
          `<span class="${id === turn ? 'on' : ''}">${name(id)} <b>${n}/${BILLIARD_WIN}</b></span>`,
      )
      .join('');
    this.hud.innerHTML =
      `<div class="score">${rows}</div><div class="power"><i></i></div>` +
      `<small>${L(
        'Mouse: mira · tieni premuto e lascia: tira · E: posa la stecca',
        'Mouse: aim · hold and release: shoot · E: put the cue down',
        'Ratón: apunta · mantén y suelta: tira · E: deja el taco',
      )}</small>`;
  }

  /** ogni fotogramma, anche per chi guarda soltanto */
  update(dt: number) {
    if (!this.root.visible) return;
    if (this.roll) {
      const before = this.roll.balls.map((b) => b && ([...b] as [number, number]));
      const n = this.roll.potted.length;
      this.roll.advance(Math.min(dt, 0.1));
      const at = this.root.position.toArray();
      if (this.roll.knock > 0.08) sfx.ball(at, Math.min(1, this.roll.knock / 2.5));
      if (this.roll.potted.length > n) sfx.pocket(at);
      this.shown.forEach((b, i) => {
        const a = before[i];
        if (!a || !b) return;
        // rotola: gira attorno all'asse di traverso
        const [x, z] = [b[0] - a[0], b[1] - a[1]];
        const len = Math.hypot(x, z);
        if (len > 1e-6)
          this.balls[i]!.quaternion.premultiply(
            spin.setFromAxisAngle(axis.set(z / len, 0, -x / len), len / BALL_R),
          );
      });
      if (this.roll.still) {
        this.roll = null;
        this.shown = this.table.balls;
      }
    }
    this.balls.forEach((o, i) => {
      const b = this.shown[i];
      o.visible = !!b;
      if (b) o.position.set(b[0], 0, b[1]);
    });
    if (this.power !== null) this.power = Math.min(1, this.power + dt / CHARGE);
    const bar = this.hud.querySelector<HTMLElement>('.power i');
    if (bar) bar.style.width = `${(this.power ?? 0) * 100}%`;
  }

  /** dopo il giocatore: con la stecca in mano la videocamera è del biliardo */
  updateCamera(dt: number) {
    if (!this.opened) return;
    const { mine } = this;
    const c = this.shown[0];
    this.cue.visible = this.line.visible = mine && !!c;
    const [dx, dz] = this.dir;
    if (mine && c) {
      this.cue.position.set(
        c[0] - dx * (BALL_R + 0.02 + (this.power ?? 0) * 0.22),
        0.02,
        c[1] - dz * (BALL_R + 0.02 + (this.power ?? 0) * 0.22),
      );
      // il manico un po' alto, per passare sopra la sponda
      this.cue.rotation.set(-0.09, this.yaw, 0, 'YXZ');
      const len = aimLength(this.shown, dx, dz);
      this.line.position.set(c[0] + dx * BALL_R, -BALL_R + 0.004, c[1] + dz * BALL_R);
      this.line.rotation.y = this.yaw;
      this.line.scale.z = Math.max(0.01, len);
      const far = 0.55 + this.pitch * 0.65;
      eye.set(c[0] - dx * far, 0.12 + Math.sin(this.pitch) * 1.05, c[1] - dz * far);
      to.set(c[0] + dx * 0.35, 0, c[1] + dz * 0.35);
    } else {
      // mentre rotolano, o tira un altro: tutto il tavolo dall'alto
      eye.set(-dx * 0.9, 1.45, -dz * 1.5);
      to.set(0, 0, 0);
    }
    this.root.localToWorld(eye);
    this.root.localToWorld(to);
    eye.x = Math.min(BILLIARD.x + ROOM.x[1], Math.max(BILLIARD.x + ROOM.x[0], eye.x));
    eye.z = Math.min(BILLIARD.z + ROOM.z[1], Math.max(BILLIARD.z + ROOM.z[0], eye.z));
    const k = this.fresh ? 1 : 1 - Math.exp(-dt * (mine ? 14 : 5));
    this.fresh = false;
    this.camera.position.copy(this.eye.lerp(eye, k));
    this.camera.lookAt(this.look.lerp(to, k));
  }
}
const eye = new THREE.Vector3();
const to = new THREE.Vector3();
const axis = new THREE.Vector3();
const spin = new THREE.Quaternion();
