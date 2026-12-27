import * as THREE from 'three';
import {
  BALL_R,
  BILLIARD,
  L,
  POCKETS,
  Rolling,
  aim,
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
import { pad } from '../base/gamepad';
import type { PointLight } from '../render/lights';
import { toast } from '../ui/screens';
import { NORTH } from '../world/garage/layout';
import { BilliardsHud } from './billiardsHud';
import type { Act, Device } from './device';

/** altezza del panno, col tappeto sotto */
const FELT = 0.03 + 0.84;
/** il tubo della lampada: le catene arrivano al soffitto del capannone */
const LAMP = 3.4 - 0.965;
/** quanto si tira indietro il mouse per la forza massima (px) */
const PULL = 340;
/** sotto questa forza il colpo non parte */
const TOUCH = 0.03;
/** quanto ci mette la stecca ad arrivare sulla palla (s) */
const STRIKE = 0.13;
/** quanto ci mette una palla a cadere in buca, e poi a rotolare sulla mensola (s) */
const FALL = 0.32;
const SHELF = 0.7;
/** la mensola delle palle vinte: dove sta la prima (blender/biliardo: punto_mensola), e quanto distano */
const TRAY = { x: -0.511, y: 0.03 + 0.884 - FELT - BALL_R, z: -1.348, step: 0.073 };
/** ogni quanto si fa vedere agli altri dove si mira (s), e dopo quanto la stecca di un altro sparisce */
const TELL = 0.15;
const STALE = 4;
/** fin dove può andare la videocamera (dal centro del tavolo): oltre ci sono i muri e i mobili */
const ROOM = { x: [-2.05, 1.75], z: [-2.2, 2.55] } as const;

type Told = Extract<ServerMessage, { t: 'table' }>;
type Cue = Extract<ServerMessage, { t: 'cue' }>;
type P2 = [number, number];
/** una palla che cade: da dove, in quale buca, e da quanto */
interface Drop {
  i: number;
  from: P2;
  to: P2;
  t: number;
}

/**
 * Il biliardo: tavolo, palle e lampada li vedono tutti, anche la stecca di chi mira. Con la stecca in mano la
 * videocamera sta dietro la battente: il mouse mira, tenuto premuto e tirato indietro carica, lasciato tira.
 */
export class Billiards implements Device {
  points: THREE.Vector3[] = [];
  lights: PointLight[] = [];
  private readonly root = new THREE.Group();
  private readonly balls = newTable().balls.map(
    (_, i) =>
      assetMesh('palla-biliardo', { variant: i ? 'bianca' : 'battente', n: i, fine: true }).group,
  );
  private readonly cue = assetMesh('stecca', { fine: true }).group;
  private readonly lamp = assetMesh('lampada-biliardo');
  private readonly bulbs: PointLight[];
  /** la strada della battente, della palla presa, e della battente dopo; e dove sarà quando tocca */
  private readonly lines = [0, 1, 2].map(() => assetMesh('mira-biliardo', { fine: true }).group);
  private readonly ghost = assetMesh('mira-biliardo', { variant: 'cerchio', fine: true }).group;
  private readonly hud = new BilliardsHud();
  private table: TableState = newTable();
  /** i punti che si vedono: quelli del tiro in corso arrivano quando le palle si fermano */
  private score: Record<string, number> = {};
  private shown: Ball[] = this.table.balls;
  private told: Told | null = null;
  private roll: Rolling | null = null;
  /** la stecca sta andando sulla palla (s che mancano) */
  private strike = 0;
  private drops: Drop[] = [];
  /** le palle sulla mensola, in ordine, e da quanto ci sono */
  private tray: { i: number; t: number }[] = [];
  private opened = false;
  private above = false;
  private yaw = 0;
  private pitch = 0.4;
  /** 0–1 mentre si carica; null: si mira */
  private power: number | null = null;
  /** l'effetto: dove si prende la battente, in un cerchio di raggio 1 */
  private side = 0;
  private top = 0;
  private english = false;
  /** la stecca di un altro */
  private guest: (Cue & { age: number; yaw: number }) | null = null;
  private sent = { at: 0, key: '' };
  private again = 0;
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
    this.root.visible = false;
    // da sola nella scena: non fa ombra, se no le altre lampade del garage la stampano in mezzo al panno
    this.lamp.group.position.set(BILLIARD.x, LAMP, BILLIARD.z);
    this.lamp.group.rotation.y = NORTH;
    this.lamp.group.userData.backdrop = true;
    this.lamp.group.visible = false;
    this.root.add(...this.balls, this.cue, ...this.lines, this.ghost);
    scene.add(this.root, this.lamp.group);
    this.lamp.group.updateMatrixWorld();
    this.bulbs = this.lamp.lights.map((l) => ({
      pos: this.lamp.group.localToWorld(new THREE.Vector3(...l.pos)),
      col: new THREE.Vector3(...l.color).multiplyScalar(l.intensity),
      range: l.range,
    }));
    this.lie();
    addEventListener('mousemove', (e) => this.opened && this.steer(e));
    addEventListener('mousedown', (e) => {
      if (!this.opened) return;
      if (e.button === 0 && this.mine) this.power = 0;
      // il destro lascia perdere il tiro, se no sposta l'effetto
      if (e.button === 2) {
        if (this.power === null) this.english = true;
        else this.power = null;
      }
    });
    addEventListener('mouseup', (e) => {
      if (e.button === 0) this.shoot();
      if (e.button === 2) this.english = false;
    });
    addEventListener('blur', () => {
      this.power = null;
      this.english = false;
    });
    addEventListener('keydown', (e) => {
      if (!this.opened || e.repeat) return;
      if (e.code === 'Space') this.above = !this.above;
      if (e.code === 'KeyR') this.rerack();
    });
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
    if (!on) {
      this.lamp.group.visible = false;
      this.lights = [];
      this.close();
    }
  }

  prompt() {
    return L('E · gioca a biliardo', 'E · play billiards', 'E · juega al billar');
  }
  use() {
    this.act({ do: 'cue' });
    return 'billiards' as const;
  }

  apply(m: Told) {
    // un tiro nuovo mentre qui si guardava ancora l'altro: si salta alla fine
    if (this.told) this.settle();
    if (m.shot && m.from) {
      this.told = m;
      this.shown = m.from;
      this.strike = STRIKE;
      this.power = null;
      return;
    }
    this.table = m.table;
    this.settle();
  }

  /** dove sta mirando un altro */
  watch(m: Cue) {
    if (m.by === this.selfId) return;
    const yaw = Math.atan2(-m.dx, -m.dz);
    this.guest = { ...m, age: 0, yaw: this.guest?.by === m.by ? this.guest.yaw : yaw };
  }

  get isOpen() {
    return this.opened;
  }
  open() {
    this.opened = this.fresh = true;
    this.above = false;
    this.power = null;
    this.side = this.top = 0;
    // si parte guardando la piramide
    const c = this.shown[0] ?? [0, 0.6];
    this.yaw = Math.atan2(c[0], c[1] + 0.64);
    document.body.classList.add('billiards');
    this.hud.show(true);
    this.write();
  }
  close() {
    this.opened = this.english = false;
    this.power = null;
    document.body.classList.remove('billiards');
    this.hud.show(false);
  }

  private get busy() {
    return !!this.told;
  }
  /** tocca a me, e le palle sono ferme */
  private get mine() {
    const { turn } = this.table;
    return (
      this.opened && !this.busy && (turn === null || turn === this.selfId || !this.nameOf(turn))
    );
  }
  private nameOf(id: string) {
    return this.players().find((p) => p.id === id)?.name;
  }
  /** dove si tira: la videocamera sta dalla parte opposta */
  private get dir(): P2 {
    return [-Math.sin(this.yaw), -Math.cos(this.yaw)];
  }

  private steer({ movementX: x, movementY: y, shiftKey }: MouseEvent) {
    if (this.power !== null) this.pull(y / PULL);
    else if (this.english) this.spin(x * 0.009, -y * 0.009);
    else this.turn(-x * (shiftKey ? 0.00025 : 0.0016), y * 0.002);
  }
  private turn(yaw: number, pitch: number) {
    this.yaw += yaw;
    this.pitch = clamp(this.pitch + pitch, 0.13, 1.25);
  }
  private pull(by: number) {
    this.power = clamp((this.power ?? 0) + by, 0, 1);
  }
  private spin(side: number, top: number) {
    this.side += side;
    this.top += top;
    const off = Math.hypot(this.side, this.top);
    if (off <= 1) return;
    this.side /= off;
    this.top /= off;
  }

  private shoot() {
    const { power, side, top } = this;
    this.power = null;
    if (power === null || power < TOUCH || !this.mine) return;
    const [dx, dz] = this.dir;
    this.act({ do: 'shot', dx, dz, power, side, top });
    this.side = this.top = 0;
  }

  /** la piramide da capo: due colpetti, che non capiti per sbaglio */
  private rerack() {
    if (this.busy) return;
    if (this.again > 0) {
      this.again = 0;
      this.hud.hush(); // se il server dice di no, lo scrive lì
      return this.act({ do: 'rack' });
    }
    this.again = 2.5;
    this.hud.say(L('RIFARE LA PIRAMIDE?', 'RACK THEM AGAIN?', '¿REHACER EL TRIÁNGULO?'), {
      small: L('premi di nuovo R', 'press R again', 'pulsa R otra vez'),
    });
  }

  /** le palle si sono fermate (o si salta alla fine): valgono i punti e il turno del server */
  private settle() {
    const { told, roll } = this;
    this.told = this.roll = null;
    this.strike = 0;
    this.drops = [];
    if (told) this.table = told.table;
    this.shown = this.table.balls;
    this.score = { ...this.table.score };
    this.lie();
    this.write();
    if (told?.shot) this.announce(told, roll?.potted ?? []);
  }

  /** sulla mensola ci sono quelle che mancano dal panno: le nuove in fondo */
  private lie() {
    const gone = (i: number) => i > 0 && !this.table.balls[i];
    this.tray = this.tray.filter((b) => gone(b.i));
    this.table.balls.forEach((_, i) => {
      if (gone(i) && !this.tray.some((b) => b.i === i)) this.tray.push({ i, t: SHELF });
    });
  }

  private announce({ shot, won, table }: Told, potted: number[]) {
    const me = shot!.by === this.selfId;
    if (won) {
      const name = this.nameOf(won.id) ?? '…';
      const { n, shots } = won;
      const how = L(
        `${n} palle, ${shots} tiri`,
        `${n} balls, ${shots} shots`,
        `${n} bolas, ${shots} tiros`,
      );
      if (this.opened)
        this.hud.say(
          won.id === this.selfId
            ? L('HAI VINTO!', 'YOU WIN!', '¡HAS GANADO!')
            : L(`VINCE ${name}`, `${name} WINS`, `GANA ${name}`),
          { small: how, kind: 'good', secs: 5 },
        );
      else
        toast(
          L(
            `Biliardo: ha vinto ${name} (${how})`,
            `Billiards: ${name} wins (${how})`,
            `Billar: gana ${name} (${how})`,
          ),
        );
      return;
    }
    if (!this.opened) return;
    const next =
      table.turn === this.selfId
        ? me
          ? L('tiri ancora tu', 'you shoot again', 'tiras otra vez')
          : L('tocca a te', 'your turn', 'te toca')
        : L(
            `tocca a ${this.nameOf(table.turn ?? '') ?? '…'}`,
            `${this.nameOf(table.turn ?? '') ?? '…'}’s turn`,
            `le toca a ${this.nameOf(table.turn ?? '') ?? '…'}`,
          );
    if (potted.includes(0))
      return this.hud.say(L('BATTENTE IN BUCA', 'CUE BALL POTTED', 'BOLA ROJA DENTRO'), {
        small: next,
        kind: 'bad',
      });
    if (potted.length)
      return this.hud.say(
        potted.length > 1
          ? L(`${potted.length} IN BUCA!`, `${potted.length} POTTED!`, `¡${potted.length} DENTRO!`)
          : L('IN BUCA!', 'POTTED!', '¡DENTRO!'),
        { small: next, kind: 'good' },
      );
    // da soli non serve dire a chi tocca
    if (Object.keys(table.score).length > 1 && !(me && table.turn === this.selfId))
      this.hud.say(next.toUpperCase());
  }

  private write() {
    if (!this.opened) return;
    const { turn, shots } = this.table;
    const potted = this.roll && !this.roll.potted.includes(0) ? this.roll.potted.length : 0;
    const by = this.told?.shot?.by;
    this.hud.score(
      Object.entries(this.score).map(([id, n]) => ({
        name: this.nameOf(id) ?? '…',
        n: n + (id === by ? potted : 0),
        on: this.busy ? id === by : id === turn || (turn === null && id === this.selfId),
      })),
      shots + (this.told ? 1 : 0),
    );
  }

  /** ogni fotogramma, anche per chi guarda soltanto */
  update(dt: number, light: boolean) {
    if (!this.root.visible) return;
    this.lights = light ? this.bulbs : [];
    // dall'alto la lampada starebbe in mezzo
    this.lamp.group.visible = !(this.opened && this.above);
    this.lamp.tags['bulbi']!.visible = light;
    if (this.told && this.strike > 0) {
      this.strike -= dt;
      if (this.strike <= 0) this.start();
    } else if (this.roll) this.advance(Math.min(dt, 0.1));
    this.place(dt);
    this.again = Math.max(0, this.again - dt);
    if (this.opened) {
      this.stick(dt);
      this.tell(dt);
      const c = this.mine;
      this.hud.update(dt, { mine: c, power: this.power, side: this.side, top: this.top });
    }
    this.pose(dt);
  }

  private start() {
    const { shot, from } = this.told!;
    this.roll = new Rolling(from!, shot!);
    this.shown = this.roll.balls;
    sfx.cueHit(this.root.position.toArray(), shot!.power);
    this.write();
  }

  private advance(dt: number) {
    const roll = this.roll!;
    const before = roll.balls.map((b) => b && ([...b] as P2));
    const n = roll.potted.length;
    if (!roll.still) roll.advance(dt);
    const at = this.root.position.toArray();
    if (roll.knock > 0.06) sfx.ball(at, Math.min(1, 0.12 + roll.knock / 3));
    if (roll.thud > 0.15) sfx.cushion(at, Math.min(1, roll.thud / 3));
    for (const i of roll.potted.slice(n)) {
      const from = before[i] ?? [0, 0];
      const near = (p: { x: number; z: number }) => Math.hypot(p.x - from[0], p.z - from[1]);
      const p = POCKETS.reduce((a, b) => (near(b) < near(a) ? b : a));
      this.drops.push({ i, from, to: [p.x, p.z], t: 0 });
      sfx.pocket(at);
    }
    if (roll.potted.length > n) this.write();
    roll.balls.forEach((b, i) => {
      const a = before[i];
      if (!a || !b || (a[0] === b[0] && a[1] === b[1])) return;
      const q = this.balls[i]!.quaternion;
      // gira come dice la fisica: anche all'indietro, se la si è presa sotto
      const [x, z] = roll.spin[i]!;
      const len = Math.hypot(x, z);
      if (len > 1e-6)
        q.premultiply(turn.setFromAxisAngle(axis.set(z / len, 0, -x / len), (len * dt) / BALL_R));
      q.premultiply(turn.setFromAxisAngle(axis.set(0, 1, 0), (roll.twist[i]! * dt) / BALL_R));
    });
    if (roll.still && !this.drops.length) this.settle();
  }

  /** mette le palle: sul panno, mentre cadono, sulla mensola */
  private place(dt: number) {
    this.balls.forEach((o, i) => {
      const b = this.shown[i];
      o.visible = !!b;
      if (b) o.position.set(b[0], 0, b[1]);
    });
    for (const d of this.drops) {
      d.t += dt;
      const k = Math.min(1, d.t / FALL);
      const o = this.balls[d.i]!;
      o.visible = k < 1;
      const go = Math.min(1, k * 2.2);
      o.position.set(
        d.from[0] + (d.to[0] - d.from[0]) * go,
        -0.15 * k * k,
        d.from[1] + (d.to[1] - d.from[1]) * go,
      );
      if (k >= 1 && d.i) this.tray.push({ i: d.i, t: 0 });
    }
    this.drops = this.drops.filter((d) => d.t < FALL);
    this.tray.forEach((b, slot) => {
      const o = this.balls[b.i]!;
      const x = TRAY.x + slot * TRAY.step;
      // entra dal fondo e rotola fino all'ultima
      const from = -TRAY.x + 0.02;
      const was = Math.min(1, b.t / SHELF);
      b.t += dt;
      const k = Math.min(1, b.t / SHELF);
      const ease = (q: number) => 1 - (1 - q) ** 2;
      const moved = (x - from) * (ease(k) - ease(was));
      if (moved)
        o.quaternion.premultiply(turn.setFromAxisAngle(axis.set(0, 0, -1), moved / BALL_R));
      o.visible = true;
      o.position.set(from + (x - from) * ease(k), TRAY.y, TRAY.z);
    });
  }

  /** il controller: la levetta destra mira (e carica), la sinistra sposta l'effetto */
  private stick(dt: number) {
    const { look, move } = pad;
    if (this.power !== null) this.pull(look.y * dt * 0.9);
    else if (look.x || look.y) this.turn(-look.x * Math.abs(look.x) * dt * 1.3, look.y * dt * 0.8);
    if (move.x || move.y) this.spin(move.x * dt * 1.6, -move.y * dt * 1.6);
  }

  /** gli altri vedono la stecca: ogni volta che si sposta, e ogni tanto comunque */
  private tell(dt: number) {
    this.sent.at += dt;
    if (!this.mine || this.sent.at < TELL || Object.keys(this.score).length < 2) return;
    const [dx, dz] = this.dir;
    const pull = this.power ?? 0;
    const key = [dx.toFixed(3), dz.toFixed(3), pull.toFixed(2)].join();
    if (key === this.sent.key && this.sent.at < STALE / 2) return;
    this.sent = { at: 0, key };
    this.act({ do: 'aim', dx, dz, pull });
  }

  /** la stecca e la mira */
  private pose(dt: number) {
    const { mine, told, guest } = this;
    const c = this.shown[0];
    const aiming = mine && !!c;
    for (const o of [...this.lines, this.ghost]) o.visible = false;
    if (guest) {
      guest.age += dt;
      const to = Math.atan2(-guest.dx, -guest.dz);
      guest.yaw +=
        Math.atan2(Math.sin(to - guest.yaw), Math.cos(to - guest.yaw)) * (1 - Math.exp(-dt * 12));
      if (guest.age > STALE) this.guest = null;
    }
    const hold = (yaw: number, back: number, side = 0, top = 0) => {
      const [dx, dz] = [-Math.sin(yaw), -Math.cos(yaw)];
      const [off, d] = [side * BALL_R * 0.5, BALL_R + back];
      this.cue.position.set(
        c![0] - dx * d - dz * off,
        0.004 + top * BALL_R * 0.45,
        c![1] - dz * d + dx * off,
      );
      // il manico un po' alto, per passare sopra la sponda
      this.cue.rotation.set(-0.085, yaw, 0, 'YXZ');
    };
    if (told?.shot && this.strike > 0) {
      const { dx, dz, power, side, top } = told.shot;
      const k = this.strike / STRIKE;
      hold(Math.atan2(-dx, -dz), (0.02 + power * 0.24) * k * k, side, top);
    } else if (aiming) {
      // respira appena: è in mano a qualcuno
      const sway = this.power === null ? Math.sin(performance.now() / 420) * 0.004 : 0;
      hold(this.yaw, 0.02 + sway + (this.power ?? 0) * 0.24, this.side, this.top);
      this.guide();
    } else if (guest && c && !this.busy) hold(guest.yaw, 0.02 + guest.pull * 0.24);
    else {
      // appoggiata al tavolo
      this.cue.position.set(-0.66, 0.44, 0.93);
      this.cue.quaternion.setFromUnitVectors(axis.set(0, 0, 1), rest);
    }
  }

  private guide() {
    const [dx, dz] = this.dir;
    const c = this.shown[0]!;
    const a = aim(this.shown, dx, dz);
    if (!a) return;
    const y = -BALL_R + 0.012; // sopra ai bitorzoli del panno
    const line = (o: THREE.Group, x: number, z: number, d: P2, len: number) => {
      o.visible = len > 0.01;
      o.position.set(x, y, z);
      o.rotation.y = Math.atan2(-d[0], -d[1]);
      o.scale.z = Math.max(0.01, len);
    };
    const [road, hit, after] = this.lines as [THREE.Group, THREE.Group, THREE.Group];
    line(road, c[0] + dx * BALL_R, c[1] + dz * BALL_R, this.dir, a.length - 2 * BALL_R);
    this.ghost.visible = !a.lost;
    this.ghost.position.set(a.at[0], y, a.at[1]);
    const len = Math.hypot(a.next[0], a.next[1]);
    const next: P2 = len > 1e-6 ? [a.next[0] / len, a.next[1] / len] : [0, 0];
    if (a.ball !== null) {
      const b = this.shown[a.ball]!;
      const [px, pz] = a.push;
      line(hit, b[0] + px * BALL_R, b[1] + pz * BALL_R, a.push, 0.05 + 0.26 * a.full);
      line(after, a.at[0] + next[0] * BALL_R, a.at[1] + next[1] * BALL_R, next, 0.16 * len);
    } else if (!a.lost)
      line(after, a.at[0] + next[0] * BALL_R, a.at[1] + next[1] * BALL_R, next, 0.16);
  }

  /** dopo il giocatore: con la stecca in mano la videocamera è del biliardo */
  updateCamera(dt: number) {
    if (!this.opened) return;
    const c = this.shown[0];
    const [dx, dz] = this.dir;
    const low = this.mine || this.strike > 0;
    if (this.above) {
      eye.set(-0.3, 1.72, 0);
      to.set(0, 0, 0);
    } else if (low && c) {
      const back = (this.power ?? 0) * 0.08;
      const far = 0.5 + this.pitch * 0.62 + back;
      eye.set(c[0] - dx * far, 0.1 + Math.sin(this.pitch) * 1.05, c[1] - dz * far);
      to.set(c[0] + dx * 0.4, 0, c[1] + dz * 0.4);
    } else {
      // mentre rotolano, o tira un altro: tutto il tavolo, da dove si è tirato
      eye.set(-dx * 0.8, 1.15, -dz * 1.45);
      to.set(dx * 0.1, 0, dz * 0.15);
    }
    this.root.localToWorld(eye);
    this.root.localToWorld(to);
    eye.x = clamp(eye.x, BILLIARD.x + ROOM.x[0], BILLIARD.x + ROOM.x[1]);
    eye.z = clamp(eye.z, BILLIARD.z + ROOM.z[0], BILLIARD.z + ROOM.z[1]);
    const k = this.fresh ? 1 : 1 - Math.exp(-dt * (this.above ? 7 : low ? 14 : 2.6));
    this.fresh = false;
    this.camera.position.copy(this.eye.lerp(eye, k));
    this.camera.lookAt(this.look.lerp(to, k));
  }
}
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const eye = new THREE.Vector3();
const to = new THREE.Vector3();
const axis = new THREE.Vector3();
const turn = new THREE.Quaternion();
/** da che parte va il manico della stecca appoggiata al tavolo */
const rest = new THREE.Vector3(-0.2, -0.95, 0.12).normalize();
