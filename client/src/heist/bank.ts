import * as THREE from 'three';
import {
  BANK_OUT,
  CAM,
  DRILL_DOORS,
  PAGER,
  SHUT_DOORS,
  beamOn,
  camSees,
  camSwing,
  seenThrough,
  GAS,
  HEIST_HP,
  HEIST_HP_ARMATO,
  MOTO_LOADS,
  L,
  PHOTO_NAME,
  WHY_LINE,
  BANK_H,
  bankLocal,
  STEP_RUN,
  STEP_WALK,
  WHISTLE,
  bankSees,
  bankWorld,
  paneX,
  doorOf,
  doorsOf,
  freshHeist,
  heistTime,
  inBank,
  loadsOf,
  mulberry32,
  pick,
  type BankGate,
  type CoverKind,
  type DoorId,
  type GuardNet,
  type HeistAct,
  type HeistPhoto,
  type HeistPrep,
  type HeistState,
  type PlayerState,
  type ServerMessage,
  type ShotHit,
  type Vec3,
} from '@game/shared';
import { assetMesh } from '../assets';
import { inHand } from '../assets/gente';
import { sfx } from '../audio/sfx';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import type { createGunFx, Surface } from '../combat/gunfx';
import { CROUCHED, STANDING, placed, type ShotTarget } from '../combat/shooting';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';
import { createFeel } from './feel';
import { createGuardAnim, longGun, type GuardAnim } from './guardAnim';
import { createGuardTalk } from './guardTalk';
import { buildInterior, type BankInterior } from './interior';

// La banca di Navi viva (docs/colpo-banca.md): costruisce l'interno quando serve, ci mette le guardie che il server muove,
// e dice a chi gioca cosa può fare lì davanti. Nel colpo tutto; di giorno si entra da clienti e si fotografa.
// Le telecamere guardano ognuno per sé: chi si vede inquadrato lo dice al server.

/** di che cosa sono i mobili dietro cui ci si ripara: come suonano e cosa salta quando li si colpisce */
const MADE: Record<CoverKind, Surface> = {
  scrivania: 'legno',
  schedario: 'metallo',
  monitor: 'metallo',
  colonna: 'muro',
  moduli: 'legno',
  cassette: 'metallo',
  panche: 'legno',
  scaffali: 'metallo',
  banchi: 'legno',
  tavolo: 'legno',
  tavolino: 'legno',
  conta: 'legno',
  cassone: 'metallo',
  consulta: 'legno',
};
/** quanto è più grosso il tank */
const BIG = 1.12;
const AIM_COS = Math.cos((5 * Math.PI) / 180);
/** di giorno l'interno si costruisce quando si arriva qui vicino */
const NEAR = 45;
const FAR = 90;

interface Man {
  net: GuardNet;
  mesh: ReturnType<typeof assetMesh>;
  anim: GuardAnim;
  /** la visiera del tank finché ce l'ha */
  visor: THREE.Object3D | null;
  gun: THREE.Object3D;
  muzzle: THREE.Object3D;
  /** da dove saltano i bossoli, nel sistema dell'arma */
  window: THREE.Vector3;
  pos: THREE.Vector3;
  to: THREE.Vector3;
  yaw: number;
  /** dove punta (rad) */
  pitch: number;
  /** la botta che lo sposta un attimo (m) */
  shove: THREE.Vector3;
  /** strada fatta dall'ultimo passo che si è sentito */
  walked: number;
  /** si sta calando dal soffitto: a che altezza è, e quanto va veloce */
  drop: number;
  fallV: number;
}
/** una cosa che si può fare qui: si guarda, si preme o si tiene premuto E */
export interface BankJob {
  key: string;
  at: THREE.Vector3;
  reach: number;
  /** quanto bisogna guardarla dritta (coseno) */
  sharp?: number;
  text: string;
  /** 0: basta premere */
  time: number;
  sound?(): void;
  done(): void;
}
export interface BankMe {
  id: string;
  feet: THREE.Vector3;
  eye: THREE.Vector3;
  look: THREE.Vector3;
  crouching: boolean;
  gun: boolean;
  out: boolean;
  riding: boolean;
  /** ha in mano roba pesante (il samovar) */
  heavy: boolean;
  yaw: number;
  running: boolean;
  moving: boolean;
  /** il lavoro che sta facendo tenendo premuto E */
  doing: string | null;
}
export interface BankDeps {
  scene: THREE.Scene;
  phys: Physics;
  isDay: boolean;
  state: HeistState | undefined;
  prep(): HeistPrep | undefined;
  /** l'ora del server */
  now(): number;
  heightAt(x: number, z: number): number;
  others(): PlayerState[];
  car(): THREE.Vector3;
  /** in cinque: dove si carica l'oro sulla moto, e se è ferma */
  moto(): { at: THREE.Vector3; still: boolean } | null;
  /** il baule dell'auto: dove si guarda, se è aperto, e il gruppo (origine a terra) a cui si attacca la roba */
  trunk(): { at: THREE.Vector3; open: boolean; ground: THREE.Object3D; turn(): void };
  /** la garitta del ponte, di là */
  hut: THREE.Vector3;
  gunfx: ReturnType<typeof createGunFx>;
  blocked(a: THREE.Vector3, b: THREE.Vector3): boolean;
  /** quanta strada fa un raggio prima di un muro o di un mobile (m) */
  reach(from: THREE.Vector3, dir: THREE.Vector3, max: number): number;
  send(act: HeistAct): void;
  toast(text: string): void;
  glitch(k: number): void;
  teleport(x: number, y: number, z: number, yaw: number): void;
  refill(): void;
}

const yawOf = (dx: number, dz: number) => Math.atan2(-dx, -dz);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const UP = new THREE.Vector3(0, 1, 0);
const V = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);

export function createBank(d: BankDeps) {
  let h: HeistState | null = d.state ?? null;
  let inside: BankInterior | null = null;
  const men = new Map<string, Man>();
  const bodies = new Map<string, Ragdoll>();
  const pushes = new Map<string, THREE.Vector3>();
  /** le guardie chiuse nei sacchi */
  const sacks = new Map<string, THREE.Object3D>();
  const floorY = bankWorld({ x: 0, z: 0 })[1];
  /** l'oro caduto a terra, per posizione */
  const dropped = new Map<string, THREE.Object3D>();
  const camAware: number[] = [];
  /** quanto ogni telecamera ha capito di un corpo o di un sacco che inquadra (decide il server) */
  const camBody: number[] = [];
  /** il cercapersone che lampeggia accanto a chi è a terra */
  const pagers = new Map<string, THREE.Object3D>();
  let beamIn = 0;
  let camWorst = 0;
  let camAt: THREE.Vector3 | null = null;
  let aimIn = 0;
  let me: BankMe | null = null;
  let taught = false;
  const talk = createGuardTalk(d);
  const feel = d.isDay ? null : createFeel();
  /** chi ho colpito per ultimo, e quando: se cade, l'ho steso io */
  const struck = new Map<string, number>();
  const heads = new Map<string, boolean>();
  /** quello che si vede nel baule e addosso ai compagni */
  const boot = new THREE.Group();
  let bootLook = '';
  const packs = new Map<string, { look: string; obj: THREE.Group; pos: THREE.Vector3 }>();
  const gases: {
    at: THREE.Vector3;
    from: THREE.Vector3;
    t: number;
    can: THREE.Object3D;
    /** sbuffi già usciti, e fra quanto il prossimo */
    n: number;
    next: number;
  }[] = [];

  const mine = () => (h && me ? h.men[me.id] : undefined);
  const day = () => {
    const p = d.prep();
    return p ? freshHeist(p, true) : null;
  };
  const build = () => {
    if (inside || !h) return;
    inside = buildInterior(d.scene, d.phys, h.seed);
    inside.apply(h);
  };
  const clearMen = () => {
    for (const m of men.values()) d.scene.remove(m.mesh.group);
    men.clear();
    for (const b of bodies.values()) b.dispose();
    bodies.clear();
    for (const o of dropped.values()) d.scene.remove(o);
    dropped.clear();
    for (const o of sacks.values()) d.scene.remove(o);
    sacks.clear();
  };
  const drop = () => {
    inside?.dispose();
    inside = null;
    clearMen();
  };

  const look = (k: string, kind: GuardNet['kind']) => {
    const n = [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    return {
      id: `guardia-banca-${kind}`,
      rnd: () => mulberry32(n),
    };
  };
  const clang = (at: Vec3) => sfx.crash(at, 0.15);
  /** qualcosa che gli cade di mano, da dov'è adesso */
  const letGo = (o: THREE.Object3D, vel: THREE.Vector3) => {
    if (!o.parent) return;
    o.updateWorldMatrix(true, false);
    o.matrixWorld.decompose(o.position, o.quaternion, o.scale);
    o.removeFromParent();
    d.gunfx.toss(o, vel, clang);
  };
  /** su e un po' da una parte */
  const fling = (up: number) => new THREE.Vector3(Math.random() - 0.5, up, Math.random() - 0.5);
  const spawn = (net: GuardNet): Man => {
    const l = look(net.k, net.kind);
    const mesh = assetMesh(l.id, { rnd: l.rnd() });
    const tank = net.kind === 'tank';
    const gun = assetMesh(
      tank ? 'mitragliatrice-tank' : longGun(net.kind) ? 'mitraglietta9' : 'pistola9',
    );
    if (tank) mesh.group.scale.setScalar(BIG);
    const visor = tank && !net.bare ? assetMesh('visiera-tank').group : null;
    if (visor) mesh.tags['testa']!.add(visor);
    // la canna lungo il braccio
    gun.group.rotation.set(-Math.PI / 2, 0, 0);
    inHand(mesh.tags, gun.group, [0, 0, 0]);
    const muzzle = new THREE.Object3D();
    if (gun.anchors['bocca']) muzzle.position.copy(gun.anchors['bocca']);
    gun.group.add(muzzle);
    const at = V(bankWorld({ x: net.x, z: net.z }));
    mesh.group.position.copy(at);
    d.scene.add(mesh.group);
    const man: Man = {
      net,
      mesh,
      visor,
      anim: createGuardAnim({
        tags: mesh.tags,
        kind: net.kind,
        gun,
        onBreak(p) {
          d.gunfx.burst(p, 'scudo');
          // quello che resta gli cade davanti ai piedi
          const o = assetMesh('scudo-antisommossa', { variant: 'rotto' }).group;
          o.position.copy(p);
          d.gunfx.toss(o, fling(1.2), clang);
        },
        onBare() {
          if (!man.visor) return;
          d.gunfx.burst(
            man.visor.getWorldPosition(new THREE.Vector3()).setY(man.pos.y + 1.75),
            'corazza',
          );
          letGo(man.visor, fling(3.4));
          man.visor = null;
        },
        onSpin: () => sfx.spin(man.pos.toArray() as Vec3, 1),
      }),
      gun: gun.group,
      muzzle,
      window: gun.anchors['finestra'] ?? new THREE.Vector3(),
      pos: at,
      to: at.clone(),
      yaw: net.yaw,
      pitch: 0,
      shove: new THREE.Vector3(),
      walked: 0,
      drop: fromAbove(net) ? BANK_H - 1.6 : 0,
      fallV: 0,
    };
    return man;
  };
  /** è appena comparso sotto una grata aperta da poco: si è calato da lì */
  const fromAbove = (n: GuardNet) =>
    !!inside?.holes.some(
      (o) =>
        o.vent &&
        d.now() - Math.max(o.warn, h?.breaches[inside!.holes.indexOf(o)] ?? 0) < 5000 &&
        Math.hypot(o.b.x - n.x, o.b.z - n.z) < 1.3,
    );
  const kinds = new Map<string, GuardNet['kind']>();
  /** a terra: dal modello al ragdoll, con la spinta del colpo */
  const fall = (k: string, f: { at: Vec3; yaw: number }) => {
    if (bodies.has(k)) return;
    const m = men.get(k);
    const l = look(k, m?.net.kind ?? kinds.get(k) ?? 'giovane');
    if (m) {
      // l'arma, lo scudo e la visiera cadono per conto loro
      const away = (pushes.get(k)?.clone() ?? new THREE.Vector3()).clampLength(0, 2).setY(1.4);
      if (m.gun.visible) letGo(m.gun, away.clone());
      const shield = m.anim.dropShield();
      if (shield) letGo(shield, away.clone());
      if (m.visor) letGo(m.visor, away.clone().setY(2.6));
      if (m.net.kind === 'tank' && me) feel?.quake(1 - m.pos.distanceTo(me.feet) / 14);
      d.scene.remove(m.mesh.group);
      men.delete(k);
    }
    bodies.set(
      k,
      createRagdoll(
        d.phys,
        d.scene,
        m ? m.pos.clone() : V(f.at),
        m?.yaw ?? f.yaw,
        { id: l.id, person: '', rnd: l.rnd(), scale: l.id.endsWith('-tank') ? BIG : undefined },
        pushes.get(k) ?? new THREE.Vector3(0, 1, 0),
        undefined,
        // ci si cammina attraverso: in un corridoio pieno di caduti non si resta incastrati
        true,
      ),
    );
  };
  /** il corpo sparisce lì dove si era fermato, e resta il sacco */
  const sack = (k: string, f: { at: Vec3; yaw: number }) => {
    if (sacks.has(k)) return;
    const o = assetMesh('sacco-cadavere').group;
    const body = bodies.get(k);
    // dove dice il server: lì lo cercano anche guardie e telecamere
    o.position.set(f.at[0], floorY, f.at[2]);
    o.rotation.y = f.yaw;
    d.scene.add(o);
    sacks.set(k, o);
    body?.dispose();
    bodies.delete(k);
    sfx.tape(o.position.toArray() as Vec3);
  };
  /** i sacchi si spostano: in spalla e nei cassoni non si vedono, posati stanno dove li hanno lasciati */
  const placeSacks = (was: HeistState | null) => {
    for (const [k, o] of sacks) {
      const f = h?.fallen[k];
      if (!f) continue;
      o.visible = !f.by && f.hid === undefined;
      if (was?.fallen[k]?.by && !f.by) {
        o.position.set(f.at[0], floorY, f.at[2]);
        sfx.thud(o.position.toArray() as Vec3, 0.4);
      }
    }
  };
  /** dov'è una guardia a terra, corpo o sacco */
  const lies = (k: string) => {
    const by = h?.fallen[k]?.by;
    if (by) {
      const o = by === me?.id ? null : d.others().find((q) => q.id === by);
      return o ? V(o.pos).setY(o.pos[1] + 1) : (me?.feet.clone().setY(me.feet.y + 1) ?? null);
    }
    return (
      bodies.get(k)?.torso.clone() ??
      sacks
        .get(k)
        ?.position.clone()
        .setY(floorY + 0.25)
    );
  };
  /** il trapano sdraiato: a terra, nel baule, sulla schiena */
  const drillLying = (k = 1) => {
    const g = new THREE.Group();
    const m = assetMesh('trapano-caveau').group;
    // le gambe del treppiede di lato: poggia sul motore
    m.rotation.x = Math.PI / 2;
    m.position.set(-0.3, 0.4, -0.6);
    g.add(m);
    g.scale.setScalar(k);
    return g;
  };
  /** il baule: il trapano, le scatole, i borsoni caricati */
  const syncBoot = () => {
    if (!h || d.isDay) return;
    const ground = d.trunk().ground;
    if (boot.parent !== ground) ground.add(boot);
    const bags = Math.min(4, Math.ceil(h.car / 4));
    const key = [h.tool === 'auto', bags, h.stock.ammo > 0, h.stock.medkits > 0].join();
    if (key === bootLook) return;
    bootLook = key;
    boot.clear();
    const put = (o: THREE.Object3D, x: number, y: number, z: number, yaw = 0) => {
      o.position.set(x, y, z);
      o.rotation.y = yaw;
      boot.add(o);
    };
    if (h.tool === 'auto') put(drillLying(0.52), -1.58, 0.34, 0.06);
    if (h.stock.ammo) put(assetMesh('munizioni9').group, -1.8, 0.34, -0.52, 0.2);
    if (h.stock.medkits) {
      const m = assetMesh('medicazione').group;
      put(m, -1.8, 0.45, 0.6, Math.PI);
    }
    for (let i = 0; i < bags; i++) {
      const b = assetMesh('borsone', { variant: 'pieno' }).group;
      put(b, -1.47 - (i % 2) * 0.03, 0.34 + (i >> 1) * 0.24, i % 2 ? 0.42 : -0.42);
    }
  };
  /** il borsone o il trapano sulla schiena dei compagni: si vede chi ha cosa */
  const drawPacks = (dt: number) => {
    const seen = new Set<string>();
    for (const o of d.others()) {
      const m = h?.men[o.id];
      const look =
        !m || m.down || o.arrested || o.hidden
          ? ''
          : m.body
            ? 'sacco'
            : m.tool
              ? 'trapano'
              : m.bag
                ? 'borsone'
                : '';
      if (!look || o.id === me?.id) continue;
      seen.add(o.id);
      let p = packs.get(o.id);
      if (p?.look !== look) {
        if (p) d.scene.remove(p.obj);
        const obj = new THREE.Group();
        const x =
          look === 'trapano'
            ? drillLying(0.7)
            : look === 'sacco'
              ? assetMesh('sacco-cadavere').group
              : assetMesh('borsone', { variant: 'pieno' }).group;
        if (look === 'trapano') x.position.set(0, 0.75, 0.3);
        // il sacco di traverso sulle spalle
        else if (look === 'sacco') x.position.set(0, 1.35, 0.1);
        else {
          x.position.set(0, 0.72, 0.36);
          x.rotation.set(0, Math.PI / 2, 0);
        }
        obj.add(x);
        d.scene.add(obj);
        packs.set(o.id, (p = { look, obj, pos: V(o.pos) }));
      }
      p.pos.distanceTo(V(o.pos)) > 3
        ? p.pos.set(...o.pos)
        : p.pos.lerp(V(o.pos), Math.min(1, dt * 11));
      p.obj.position.copy(p.pos);
      p.obj.rotation.y = o.yaw;
    }
    for (const [k, p] of packs)
      if (!seen.has(k)) {
        d.scene.remove(p.obj);
        packs.delete(k);
      }
  };
  /** le bombolette in volo e il fumo che si allarga */
  const drawGas = (dt: number) => {
    let inIt = false;
    for (let i = gases.length - 1; i >= 0; i--) {
      const g = gases[i]!;
      const was = g.t;
      g.t += dt;
      const fly = Math.min(1, g.t / 1.1);
      g.can.position
        .lerpVectors(g.from, g.at, fly)
        .setY(THREE.MathUtils.lerp(g.from.y, g.at.y, fly) + Math.sin(fly * Math.PI) * 1.1);
      if (fly < 1) g.can.rotation.set(g.t * 9, 0, g.t * 7);
      if (was < 1.1 && fly >= 1) sfx.crash(g.at.toArray() as Vec3, 0.1);
      const life = g.t - 1.4;
      if (life > 0 && was - 1.4 <= 0) sfx.hiss(g.at.toArray() as Vec3, GAS.ms / 1000);
      const end = GAS.ms / 1000;
      const k = Math.max(0, Math.min(1, life / 1.4, (end - life) / 1.2));
      // il fumo copre giusto il cerchio che fa male (GAS.r): sbuffi larghi a girasole, dal basso fino agli occhi.
      // Smette di uscire un po' prima, così finisce quando finisce il gas
      g.next -= dt;
      if (life > 0 && life < end - 1.1 && g.next <= 0) {
        g.next = 0.07;
        const i = g.n++;
        const far = Math.sqrt(((i * 7) % 24) / 24) * (GAS.r - 0.6) * Math.max(0.2, k);
        const a = i * 2.4;
        d.gunfx.smoke.puff(
          new THREE.Vector3(
            g.at.x + Math.cos(a) * far,
            g.at.y + 0.3 + (i % 4) * 0.42,
            g.at.z + Math.sin(a) * far,
          ),
          {
            from: 0.9,
            to: 2,
            life: 2.4,
            vel: new THREE.Vector3(Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15),
            color: [0.8, 0.82, 0.72],
            thick: 0.62,
            whole: 0.75,
            lift: 0,
            floor: g.at.y,
            flat: 0.8,
            must: true,
          },
        );
      }
      if (
        k > 0.3 &&
        me &&
        Math.hypot(me.feet.x - g.at.x, me.feet.z - g.at.z) < GAS.r &&
        inBank(me.feet.toArray())
      )
        inIt = true;
      if (life < end) continue;
      d.scene.remove(g.can);
      gases.splice(i, 1);
    }
    feel?.choke(inIt && !me?.out, dt);
  };
  const syncDrops = () => {
    if (!h) return;
    const seen = new Set<string>();
    for (const x of h.drops) {
      const k = x.pos.map((v) => v.toFixed(1)).join();
      seen.add(k);
      if (dropped.has(k)) continue;
      const g = new THREE.Group();
      if (x.n) g.add(assetMesh('borsone', { variant: 'pieno' }).group);
      if (x.tool) {
        const s = drillLying();
        s.position.set(0.5, 0, 0);
        g.add(s);
      }
      g.position.set(...x.pos);
      d.scene.add(g);
      dropped.set(k, g);
    }
    for (const [k, o] of dropped)
      if (!seen.has(k)) {
        d.scene.remove(o);
        dropped.delete(k);
      }
  };
  let lastTip: ReturnType<BankInterior['drillTip']> = null;
  /** quello che si rompe o cede, da vedere: telecamere, porta forata dal trapano, trapano che si inceppa */
  const sparksOf = (was: HeistState, next: HeistState) => {
    if (!inside) return;
    for (const i of next.camsBroken) {
      const s = inside.cams[i]?.s;
      if (!s || was.camsBroken.includes(i)) continue;
      const out = new THREE.Vector3(Math.cos(s.yaw), 0, -Math.sin(s.yaw));
      d.gunfx.sparks(V(bankWorld(s)).addScaledVector(out, 0.25), out, 14, { smoke: 4, dark: true });
    }
    // la porta che cede si porta via anche il trapano: vale l'ultimo posto dove stava
    const tip = (lastTip = inside.drillTip() ?? lastTip);
    if (!tip) return;
    if (next.drill?.jam && !was.drill?.jam)
      d.gunfx.sparks(tip.at, tip.out, 18, { smoke: 7, dark: true });
    // la porta cede: la serratura sputa scintille e fumo
    if (was.drill && !next.drill && next.open.includes(was.drill.door))
      d.gunfx.sparks(tip.at, tip.out, 26, { smoke: 9 });
  };
  /** quello che è cambiato, detto in una riga */
  const news = (was: HeistState, next: HeistState) => {
    if (next.loud) return;
    for (const k of Object.keys(next.pagers))
      if (!was.pagers[k])
        d.toast(
          next.answered < PAGER.max
            ? L(
                `Fra poco le suona il cercapersone: tieni E lì accanto per rispondere (${next.answered + 1} di ${PAGER.max}).`,
                `Their pager is about to ring: hold E next to them to answer (${next.answered + 1} of ${PAGER.max}).`,
                `Pronto le sonará el busca: mantén E a su lado para contestar (${next.answered + 1} de ${PAGER.max}).`,
              )
            : L(
                'Il quarto cercapersone: la centrale non ci crede più. L’allarme sta per partire!',
                'The fourth pager: control won’t buy it anymore. The alarm is about to go off!',
                'El cuarto busca: la central ya no se lo cree. ¡La alarma está a punto de saltar!',
              ),
        );
    if (next.answered > was.answered)
      d.toast(
        next.answered < PAGER.max
          ? L(
              `«Tutto a posto.» La centrale ci ha creduto. Risposte rimaste: ${PAGER.max - next.answered}.`,
              `“All clear.” Control bought it. Answers left: ${PAGER.max - next.answered}.`,
              `«Todo en orden.» La central se lo ha creído. Respuestas que quedan: ${PAGER.max - next.answered}.`,
            )
          : L(
              '«Tutto a posto…» Hanno esitato. Un’altra guardia a terra, e suona tutto.',
              '“All clear…” They hesitated. One more guard down and the alarm goes off.',
              '«Todo en orden…» Han dudado. Un guardia más en el suelo y salta la alarma.',
            ),
      );
    if (next.wary > was.wary)
      d.toast(
        L(
          'Hanno trovato qualcosa che non torna: adesso stanno tutte più attente.',
          'They found something odd: they’re all more alert now.',
          'Han encontrado algo raro: ahora están todos más atentos.',
        ),
      );
    for (const i of next.panes)
      if (!was.panes.includes(i) && inside) {
        const p = inside.plan;
        const at = { x: paneX(p, i), y: 1.745, z: p.doors.find((q) => q.id === 'bancone')!.z };
        sfx.shatter(bankWorld(at), 0.9);
        d.gunfx.glass(V(bankWorld(at)), 1.88, 0.99);
      }
    if (next.camsBroken.length > was.camsBroken.length)
      d.toast(
        L(
          'Telecamera rotta: all’operatore va via lo schermo, e manderà qualcuno a vedere.',
          'Camera broken: the operator’s screen goes black, and they’ll send someone to look.',
          'Cámara rota: al operador se le va la imagen y mandará a alguien a mirar.',
        ),
      );
    if (was.camsOff && !next.camsOff)
      d.toast(
        L(
          'Le telecamere sono ripartite!',
          'The cameras are back on!',
          '¡Las cámaras vuelven a funcionar!',
        ),
      );
    if (next.card && !was.card)
      d.toast(
        L(
          'Avete la tessera del cancello.',
          'You have the gate card.',
          'Tenéis la tarjeta de la reja.',
        ),
      );
    if (next.notes.length > was.notes.length && !next.code)
      d.toast(
        L(
          'Mezzo codice: manca l’altro biglietto.',
          'Half the code: one more note to find.',
          'Medio código: falta la otra nota.',
        ),
      );
    next.levers.forEach((t, i) => {
      if (!!t !== !!was.levers[i] && inside) sfx.lever(bankWorld(inside.plan.leve[i]!));
    });
    if (next.beamsOff && !was.beamsOff)
      d.toast(L('I raggi sono spenti.', 'The beams are off.', 'Los rayos están apagados.'));
    else if (next.levers.some((t, i) => t && !was.levers[i]))
      d.toast(
        L(
          'Leva giù. L’altra entro 45 secondi, o risale.',
          'Lever down. The other one within 45 seconds, or it springs back.',
          'Palanca bajada. La otra en 45 segundos, o vuelve a subir.',
        ),
      );
    if (next.boxes.length > was.boxes.length)
      d.toast(
        next.bonus > was.bonus
          ? L(
              'C’era dell’oro: è un bonus, non occupa il borsone.',
              'There was gold in it: a bonus, it takes no room in your bag.',
              'Había oro: es un extra, no ocupa sitio en la bolsa.',
            )
          : L('Vuota: solo carte.', 'Empty: just papers.', 'Vacía: solo papeles.'),
      );
    if (next.event && next.event.what !== was.event?.what) {
      const what = next.event.what;
      if (what === 'telefono')
        d.toast(
          L(
            'Squilla un telefono negli uffici: se nessuno alza, verranno a vedere.',
            'A phone is ringing in the offices: if nobody picks up, they’ll come and check.',
            'Suena un teléfono en las oficinas: si nadie lo coge, vendrán a mirar.',
          ),
        );
      else if (what === 'ronda')
        d.toast(
          L(
            'La ronda: un milite entra dalla porta davanti. Nascondetevi finché non se ne va.',
            'The patrol: an officer is coming in through the front. Hide until they leave.',
            'La ronda: un miliciano entra por la puerta principal. Escondeos hasta que se vaya.',
          ),
        );
      else {
        sfx.lever(bankWorld({ x: 0, y: 2, z: 0 }));
        d.toast(
          L(
            'È andata via la luce! Telecamere cieche per quaranta secondi: adesso.',
            'The power is out! Cameras blind for forty seconds: now’s the time.',
            '¡Se ha ido la luz! Cámaras ciegas durante cuarenta segundos: ahora.',
          ),
        );
      }
    }
    if (was.event?.what === 'buio' && !next.event)
      d.toast(L('È tornata la luce.', 'The power is back.', 'Ha vuelto la luz.'));
  };
  const set = (next: HeistState) => {
    const was = h;
    if (inside && inside.seed !== next.seed) drop();
    h = next;
    if (!d.isDay) build();
    inside?.apply(next);
    if (inside) for (const [k, f] of Object.entries(next.fallen)) f.sack ? sack(k, f) : fall(k, f);
    // portati via dalla milizia: il pavimento si libera
    for (const [k, b] of bodies)
      if (!next.fallen[k]) {
        b.dispose();
        bodies.delete(k);
      }
    syncDrops();
    placeSacks(was);
    if (d.isDay || !was) return;
    sparksOf(was, next);
    news(was, next);
    for (const [k, t] of struck)
      if (next.fallen[k] && !was.fallen[k] && performance.now() - t < 700)
        feel?.hit(heads.get(k) ? 'testa' : 'corpo', true);

    if (next.loud && !was.loud) {
      sfx.siren(bankWorld({ x: 0, y: 3, z: 0 }));
      d.glitch(0.7);
      d.toast(
        `${next.why ? pick(WHY_LINE[next.why]) : ''}. ${L('L’allarme è partito!', 'The alarm is off!', '¡Ha saltado la alarma!')}`,
      );
    }
    if (next.alarmOff && !was.alarmOff)
      d.toast(
        L(
          'Allarme staccato: niente sirena, e la teca si può rompere.',
          'Alarm disconnected: no siren, and the case can be broken.',
          'Alarma desconectada: sin sirena, y ya se puede romper la vitrina.',
        ),
      );
    if (next.camsOff && !was.camsOff)
      d.toast(L('Telecamere spente.', 'Cameras off.', 'Cámaras apagadas.'));
    if (next.keys && !was.keys)
      d.toast(
        L(
          'Avete le chiavi della banca.',
          'You have the bank keys.',
          'Tenéis las llaves del banco.',
        ),
      );
    if (next.code && !was.code)
      d.toast(
        L(
          'Avete il codice del caveau.',
          'You have the vault code.',
          'Tenéis el código de la cámara acorazada.',
        ),
      );
    if (next.drill?.jam && !was.drill?.jam)
      d.toast(
        L('Il trapano si è inceppato!', 'The drill has jammed!', '¡El taladro se ha atascado!'),
      );
    // (l'auto distrutta per strada ha il suo avviso: escape.ts)
    if (!next.car && was.car && next.chase?.car !== 0 && next.chase?.old === was.chase?.old)
      d.toast(
        L(
          'L’auto è finita nel lago. Il bottino è sulla riva, dalla parte del quartiere: raccoglietelo.',
          'The car is in the lake. The loot is on the shore, on the neighbourhood side: pick it up.',
          'El coche ha acabado en el lago. El botín está en la orilla, del lado del barrio: recogedlo.',
        ),
      );
    if (next.bridge && !was.bridge)
      d.toast(
        L(
          'Il guardiano sta alzando il ponte! Saltatelo, oppure riabbassatelo dalla garitta.',
          'The keeper is raising the bridge! Jump it, or lower it again from the hut.',
          '¡El guarda está subiendo el puente! Saltadlo, o volved a bajarlo desde la garita.',
        ),
      );
    if (!next.bridge && was.bridge)
      d.toast(L('Il ponte scende.', 'The bridge is coming down.', 'El puente baja.'));
  };
  if (h) {
    build();
    for (const [k, f] of Object.entries(h.fallen)) f.sack ? sack(k, f) : fall(k, f);
    placeSacks(null);
    syncDrops();
  }

  // ---- di che cosa è fatto un punto della banca: lo chiedono gli spari
  d.gunfx.surface = (at) => {
    if (!inside || !inBank(at.toArray())) return null;
    const p = inside.plan;
    const [x, y, z] = bankLocal(at.toArray());
    if (y < 0.03) return 'muro';
    for (const c of p.covers)
      if (Math.abs(x - c.x) < c.hx + 0.08 && Math.abs(z - c.z) < c.hz + 0.08 && y < c.h + 0.1)
        return MADE[c.kind];
    for (const o of p.doors) {
      const [along, off] = o.axis === 'x' ? [x - o.x, z - o.z] : [z - o.z, x - o.x];
      if (Math.abs(along) > o.w / 2 + 0.05 || Math.abs(off) > 0.3 || y > o.h) continue;
      if (o.id === 'bancone') return y > 1.25 ? 'vetro' : 'legno';
      return o.id === 'cancello' || o.id === 'blindata' || o.id === 'caveau' ? 'metallo' : 'legno';
    }
    return 'muro';
  };

  // ---- entrare e uscire: la porta fa lo stacco fra fuori e sotto la mappa ----
  const goIn = (g: BankGate) => {
    if (!h) return;
    build();
    const p = inside!.plan;
    const o = doorOf(p, g);
    const r = p.rooms.find((x) => x.id === o.a)!;
    const nx = o.axis === 'z' ? Math.sign((r.x0 + r.x1) / 2 - o.x) : 0,
      nz = o.axis === 'x' ? Math.sign((r.z0 + r.z1) / 2 - o.z) : 0;
    const w = bankWorld({ x: o.x + nx * 1.3, z: o.z + nz * 1.3 });
    sfx.doorOpen();
    d.glitch(0.45);
    d.teleport(w[0], w[1] + 0.02, w[2], yawOf(nx, nz));
    if (d.isDay && !taught) {
      taught = true;
      d.toast(
        L(
          'La banca, da clienti. Guarda quello che serve e tieni premuto E per fotografarlo; dietro gli sportelli non si può stare.',
          'The bank, as customers. Look at what you need and hold E to photograph it; you can’t be behind the counters.',
          'El banco, como clientes. Mira lo que haga falta y mantén E para fotografiarlo; detrás de las ventanillas no se puede estar.',
        ),
      );
    }
  };
  const goOut = (g: BankGate) => {
    const o = BANK_OUT[g];
    const z = o.z + o.nz * 1.6;
    sfx.doorOpen();
    d.glitch(0.45);
    // davanti si esce sul piano del portico, dietro sulla soglia (blender/banca-navi)
    const step = g === 'strada' ? 0.5 : 0.2;
    d.teleport(o.x, d.heightAt(o.x, z) + step, z, yawOf(0, o.nz));
  };

  /** quello che si può fare adesso, qui intorno */
  function jobs(): BankJob[] {
    const out: BankJob[] = [];
    if (!me || me.riding || me.out) return out;
    const isIn = inBank(me.feet.toArray());
    const add = (j: Omit<BankJob, 'reach'> & { reach?: number }) => out.push({ reach: 2.2, ...j });
    // da fuori
    if (!isIn) {
      for (const g of ['strada', 'retro'] as const) {
        const o = BANK_OUT[g];
        const at = new THREE.Vector3(o.x, d.heightAt(o.x, o.z) + 1.3, o.z);
        // l'uscita sul retro si fotografa anche da qualche metro
        if (me.feet.distanceTo(at) > (d.isDay && g === 'retro' ? 10 : 4)) continue;
        const key = `banca:${g}`;
        if (d.isDay) {
          if (g === 'strada' && (h ?? day()))
            add({
              key,
              at,
              reach: 2.8,
              time: 0,
              text: L('E · entra in banca', 'E · go into the bank', 'E · entra en el banco'),
              done: () => goIn(g),
            });
          // solo da dietro: di fianco c'è lo spigolo della banca
          else if (g === 'retro' && me.feet.z < o.z) photo(add, 'retro', at);
          continue;
        }
        if (!h) {
          add({
            key,
            at,
            reach: 2.8,
            time: 0,
            text: L(
              'La banca di notte è chiusa: per il colpo c’è la lavagna in garage',
              'The bank is closed at night: for the heist there’s the board in the garage',
              'El banco cierra de noche: para el golpe está la pizarra del garaje',
            ),
            done: () => {},
          });
          continue;
        }
        if (h.open.includes(g))
          add({
            key,
            at,
            reach: 2.8,
            time: 0,
            text: L('E · entra', 'E · go in', 'E · entra'),
            done: () => goIn(g),
          });
        else lock(add, g, at, 2.8);
      }
      if (h && !d.isDay) {
        const m = mine();
        const { at: boot, open: up, ground } = d.trunk();
        if (!m) return out;
        // con le mani piene (il samovar) E lo lascia cadere nel baule: qui niente altro
        const open = up && !me.heavy && me.feet.distanceTo(boot) < 3.2;
        const side = new THREE.Vector3(0, 0, 1).transformDirection(ground.matrixWorld);
        const spot = (z: number, y = 0) =>
          boot
            .clone()
            .addScaledVector(side, z)
            .setY(boot.y + y - 0.25);
        // si chiude dallo sportello alzato: sul fondo ci sono già la roba da prendere e il bottino da caricare
        if (open)
          add({
            key: 'baule:chiudi',
            at: ground.localToWorld(new THREE.Vector3(-1.9, 1.85, 0)),
            reach: 3,
            sharp: 0.8,
            time: 0,
            text: L('E · chiudi il baule', 'E · close the boot', 'E · cierra el maletero'),
            done: () => d.trunk().turn(),
          });
        if (open && h.tool === 'auto')
          add({
            key: 'attrezzo',
            at: spot(0.1),
            reach: 3,
            sharp: 0.75,
            time: 0.8,
            text:
              L(
                'TIENI E · prendi il trapano',
                'HOLD E · take the drill',
                'MANTÉN E · coge el taladro',
              ) + best('forte'),
            done: () => {
              sfx.heave();
              d.send({ a: 'tool' });
            },
          });
        if (open && h.stock.ammo)
          add({
            key: 'baule:colpi',
            at: spot(-0.55),
            reach: 3,
            sharp: 0.8,
            time: 0,
            text: L(
              `E · munizioni (${h.stock.ammo})`,
              `E · ammo (${h.stock.ammo})`,
              `E · munición (${h.stock.ammo})`,
            ),
            done: () => {
              d.send({ a: 'stock', what: 'ammo' });
              d.refill();
            },
          });
        if (open && h.stock.medkits && m.hp < (m.role === 'armato' ? HEIST_HP_ARMATO : HEIST_HP))
          add({
            key: 'baule:cura',
            at: spot(0.6),
            reach: 3,
            sharp: 0.8,
            time: heistTime('medkit', m.role),
            text: L(
              `TIENI E · medicati (${h.stock.medkits})`,
              `HOLD E · patch yourself up (${h.stock.medkits})`,
              `MANTÉN E · cúrate (${h.stock.medkits})`,
            ),
            sound: () => sfx.tape(),
            done: () => d.send({ a: 'stock', what: 'medkits' }),
          });
        if (m.bag && open)
          add({
            key: 'carica',
            at: spot(0, 0.1),
            reach: 3,
            sharp: 0.75,
            time: 1,
            text: L(
              'TIENI E · carica il bottino in auto',
              'HOLD E · load the loot into the car',
              'MANTÉN E · carga el botín en el coche',
            ),
            done: () => {
              d.send({ a: 'load' });
              sfx.stash();
            },
          });
        const moto = m.bag && h.moto !== undefined && !me.heavy ? d.moto() : null;
        if (moto?.still)
          add({
            key: 'moto',
            at: moto.at,
            reach: 2.6,
            sharp: 0.7,
            time: h.moto! < MOTO_LOADS ? 1 : 0,
            text:
              h.moto! < MOTO_LOADS
                ? L(
                    `TIENI E · carica il bottino nel sidecar (${h.moto} di ${MOTO_LOADS})`,
                    `HOLD E · load the loot into the sidecar (${h.moto} of ${MOTO_LOADS})`,
                    `MANTÉN E · carga el botín en el sidecar (${h.moto} de ${MOTO_LOADS})`,
                  )
                : L('Il sidecar è pieno', 'The sidecar is full', 'El sidecar está lleno'),
            done: () => {
              if (h!.moto! >= MOTO_LOADS) return;
              d.send({ a: 'load', on: 'moto' });
              sfx.stash();
            },
          });
        if (h.bridge)
          add({
            key: 'ponte',
            at: d.hut,
            reach: 3.5,
            sharp: 0.3,
            time: heistTime('bridge', m?.role),
            text: L(
              'TIENI E · riabbassa il ponte',
              'HOLD E · lower the bridge again',
              'MANTÉN E · vuelve a bajar el puente',
            ),
            sound: () => sfx.crank(),
            done: () => d.send({ a: 'bridge' }),
          });
        common(add);
      }
      return out;
    }
    if (!h || !inside) return out;
    const p = inside.plan;
    const at = (s: { x: number; y?: number; z: number }, dy = 0) =>
      V(bankWorld(s)).setY(-30 + (s.y ?? 0) + dy);
    for (const g of ['strada', 'retro'] as const) {
      const o = doorOf(p, g);
      const pt = at(o, 1.2);
      if (h.open.includes(g) || d.isDay)
        add({
          key: `esci:${g}`,
          at: pt,
          time: 0,
          text: L('E · esci', 'E · go out', 'E · sal'),
          done: () => goOut(g),
        });
      else
        add({
          key: `esci:${g}`,
          at: pt,
          time: 1.6,
          text: L(
            'TIENI E · tira i catenacci da dentro',
            'HOLD E · draw the bolts from inside',
            'MANTÉN E · descorre los cerrojos desde dentro',
          ),
          done: () => d.send({ a: 'open', d: g, how: 'scasso' }),
        });
    }
    if (d.isDay) {
      // quello che sta sul muro si guarda da un palmo più avanti: dal di qua del muro giusto
      const fore = (s: { x: number; z: number; yaw: number }) => ({
        x: s.x + Math.cos(s.yaw) * 0.4,
        z: s.z - Math.sin(s.yaw) * 0.4,
      });
      p.telecamere.forEach((s) => photo(add, 'telecamere', at(s), fore(s)));
      for (const m of men.values()) photo(add, 'guardie', m.pos.clone().setY(m.pos.y + 1.3));
      photo(add, 'quadro', at(p.quadro), fore(p.quadro));
      const c = doorOf(p, 'caveau');
      photo(
        add,
        'caveau',
        at({ x: c.x + Math.cos(c.yaw) * 0.6, z: c.z - Math.sin(c.yaw) * 0.6 }, 1.4),
      );
      const r = doorOf(p, 'retro');
      photo(
        add,
        'retro',
        at({ x: r.x + Math.cos(r.yaw) * 0.4, z: r.z - Math.sin(r.yaw) * 0.4 }, 1.6),
      );
      return out;
    }
    const m = mine();
    if (!m) return out;
    const role = m.role;
    for (const id of ['banco', 'cancello'] as const)
      if (!h.open.includes(id)) doorsOf(p, id).forEach((o, i) => lock(add, id, at(o, 1.2), 2.2, i));
    if (!h.loud)
      for (const id of SHUT_DOORS) {
        if (!h.open.includes(id)) continue;
        const o = doorOf(p, id);
        const shut = h.shut.includes(id);
        // aperta, l'anta sta di lato: si guarda lo stipite
        const side = shut ? 0 : -o.w / 2;
        add({
          key: `accosta:${id}:${shut}`,
          at: at(o.axis === 'x' ? { x: o.x + side, z: o.z } : { x: o.x, z: o.z + side }, 1.2),
          sharp: 0.9,
          time: id === 'blindata' ? 0.8 : 0,
          text: shut
            ? L('E · riapri la porta', 'E · open the door again', 'E · vuelve a abrir la puerta')
            : L(
                'E · accosta la porta, così non la vedono',
                'E · pull the door to, so they don’t see it',
                'E · entorna la puerta, así no la ven',
              ),
          done: () => {
            sfx.doorOpen(bankWorld({ x: o.x, y: 1.2, z: o.z }));
            d.send({ a: 'shut', d: id });
          },
        });
      }
    if (!h.card && !h.open.includes('cancello'))
      add({
        key: 'tessera',
        at: at(p.tessera),
        time: 0,
        text: L(
          'E · prendi la tessera del cancello',
          'E · take the gate card',
          'E · coge la tarjeta de la reja',
        ),
        done: () => {
          sfx.pickup();
          d.send({ a: 'card' });
        },
      });
    if (h.event?.what === 'telefono')
      add({
        key: 'telefono',
        at: at(p.telefono, 0.1),
        time: 1.5,
        text: L(
          'TIENI E · rispondi al telefono',
          'HOLD E · answer the phone',
          'MANTÉN E · contesta al teléfono',
        ),
        done: () => d.send({ a: 'phone' }),
      });
    if (!h.beamsOff)
      p.leve.forEach((s, i) => {
        if (!h!.levers[i])
          add({
            key: `leva:${i}`,
            at: at(s),
            time: heistTime('lever', role),
            text: L(
              'TIENI E · tira giù la leva dei raggi',
              'HOLD E · pull the beam lever down',
              'MANTÉN E · baja la palanca de los rayos',
            ),
            done: () => d.send({ a: 'lever', i }),
          });
      });
    p.cassette.forEach((s, i) => {
      if (!h!.boxes.includes(i))
        add({
          key: `cassetta:${i}`,
          at: at(s),
          sharp: 0.92,
          time: heistTime('box', role),
          text:
            L(
              'TIENI E · forza la cassetta',
              'HOLD E · force the deposit box',
              'MANTÉN E · fuerza la caja de seguridad',
            ) + best('scassinatore'),
          sound: () => sfx.crank(),
          done: () => d.send({ a: 'box', i }),
        });
    });
    if (m.body) {
      p.cassoni.forEach((s, i) => {
        const full = Object.values(h!.fallen).some((f) => f.hid === i);
        add({
          key: `cassone:${i}`,
          at: at(s, 0.7),
          reach: 2.6,
          time: full ? 0 : 1.4,
          text: full
            ? L(
                'Questo cassone è già pieno',
                'This chest is already full',
                'Este arcón ya está lleno',
              )
            : L(
                'TIENI E · chiudi il sacco nel cassone',
                'HOLD E · hide the bag in the chest',
                'MANTÉN E · mete la bolsa en el arcón',
              ),
          done: () => {
            if (full) return;
            sfx.stash();
            d.send({ a: 'lay', i });
          },
        });
      });
      // posarlo: guardando per terra, dove si è
      add({
        key: 'posa',
        at: me.feet.clone().add(new THREE.Vector3(me.look.x, 0, me.look.z).setLength(1.2)),
        reach: 3,
        sharp: 0.35,
        time: 0,
        text: L('E · posa il sacco', 'E · put the bag down', 'E · deja la bolsa'),
        done: () => d.send({ a: 'lay' }),
      });
    }
    if (!h.camsOff && !h.loud)
      add({
        key: 'cams',
        at: at(p.monitor, 0.3),
        reach: 2.4,
        time: heistTime('cams', role),
        text:
          L(
            'TIENI E · spegni le telecamere',
            'HOLD E · switch off the cameras',
            'MANTÉN E · apaga las cámaras',
          ) + best('hacker'),
        sound: () => sfx.ui(),
        done: () => d.send({ a: 'cams' }),
      });
    if (!h.alarmOff && !h.loud)
      add({
        key: 'allarme',
        at: at(p.quadro),
        time: heistTime('alarm', role),
        text:
          L(
            'TIENI E · stacca l’allarme',
            'HOLD E · disconnect the alarm',
            'MANTÉN E · desconecta la alarma',
          ) +
          (role === 'hacker'
            ? ''
            : L(
                ' (piano: puoi sbagliare filo)',
                ' (slow: you might cut the wrong wire)',
                ' (con calma: puedes cortar el cable que no es)',
              )) +
          best('hacker'),
        done: () => d.send({ a: 'alarm' }),
      });
    if (!h.keys)
      add({
        key: 'chiavi',
        at: at(p.chiavi),
        time: 0,
        text: L('E · prendi le chiavi', 'E · take the keys', 'E · coge las llaves'),
        done: () => {
          sfx.pickup();
          d.send({ a: 'keys' });
        },
      });
    if (!h.code)
      p.note.forEach((s, i) => {
        if (!h!.notes.includes(i))
          add({
            key: `nota:${i}`,
            at: at(s),
            time: 0,
            text: L(
              'E · prendi il mezzo biglietto col codice',
              'E · take the half note with the code',
              'E · coge la media nota con el código',
            ),
            done: () => {
              sfx.map(true);
              d.send({ a: 'code' });
            },
          });
      });
    // il trapano: si monta sulla porta corazzata, poi si smonta e si porta al caveau
    const next = DRILL_DOORS.find((x) => !h!.open.includes(x));
    if (next) {
      const pt = at(p.trapani[next], 1.1);
      if (h.drill?.jam || (!h.drill && m.tool))
        add({
          key: 'trapano',
          at: pt,
          reach: 2.5,
          time: heistTime('drill', role),
          text:
            (h.drill
              ? L(
                  'TIENI E · sblocca il trapano',
                  'HOLD E · unjam the drill',
                  'MANTÉN E · desatasca el taladro',
                )
              : L(
                  'TIENI E · monta il trapano',
                  'HOLD E · set up the drill',
                  'MANTÉN E · monta el taladro',
                )) + best('scassinatore'),
          sound: () => sfx.crank(),
          done: () => d.send({ a: 'drill' }),
        });
      else if (!h.drill && (h.tool === 'auto' || h.tool === 'preso'))
        add({
          key: 'trapano:manca',
          at: at(doorOf(p, next), 1.3),
          time: 0,
          text:
            h.tool === 'auto'
              ? L(
                  'Qui ci vuole il trapano: è nel baule dell’auto',
                  'You need the drill here: it’s in the boot of the car',
                  'Aquí hace falta el taladro: está en el maletero del coche',
                )
              : L(
                  'Qui ci vuole il trapano: ce l’ha un compagno',
                  'You need the drill here: a friend has it',
                  'Aquí hace falta el taladro: lo lleva alguien de la banda',
                ),
          done: () => {},
        });
      if (!h.drill && (h.tool === 'blindata' || h.tool === 'caveau'))
        add({
          key: 'smonta',
          at: at(p.trapani[h.tool], 1),
          reach: 2.5,
          time: 2,
          text:
            L(
              'TIENI E · smonta il trapano e prendilo',
              'HOLD E · take the drill down and carry it',
              'MANTÉN E · desmonta el taladro y cógelo',
            ) + best('forte'),
          sound: () => sfx.crank(),
          done: () => d.send({ a: 'tool' }),
        });
    }
    if (next && h.open.includes('blindata')) {
      if (!h.loud && !h.bolts)
        add(
          h.code
            ? {
                key: 'codice',
                at: at(p.tastierino),
                time: heistTime('codice', role),
                text: L(
                  'TIENI E · batti il codice (rientra metà dei perni)',
                  'HOLD E · type in the code (half the bolts slide back)',
                  'MANTÉN E · teclea el código (entran la mitad de los pernos)',
                ),
                sound: () => sfx.ui(),
                done: () => d.send({ a: 'open', d: 'caveau', how: 'codice' }),
              }
            : {
                key: 'hack',
                at: at(p.tastierino),
                time: heistTime('hack', role),
                text:
                  L(
                    'TIENI E · ricava il codice dal tastierino',
                    'HOLD E · work out the code from the keypad',
                    'MANTÉN E · saca el código del teclado',
                  ) + best('hacker'),
                sound: () => sfx.ui(),
                done: () => d.send({ a: 'code' }),
              },
        );
    }
    if (!next) {
      const room = loadsOf(role) - m.bag;
      h.piles.forEach((n, i) => {
        if (n)
          add({
            key: `oro:${i}`,
            at: at(p.piles[i]!, 0.7),
            time: room > 0 ? heistTime('gold', role) : 0,
            text:
              room > 0
                ? L(
                    `TIENI E · riempi il borsone (${m.bag}/${loadsOf(role)})`,
                    `HOLD E · fill your bag (${m.bag}/${loadsOf(role)})`,
                    `MANTÉN E · llena la bolsa (${m.bag}/${loadsOf(role)})`,
                  )
                : L(
                    'Il borsone è pieno: portalo in auto',
                    'Your bag is full: take it to the car',
                    'La bolsa está llena: llévala al coche',
                  ),
            sound: () => sfx.clunk(null, 0.5),
            done: () => {
              if (room > 0) d.send({ a: 'gold', i });
            },
          });
      });
      if (!h.glass)
        add({
          key: 'teca',
          at: at(p.teca, 1.3),
          time: heistTime('glass', role),
          text:
            L(
              'TIENI E · rompi la teca del samovar',
              'HOLD E · smash the samovar case',
              'MANTÉN E · rompe la vitrina del samovar',
            ) +
            (h.alarmOff || h.loud
              ? ''
              : L(' (ha l’allarme!)', ' (it’s alarmed!)', ' (¡tiene alarma!)')),
          done: () => {
            sfx.shatter(bankWorld({ ...p.teca, y: 1.3 }), 1);
            d.send({ a: 'glass' });
          },
        });
    }
    const full = role === 'armato' ? HEIST_HP_ARMATO : HEIST_HP;
    p.medicazioni.forEach((s, i) => {
      if (h!.medkits.includes(i) && m.hp < full)
        add({
          key: `cura:${i}`,
          at: at(s),
          time: heistTime('medkit', role),
          text: L('TIENI E · medicati', 'HOLD E · patch yourself up', 'MANTÉN E · cúrate'),
          sound: () => sfx.tape(),
          done: () => d.send({ a: 'medkit', i }),
        });
    });
    add({
      key: 'munizioni',
      at: at(p.munizioni),
      time: 0,
      text: L('E · prendi le munizioni', 'E · take the ammo', 'E · coge la munición'),
      done: () => d.refill(),
    });
    // le guardie: solo da dietro (puntate, non si arrendono: chiamano)
    if (!h.loud)
      for (const g of men.values()) {
        const dx = me.feet.x - g.pos.x,
          dz = me.feet.z - g.pos.z;
        if (Math.hypot(dx, dz) > 1.9) continue;
        const behind = Math.cos(wrap(yawOf(dx, dz) - g.yaw)) < 0.2;
        if (g.net.mode !== 'preso' && !behind) continue;
        add({
          key: `ko:${g.net.k}`,
          at: g.pos.clone().setY(g.pos.y + 1.2),
          time: heistTime('ko', role),
          text: L(
            'TIENI E · mettila a dormire',
            'HOLD E · put them to sleep',
            'MANTÉN E · déjalo dormido',
          ),
          done: () => {
            sfx.thud(g.pos.toArray() as Vec3, 0.5);
            d.send({ a: 'ko', k: g.net.k });
          },
        });
      }
    common(add);
    return out;
  }
  type Add = (j: Omit<BankJob, 'reach'> & { reach?: number }) => void;
  const best = (role: string) => {
    const m = mine();
    return m && m.role === role ? ' ★' : '';
  };
  /** una porta chiusa: con le chiavi, scassinata, o a spallate (il Forte, o tutti quando non c'è più da stare zitti) */
  function lock(add: Add, id: DoorId, at: THREE.Vector3, reach: number, n = 0) {
    const role = mine()?.role;
    const card = id === 'cancello';
    const how = (card ? h!.card : h!.keys)
      ? 'chiave'
      : role === 'scassinatore'
        ? 'scasso'
        : role === 'forte' || h!.loud
          ? 'forza'
          : 'scasso';
    const name =
      id === 'banco'
        ? L('la porta di servizio', 'the staff door', 'la puerta de servicio')
        : card
          ? L('il cancello', 'the gate', 'la reja')
          : L('la porta', 'the door', 'la puerta');
    add({
      key: `porta:${id}:${n}:${how}`,
      at,
      reach,
      time: heistTime(how, role),
      text:
        how === 'chiave'
          ? card
            ? L(
                `TIENI E · apri ${name} con la tessera`,
                `HOLD E · open ${name} with the card`,
                `MANTÉN E · abre ${name} con la tarjeta`,
              )
            : L(
                `TIENI E · apri ${name} con le chiavi`,
                `HOLD E · open ${name} with the keys`,
                `MANTÉN E · abre ${name} con las llaves`,
              )
          : how === 'scasso'
            ? L(
                `TIENI E · scassina ${name}`,
                `HOLD E · pick ${name}`,
                `MANTÉN E · fuerza la cerradura de ${name}`,
              ) + best('scassinatore')
            : L(
                `TIENI E · sfonda ${name} (fa rumore)`,
                `HOLD E · break ${name} (noisy)`,
                `MANTÉN E · revienta ${name} (hace ruido)`,
              ) + best('forte'),
      sound: how === 'forza' ? () => sfx.thud(at.toArray() as Vec3, 0.5) : undefined,
      done: () => d.send({ a: 'open', d: id, how }),
    });
  }
  /** dentro e fuori: rialzare un compagno, raccogliere l'oro caduto */
  function common(add: Add) {
    const m = mine();
    if (!h || !m) return;
    for (const o of d.others()) {
      if (o.id === me!.id || !h.men[o.id]?.down) continue;
      add({
        key: `rialza:${o.id}`,
        at: V(o.pos).setY(o.pos[1] + 0.4),
        reach: 2.8,
        sharp: 0.5,
        time: heistTime('revive', m.role),
        text: L(
          `TIENI E · rialza ${o.name}`,
          `HOLD E · get ${o.name} back up`,
          `MANTÉN E · levanta a ${o.name}`,
        ),
        sound: () => sfx.tape(),
        done: () => d.send({ a: 'revive', id: o.id }),
      });
    }
    // il cercapersone prima di tutto il resto
    for (const [k, t] of Object.entries(h.pagers)) {
      const at = lies(k);
      if (!at || t - d.now() > PAGER.ms) continue;
      add({
        key: `cerca:${k}`,
        at: at.setY(at.y + 0.1),
        reach: 2.8,
        sharp: 0.6,
        time: heistTime('pager', m.role),
        text:
          L(
            'TIENI E · rispondi al cercapersone',
            'HOLD E · answer the pager',
            'MANTÉN E · contesta al busca',
          ) +
          ` (${Math.min(h.answered + 1, PAGER.max + 1)}/${PAGER.max})` +
          best('hacker'),
        done: () => d.send({ a: 'pager', k, at: lies(k)?.toArray() as Vec3 }),
      });
    }
    if (!h.loud && !m.body && !m.tool)
      for (const [k, o] of sacks) {
        const f = h.fallen[k];
        if (!f || f.by || f.hid !== undefined || h.pagers[k]) continue;
        add({
          key: `spalla:${k}`,
          at: o.position.clone().setY(floorY + 0.25),
          reach: 2.6,
          time: 0.9,
          text:
            L(
              'TIENI E · carica il sacco in spalla',
              'HOLD E · carry the bag',
              'MANTÉN E · échate la bolsa al hombro',
            ) + best('forte'),
          sound: () => sfx.heave(),
          done: () => d.send({ a: 'carry', k }),
        });
      }
    // con l'allarme partito non serve più nasconderli
    if (m.sacks > 0 && !h.loud)
      for (const [k, b] of bodies)
        if (!h.pagers[k])
          add({
            key: `sacco:${k}`,
            at: b.torso.clone(),
            reach: 2.6,
            time: heistTime('sack', m.role),
            text:
              L(
                'TIENI E · chiudilo in un sacco',
                'HOLD E · put them in a body bag',
                'MANTÉN E · mételo en una bolsa',
              ) + ` (${m.sacks})`,
            sound: () => sfx.tape(),
            done: () => d.send({ a: 'sack', k, at: lies(k)?.toArray() as Vec3 }),
          });
    h.drops.forEach((x, i) =>
      add({
        key: `terra:${i}`,
        at: V(x.pos).setY(x.pos[1] + 0.3),
        reach: 2.6,
        time: 0,
        text: x.tool
          ? L('E · raccogli il trapano', 'E · pick up the drill', 'E · recoge el taladro')
          : L(
              'E · raccogli il bottino caduto',
              'E · pick up the dropped loot',
              'E · recoge el botín caído',
            ),
        done: () => {
          sfx.pickup();
          d.send({ a: 'drop', i });
        },
      }),
    );
  }
  /** di giorno: la foto per la lavagna */
  function photo(add: Add, what: HeistPhoto, at: THREE.Vector3, seen?: { x: number; z: number }) {
    const p = d.prep();
    if (!p || p.photos.includes(what) || !me) return;
    if (inBank(at.toArray())) {
      if (!inside || !h) return;
      const [ax, , az] = bankLocal(me.feet.toArray()),
        [bx, , bz] = bankLocal(at.toArray());
      if (!bankSees(inside.plan, seenThrough(h), { x: ax, z: az }, seen ?? { x: bx, z: bz }, 1.6))
        return;
    }
    add({
      key: `foto:${what}`,
      at,
      reach: 12,
      // le guardie camminano: basta tenerle più o meno in mezzo
      sharp: what === 'guardie' ? 0.95 : 0.985,
      time: 1.4,
      text: L(
        `TIENI E · fotografa ${pick(PHOTO_NAME[what])}`,
        `HOLD E · photograph ${pick(PHOTO_NAME[what])}`,
        `MANTÉN E · fotografía ${pick(PHOTO_NAME[what])}`,
      ),
      done: () => {
        d.glitch(0.3);
        sfx.camera();
        d.send({ a: 'photo', what });
      },
    });
  }

  /** la campana (fitta appena scatta l'allarme, poi ogni tanto) e il trapano che lavora */
  let rung = 0;
  let nextBell = 0;
  let nextDrill = 0;
  let nextSpark = 0;
  let nextRing = 0;
  let nextPhone = 0;
  const noises = (dt: number) => {
    if (!h || !inside || d.isDay) return;
    if (h.loud && (nextBell -= dt) <= 0) {
      nextBell = ++rung < 8 ? 1.55 : 9;
      sfx.bell(bankWorld({ x: 0, y: 3, z: 0 }));
    }
    if ((nextRing -= dt) <= 0) {
      nextRing = 1.5;
      for (const [k, t] of Object.entries(h.pagers)) {
        const at = t - d.now() < PAGER.ms && lies(k);
        if (at) sfx.pager(at.toArray() as Vec3);
      }
    }
    if (h.event?.what === 'telefono' && (nextPhone -= dt) <= 0) {
      nextPhone = 3;
      sfx.phone(bankWorld(inside.plan.telefono));
    }
    // la punta che morde: scintille a sprazzi e un filo di fumo; inceppato, solo il motore che frigge
    if (h.drill && (nextSpark -= dt) <= 0) {
      const tip = (lastTip = inside.drillTip());
      const { jam } = h.drill;
      nextSpark = jam ? 0.5 : 0.09 + Math.random() * 0.16;
      if (tip && jam) d.gunfx.sparks(tip.at, tip.out, 0, { smoke: 1, dark: true });
      else if (tip) d.gunfx.sparks(tip.at, tip.out, 3, { smoke: Math.random() < 0.35 ? 1 : 0 });
    }
    if (h.drill && !h.drill.jam && (nextDrill -= dt) <= 0) {
      nextDrill = 1.1;
      sfx.vaultDrill(bankWorld({ ...inside.plan.trapani[h.drill.door], y: 1.1 }));
    }
  };

  let current: BankJob | null = null;
  const to = new THREE.Vector3();
  const choose = () => {
    let score = 0;
    current = null;
    if (!me) return;
    for (const j of jobs()) {
      to.copy(j.at).sub(me.eye);
      const far = to.length();
      if (far > j.reach + 0.9 || (j.reach < 5 && me.feet.distanceTo(j.at) > j.reach + 1.2))
        continue;
      const c = to.divideScalar(Math.max(0.01, far)).dot(me.look);
      if (c < (j.sharp ?? 0.86)) continue;
      // la foto prima di «esci»: sul retro stanno nello stesso punto
      const s = c + 0.15 / (1 + far) + (j.key.startsWith('foto:') ? 0.25 : 0);
      if (s <= score) continue;
      score = s;
      current = j;
    }
  };

  // ---- guardie e telecamere ----
  /** la botta di un colpo: da che parte arriva (dir) e dove entra (at), visti da lui */
  function jolt(m: Man, dir: THREE.Vector3, at: THREE.Vector3, head: boolean, stop: boolean) {
    const side = at.clone().sub(m.pos).applyAxisAngle(UP, -m.yaw).x / 0.27;
    m.anim.struck(
      dir.clone().applyAxisAngle(UP, -m.yaw),
      THREE.MathUtils.clamp(side, -1, 1),
      head,
      stop,
    );
    const k = m.net.kind === 'tank' ? 0.2 : stop ? 0.5 : 1;
    m.shove
      .addScaledVector(dir, 0.07 * k)
      .setY(0)
      .clampLength(0, 0.16);
  }
  function drawMan(m: Man, dt: number) {
    to.copy(m.pos);
    m.pos.lerp(m.to, Math.min(1, dt * 11));
    // i loro passi si sentono anche di là dal muro: si capisce dove sono
    m.walked += to.distanceTo(m.pos);
    if (m.walked > 0.72) {
      m.walked = 0;
      const fast = ['corre', 'controlla', 'scappa'].includes(m.net.mode);
      if (me && inBank(me.feet.toArray())) {
        const at = m.pos.toArray() as Vec3;
        sfx.step(true, at, fast);
        if (m.net.kind === 'tank') {
          // sotto il tank il pavimento trema, da vicino
          sfx.stomp(at);
          feel?.quake(0.75 * (1 - m.pos.distanceTo(me.feet) / 9));
        }
      }
    }
    m.yaw += wrap(m.net.yaw - m.yaw) * Math.min(1, dt * 11);
    // chi è preso fa mezzo passo indietro e torna al suo posto
    m.shove.multiplyScalar(Math.exp(-7 * dt));
    if (m.drop > 0) {
      m.fallV += 14 * dt;
      m.drop = Math.max(0, m.drop - m.fallV * dt);
      if (!m.drop) sfx.thud(m.pos.toArray() as Vec3, 0.7);
    }
    m.mesh.group.position.copy(m.pos).add(m.shove);
    m.mesh.group.position.y += m.drop;
    m.mesh.group.rotation.y = m.yaw;
    const { mode, kind } = m.net;
    const loud = !!h?.loud;
    m.anim.update(dt, m.net, m.pos, m.yaw, m.pitch, loud);
    // chi ha le mani occupate l'arma ce l'ha nella fondina
    const busy = mode === 'preso' || mode === 'sabota';
    m.gun.visible = !busy && (loud || mode === 'spara' || mode === 'corre' || kind === 'tank');
  }
  /** fin dove vede ogni telecamera: un ventaglio di luce per terra, che si ferma ai muri e diventa rosso se vi vede */
  const RAYS = 18;
  const fans: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  const ray = new THREE.Vector3();
  let fanIn = 0;
  const drawFans = (dt: number) => {
    const live = !!h && !!inside && !d.isDay && !h.loud && !h.camsOff && h.event?.what !== 'buio';
    const cams = live && me && inBank(me.feet.toArray()) ? inside!.cams : [];
    fans.forEach((f, i) => (f.visible = i < cams.length && !h!.camsBroken.includes(i)));
    if (!cams.length || (fanIn -= dt) > 0) return;
    fanIn = 0.05;
    cams.forEach(({ s }, i) => {
      if (h!.camsBroken.includes(i)) return;
      let f = fans[i];
      if (!f) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3));
        g.setIndex(Array.from({ length: RAYS }, (_, n) => [0, n + 1, n + 2]).flat());
        f = new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        );
        f.frustumCulled = false;
        fans[i] = f;
        d.scene.add(f);
      }
      const from = V(bankWorld(s));
      const floor = floorY + 0.06;
      const yaw = s.yaw + camSwing(d.now(), i);
      from.x += Math.cos(yaw) * 0.45;
      from.z -= Math.sin(yaw) * 0.45;
      from.y = floor + 0.9;
      const at = f.geometry.getAttribute('position') as THREE.BufferAttribute;
      at.setXYZ(0, from.x, floor, from.z);
      const half = Math.acos(CAM.cos);
      for (let n = 0; n <= RAYS; n++) {
        const a = yaw + half * ((n / RAYS) * 2 - 1);
        ray.set(Math.cos(a), 0, -Math.sin(a));
        const len = d.reach(from, ray, CAM.range);
        at.setXYZ(n + 1, from.x + ray.x * len, floor, from.z + ray.z * len);
      }
      at.needsUpdate = true;
      const k = Math.max(camAware[i] ?? 0, camBody[i] ?? 0);
      f.material.color.setRGB(1, 0.85 - k * 0.75, 0.35 - k * 0.3);
      f.material.opacity = 0.1 + k * 0.25;
    });
  };
  /** chi mi nota: una nota tesa quando comincia, una più forte quando mi ha visto */
  let tense = 0;
  const listen = () => {
    const w = !h || h.loud || d.isDay ? null : watcher();
    const now = !w ? 0 : w.chasing || w.aware >= 1 ? 2 : w.aware > 0.15 ? 1 : 0;
    if (now > tense) sfx.spotted(now === 2);
    tense = now;
  };
  let whistled = 0;
  let holdIn = 0;
  function watchCams(dt: number) {
    camWorst = 0;
    camAt = null;
    if (!h || !inside || d.isDay || h.loud || h.camsOff || h.event?.what === 'buio' || !me) return;
    const lying = Object.values(h.fallen).filter((f) => !f.by && f.hid === undefined);
    const seen = !me.out && inBank(me.feet.toArray());
    const head = me.feet.clone().setY(me.feet.y + (me.crouching ? 0.9 : 1.4));
    inside.cams.forEach(({ s }, i) => {
      let hit = false;
      if (seen && !h!.camsBroken.includes(i)) {
        const from = V(bankWorld(s));
        const yaw = s.yaw + camSwing(d.now(), i);
        const v = head.clone().sub(from);
        const far = Math.hypot(v.x, v.z);
        const c = (v.x * Math.cos(yaw) - v.z * Math.sin(yaw)) / Math.max(0.01, far);
        from.x += Math.cos(yaw) * 0.45;
        from.z -= Math.sin(yaw) * 0.45;
        hit = far < CAM.range && c > CAM.cos && !d.blocked(from, head);
        if (hit && (camAware[i] ?? 0) >= camWorst) camAt = from;
      }
      const sees =
        !h!.camsBroken.includes(i) &&
        lying.some((f) => {
          const [x, , z] = bankLocal(f.at);
          return camSees(inside!.plan, h!, i, d.now(), { x, z }, 0.35);
        });
      camBody[i] = Math.max(0, Math.min(1, (camBody[i] ?? 0) + (sees ? dt / CAM.body : -dt * 0.3)));
      const was = camAware[i] ?? 0;
      const k = (camAware[i] = Math.max(0, Math.min(1, was + (hit ? dt / CAM.notice : -dt * 0.5))));
      camWorst = Math.max(camWorst, k);
      if (k >= 1 && was < 1) d.send({ a: 'cam', i });
    });
  }

  /** i raggi dell'anticamera: chi li attraversa accesi fa suonare tutto */
  function watchBeams(dt: number) {
    beamIn -= dt;
    if (!h || !inside || !me || me.out || d.isDay || h.loud || h.beamsOff || beamIn > 0) return;
    if (h.event?.what === 'buio' || !inBank(me.feet.toArray())) return;
    const [x, , z] = bankLocal(me.feet.toArray());
    const now = d.now();
    inside.plan.raggi.forEach((b, i) => {
      if (x < b.x0 || x > b.x1 || Math.abs(z - b.z) > 0.24) return;
      // un attimo di grazia quando si riaccende
      if (!beamOn(now, i) || !beamOn(now - 180, i)) return;
      beamIn = 1;
      d.send({ a: 'beam' });
    });
  }
  /** grate che tremano e muri che stanno per saltare: rumore e polvere prima, poi i pezzi */
  const breaking: { o: BankInterior['holes'][number]; at: number; next: number; fresh: boolean }[] =
    [];
  function drawBreaches(dt: number) {
    for (let i = breaking.length - 1; i >= 0; i--) {
      const q = breaking[i]!;
      const { o } = q;
      const out = new THREE.Vector3(Math.cos(o.b.yaw), 0, -Math.sin(o.b.yaw));
      const mid = o.home.clone();
      if (!o.vent) mid.y += 1.2;
      const dust = (n: number, wide: number, to: number, speed: number) => {
        for (let k = 0; k < n; k++)
          d.gunfx.smoke.puff(
            mid
              .clone()
              .add(
                new THREE.Vector3(
                  (Math.random() - 0.5) * wide * (o.vent ? 1 : Math.abs(out.z) + 0.1),
                  o.vent ? -0.1 : (Math.random() - 0.5) * wide,
                  (Math.random() - 0.5) * wide * (o.vent ? 1 : Math.abs(out.x) + 0.1),
                ),
              )
              .addScaledVector(out, o.vent ? 0 : 0.15),
            {
              from: 0.15,
              to,
              life: 1.4,
              vel: o.vent
                ? new THREE.Vector3(0, -speed, 0)
                : out.clone().multiplyScalar(speed * (0.5 + Math.random())),
              color: [0.7, 0.67, 0.6],
              thick: 0.45,
            },
          );
      };
      if (d.now() < q.at) {
        if ((q.next -= dt) > 0) continue;
        q.next = 0.28;
        dust(2, o.vent ? 0.8 : 1.6, 0.6, 0.7);
        const p = mid.toArray() as Vec3;
        if (o.vent) sfx.crash(p, 0.12);
        else sfx.thud(p, 0.8);
        continue;
      }
      breaking.splice(i, 1);
      dust(o.vent ? 6 : 14, o.vent ? 0.9 : 1.9, o.vent ? 1 : 1.9, o.vent ? 1.6 : 2.6);
      if (!q.fresh) continue;
      const near = me ? 1 - mid.distanceTo(me.feet) / 16 : 0;
      if (o.vent) {
        sfx.crash(mid.toArray() as Vec3, 0.5);
        const g = assetMesh('grata-soffitto', { variant: 'grata' }).group;
        g.position.copy(mid).setY(mid.y - 0.1);
        d.gunfx.toss(g, new THREE.Vector3(Math.random() - 0.5, -1, Math.random() - 0.5), clang);
      } else {
        sfx.explosion(mid.toArray() as Vec3);
        d.gunfx.blast(mid.clone().addScaledVector(out, 0.2), out);
        if (near > 0) feel?.quake(near);
        for (let k = 0; k < 6; k++) {
          const g = assetMesh('varco-muro', { variant: 'coccio' }).group;
          g.position
            .copy(mid)
            .addScaledVector(out, 0.4)
            .add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5));
          d.gunfx.toss(
            g,
            out
              .clone()
              .multiplyScalar(2 + Math.random() * 3)
              .add(new THREE.Vector3(Math.random() - 0.5, 1 + Math.random() * 2, 0)),
            (at) => sfx.thud(at, 0.3),
          );
        }
      }
    }
  }
  /** il cercapersone per terra accanto al corpo, finché suona */
  function drawPagers() {
    const on = h?.loud ? {} : (h?.pagers ?? {});
    for (const [k, t] of Object.entries(on)) {
      const at = lies(k);
      if (!at) continue;
      let o = pagers.get(k);
      if (!o) {
        o = assetMesh('cercapersone').group;
        o.scale.setScalar(1.6);
        d.scene.add(o);
        pagers.set(k, o);
      }
      const ring = t - d.now() < PAGER.ms;
      const hop = ring ? Math.abs(Math.sin(performance.now() / 55)) * 0.02 : 0;
      o.position.set(at.x + 0.35, Math.max(floorY + 0.01, at.y - 0.25) + hop, at.z + 0.3);
      o.rotation.y = ring ? Math.sin(performance.now() / 40) * 0.2 : 0;
    }
    for (const [k, o] of pagers)
      if (!on[k]) {
        d.scene.remove(o);
        pagers.delete(k);
      }
  }

  function watcher(): {
    pos: THREE.Vector3;
    aware: number;
    chasing: boolean;
    /** quanto riempire il segno, se non è `aware` (la chiamata che va avanti) */
    fill?: number;
  } | null {
    if (!me || !inBank(me.feet.toArray()) || (h?.loud && !d.isDay)) return null;
    let best: ReturnType<typeof watcher> = null;
    for (const m of men.values()) {
      const calls = m.net.mode === 'chiama';
      const aware = calls ? 1 : m.net.mode === 'preso' ? 0 : (m.net.n ?? 0);
      if (aware > (best?.aware ?? 0.03))
        best = { pos: m.pos, aware, chasing: calls, fill: calls ? m.net.n : undefined };
    }
    if (camAt && camWorst > (best?.aware ?? 0.05))
      best = { pos: camAt, aware: camWorst, chasing: false };
    return best;
  }

  return {
    get state() {
      return h;
    },
    get me() {
      return mine();
    },
    get job() {
      return current;
    },
    /** di quanto trema la videocamera di chi è stato preso */
    shake: () => feel?.shake() ?? null,
    get lights(): PointLight[] {
      return inside?.lights ?? [];
    },
    get inside() {
      return !!me && inBank(me.feet.toArray());
    },
    get built() {
      return inside;
    },
    /** chi mi sta notando: una guardia o una telecamera, per il punto di domanda */
    watcher,
    /** quanto si sentono i miei passi, per la barra del rumore (0–1); null: fuori dal colpo in silenzio */
    heard(sole: number) {
      if (!me || !h || h.loud || d.isDay || !inBank(me.feet.toArray())) return null;
      if (!me.moving || me.crouching) return 0;
      return ((me.running ? STEP_RUN : STEP_WALK) / STEP_RUN) * (0.4 + 0.6 * sole);
    },
    /** le guardie che hanno visto o sentito qualcosa: un segno sopra la testa */
    alerts() {
      if (!me || !h || h.loud || d.isDay || !inBank(me.feet.toArray())) return [];
      const out: { pos: THREE.Vector3; cls: string; tag: string }[] = [];
      for (const m of men.values()) {
        const { mode, n = 0 } = m.net;
        if (m.pos.distanceTo(me.feet) > 16) continue;
        const pos = m.pos.clone().setY(m.pos.y + 2.05);
        if (mode === 'chiama')
          out.push({
            pos,
            cls: 'eye call',
            tag: `!<i style="--k:${n}"></i><em>${L('CHIAMA', 'CALLING', 'LLAMANDO')}</em>`,
          });
        else if (mode === 'controlla' || n > 0.08)
          out.push({ pos, cls: 'eye', tag: `?<i style="--k:${n}"></i>` });
      }
      return out;
    },
    /** un fischio piano: la guardia più vicina viene a vedere */
    whistle() {
      if (!me || me.out || !h || h.loud || d.isDay || !inBank(me.feet.toArray())) return;
      const now = performance.now();
      if (now < whistled) return;
      whistled = now + WHISTLE.ms;
      d.send({ a: 'whistle' });
    },
    snapshot(list: GuardNet[] | undefined) {
      if (!inside || !list) return;
      const seen = new Set<string>();
      for (const n of list) {
        seen.add(n.k);
        kinds.set(n.k, n.kind);
        if (bodies.has(n.k)) continue;
        let m = men.get(n.k);
        if (!m) men.set(n.k, (m = spawn(n)));
        m.net = n;
        m.to.copy(V(bankWorld({ x: n.x, z: n.z })));
      }
      for (const [k, m] of men)
        if (!seen.has(k) && !h?.fallen[k]) {
          d.scene.remove(m.mesh.group);
          men.delete(k);
        }
    },
    message(msg: ServerMessage) {
      switch (msg.t) {
        case 'heist':
          return set(msg.heist);
        case 'heistDoor': {
          if (!inside) return;
          const o = doorOf(inside.plan, msg.d as DoorId);
          const at = bankWorld({ x: o.x, y: 1.2, z: o.z });
          if (msg.d === 'blindata') {
            sfx.shutter(at);
            d.toast(
              L(
                'La porta corazzata è aperta. Smontate il trapano: serve anche per il caveau.',
                'The armoured door is open. Take the drill down: you need it for the vault too.',
                'La puerta acorazada está abierta. Desmontad el taladro: también hace falta para la cámara.',
              ),
            );
          } else if (msg.d === 'caveau') {
            sfx.shutter(at);
            d.toast(
              L('IL CAVEAU È APERTO.', 'THE VAULT IS OPEN.', 'LA CÁMARA ACORAZADA ESTÁ ABIERTA.'),
            );
          } else if (msg.how === 'forza') sfx.doorKick(at);
          else if (msg.d === 'cancello') sfx.shutter(at);
          else sfx.doorOpen(at);
          return;
        }
        case 'heistShot': {
          const m = men.get(msg.k);
          const who =
            me?.id === msg.target ? me.feet : d.others().find((p) => p.id === msg.target)?.pos;
          if (!m || !who) return;
          const aim = who instanceof THREE.Vector3 ? who.clone() : V(who);
          aim.y += 1.1;
          const from = m.muzzle.getWorldPosition(new THREE.Vector3());
          m.anim.fire();
          m.pitch = THREE.MathUtils.clamp(
            Math.atan2(aim.y - (m.pos.y + 1.25), Math.hypot(aim.x - m.pos.x, aim.z - m.pos.z)),
            -0.5,
            0.5,
          );
          if (!msg.hit)
            aim.add(
              new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5),
            );
          const end = msg.hit
            ? aim
            : from.clone().add(aim.clone().sub(from).normalize().multiplyScalar(25));
          sfx.nine(
            m.net.kind === 'tank' ? 'tank' : longGun(m.net.kind) ? 'mitra' : 'pistola',
            from.toArray() as Vec3,
            true,
          );
          d.gunfx.shot(
            longGun(m.net.kind) ? 'mitra9' : 'pistola9',
            from,
            end,
            () => m.muzzle.getWorldPosition(new THREE.Vector3()),
            // i bossoli saltano fuori anche a loro
            me && m.pos.distanceTo(me.feet) < 12 ? m.gun.localToWorld(m.window.clone()) : null,
          );
          if (msg.hit) d.gunfx.blood(aim, aim.clone().sub(from).normalize(), 0.7);
          if (!me) return;
          // quelli che passano vicino si sentono, anche se erano per un altro
          const near = new THREE.Line3(from, end).closestPointToPoint(
            me.eye,
            true,
            new THREE.Vector3(),
          );
          const took = msg.hit && msg.target === me.id;
          if (!took && !me.out && near.distanceTo(me.eye) < 1.6) {
            sfx.whizz(near.toArray() as Vec3);
            near.sub(me.eye);
            feel?.near(Math.sign(near.x * Math.cos(me.yaw) - near.z * Math.sin(me.yaw)) || 1);
          }
          if (took) {
            sfx.flesh(me.feet.toArray() as Vec3);
            feel?.hurt(from, 0.1);
            d.glitch(0.35);
          }
          return;
        }
        case 'heistBlock': {
          // fermato dallo scudo o dalla corazza: il server dice chi ha sparato, il resto si ricava da dov'è
          const m = men.get(msg.k);
          if (!m) return;
          const own = msg.by === me?.id;
          const chest = m.pos.clone().setY(m.pos.y + 1.2);
          const other = own ? null : d.others().find((p) => p.id === msg.by)?.pos;
          const eye = own ? me!.eye : other ? V(other).setY(other[1] + 1.5) : null;
          const dir = own
            ? me!.look.clone()
            : eye
              ? chest.clone().sub(eye).normalize()
              : new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw));
          const at = chest.clone();
          if (own) {
            // dove il mirino passa più vicino a lui
            const far = chest.clone().sub(me!.eye).dot(dir);
            const aim = me!.eye.clone().addScaledVector(dir, far);
            const off = aim.sub(chest);
            off.y = THREE.MathUtils.clamp(off.y, -0.9, 0.65);
            at.add(off.clampLength(0, 0.9));
            const lateral = Math.hypot(at.x - chest.x, at.z - chest.z);
            if (lateral > 0.28) at.lerp(chest.clone().setY(at.y), 1 - 0.28 / lateral);
          }
          const head = msg.what === 'corazza' && at.y > m.pos.y + 1.5;
          at.addScaledVector(dir, msg.what === 'scudo' ? -0.45 : -0.27);
          d.gunfx.blocked(at, dir, msg.what);
          jolt(m, dir, at, head, true);
          if (own) feel?.hit(msg.what);
          // la crepa e lo spacco si vedono subito, senza aspettare la prossima fotografia
          if (msg.what === 'scudo') m.net = { ...m.net, shield: msg.broke ? undefined : msg.left };
          else if (msg.broke) m.net = { ...m.net, bare: true };
          if (msg.broke && me && m.pos.distanceTo(me.feet) < 9) feel?.quake(0.45);
          return;
        }
        case 'heistBreach': {
          if (!inside) return;
          const o = inside.holes[msg.i];
          if (!o) return;
          o.warn = msg.at;
          breaking.push({ o, at: msg.at, next: 0, fresh: !o.gone });
          if (msg.first) sfx.whistle(o.shut.position.toArray() as Vec3);
          const close = !!me && o.home.distanceTo(me.feet) < 14;
          if (!msg.first && !close) return;
          return d.toast(
            (msg.first ? L(`Ondata ${msg.n}: `, `Wave ${msg.n}: `, `Oleada ${msg.n}: `) : '') +
              (o.vent
                ? L(
                    'si calano dalle grate del soffitto!',
                    'they’re dropping from the ceiling vents!',
                    '¡bajan por las rejillas del techo!',
                  )
                : L(
                    'stanno facendo saltare il muro!',
                    'they’re blowing the wall!',
                    '¡están volando la pared!',
                  )),
          );
        }
        case 'heistWave':
          sfx.doorKick(bankWorld({ ...doorOf(inside!.plan, msg.gate), y: 1 }));
          if (!msg.first) return;
          sfx.whistle(bankWorld({ ...doorOf(inside!.plan, msg.gate), y: 1.5 }));
          return d.toast(
            L(`Ondata ${msg.n}: `, `Wave ${msg.n}: `, `Oleada ${msg.n}: `) +
              (msg.gate === 'strada'
                ? L(
                    'la milizia entra dall’atrio!',
                    'police coming in through the lobby!',
                    '¡la milicia entra por el vestíbulo!',
                  )
                : L(
                    'la milizia entra dal retro!',
                    'police coming in from the back!',
                    '¡la milicia entra por detrás!',
                  )) +
              (msg.kinds?.includes('tank')
                ? L(
                    ' C’è il TANK: mirate alla testa.',
                    ' The TANK is here: aim for the head.',
                    ' Viene el TANQUE: apuntad a la cabeza.',
                  )
                : msg.kinds?.includes('scudo')
                  ? L(
                      ' Hanno gli scudi: prendeteli di lato.',
                      ' They have shields: hit them from the side.',
                      ' Llevan escudos: dadles de lado.',
                    )
                  : ''),
          );
        case 'heistGas': {
          const at = V(bankWorld({ x: msg.x, z: msg.z }));
          const thrower = men.get(msg.k)?.anim;
          thrower?.release();
          const from = thrower?.hand(new THREE.Vector3()) ?? at.clone().setY(at.y + 2);
          const can = assetMesh('lacrimogeno').group;
          d.scene.add(can);
          gases.push({ at, from, t: 0, can, n: 0, next: 0 });
          if (me && Math.hypot(me.feet.x - at.x, me.feet.z - at.z) < GAS.r + 1)
            d.toast(L('LACRIMOGENO! Spostati!', 'TEAR GAS! Move!', '¡GAS LACRIMÓGENO! ¡Muévete!'));
          return;
        }
        case 'heistWhistle':
          return sfx.psst(msg.pos);
        case 'heistPhoto': {
          const n = pick(PHOTO_NAME[msg.what]);
          return d.toast(
            L(
              `Fotografata: ${n}. È sulla lavagna del colpo.`,
              `Photographed: ${n}. It’s on the heist board.`,
              `Fotografiado: ${n}. Está en la pizarra del golpe.`,
            ),
          );
        }
        case 'heistOut':
          if (msg.id !== me?.id) return;
          goOut('strada');
          return d.toast(
            L(
              '«Lì non si può stare.» La guardia ti accompagna fuori.',
              '“You can’t be back there.” The guard walks you out.',
              '«Ahí no se puede estar.» El guardia te acompaña a la salida.',
            ),
          );
      }
    },
    targets(): ShotTarget[] {
      return [...men.values()].map((m) => ({
        hit: { who: 'banca' as const, k: m.net.k },
        parts: placed(m.anim.low ? CROUCHED : STANDING, m.pos, m.yaw).map((c) =>
          m.net.kind !== 'tank'
            ? c
            : {
                a: c.a.sub(m.pos).multiplyScalar(BIG).add(m.pos),
                b: c.b.sub(m.pos).multiplyScalar(BIG).add(m.pos),
                r: c.r * BIG,
              },
        ),
      }));
    },
    /** la spinta del colpo: se va a terra vola di lì */
    push(
      hit: ShotHit,
      push: (at: THREE.Vector3) => THREE.Vector3,
      own = false,
      how?: { dir: THREE.Vector3; at: THREE.Vector3 | null },
    ) {
      if (hit.who !== 'banca') return;
      if (own && men.has(hit.k)) {
        struck.set(hit.k, performance.now());
        heads.set(hit.k, !!hit.head);
        feel?.hit(hit.head ? 'testa' : 'corpo');
      }
      const m = men.get(hit.k);
      if (!m) return;
      if (how) jolt(m, how.dir, how.at ?? m.pos, !!hit.head, false);
      pushes.set(hit.k, push(m.pos.clone()));
    },
    /** il mio colpo è passato per una telecamera */
    struck(from: THREE.Vector3, end: THREE.Vector3) {
      if (!inside || !h || d.isDay) return;
      const line = new THREE.Line3(from, end);
      inside.cams.forEach(({ s }, i) => {
        const at = V(bankWorld(s));
        at.x += Math.cos(s.yaw) * 0.25;
        at.z -= Math.sin(s.yaw) * 0.25;
        if (h!.camsBroken.includes(i)) return;
        if (line.closestPointToPoint(at, true, to).distanceTo(at) > 0.3) return;
        sfx.crash(at.toArray() as Vec3, 0.3);
        d.send({ a: 'break', i });
      });
    },
    update(dt: number, now: BankMe) {
      me = now;
      if (feel && h) {
        const m = mine();
        const full = m?.role === 'armato' ? HEIST_HP_ARMATO : HEIST_HP;
        feel.update(dt, me.feet, me.yaw, m ? m.hp / full : 1, !me.out);
        syncBoot();
        drawPacks(dt);
        drawGas(dt);
      }
      if (d.isDay) {
        const far = Math.hypot(me.feet.x - BANK_OUT.strada.x, me.feet.z - BANK_OUT.strada.z);
        if (!inside && far < NEAR) {
          h = day();
          build();
        } else if (inside && far > FAR) drop();
      }
      if (!inside) {
        choose();
        return;
      }
      inside.update(dt, d.now());
      drawBreaches(dt);
      noises(dt);
      for (const [k, m] of men) {
        drawMan(m, dt);
        if (me && inBank(me.feet.toArray())) talk.hear(k, m.net.kind, m.net.mode, m.pos, me.eye);
      }
      talk.update();
      for (const b of bodies.values()) b.update(dt);
      watchCams(dt);
      watchBeams(dt);
      drawPagers();
      // il coperchio si alza a chi arriva col sacco in spalla
      const [mx, , mz] = bankLocal(me.feet.toArray());
      inside.lift(
        mine()?.body
          ? inside.plan.cassoni.findIndex((s) => Math.hypot(s.x - mx, s.z - mz) < 2.4)
          : -1,
      );
      drawFans(dt);
      listen();
      holdIn -= dt;
      if (me.doing?.startsWith('ko:') && holdIn <= 0) {
        holdIn = 0.2;
        d.send({ a: 'hold', k: me.doing.slice(3) });
      }
      aimIn -= dt;
      if (me.gun && !me.out && h && !h.loud && !d.isDay && aimIn <= 0)
        for (const m of men.values()) {
          to.copy(m.pos)
            .setY(m.pos.y + 1.2)
            .sub(me.eye);
          const far = to.length();
          if (far > 8 || to.divideScalar(far).dot(me.look) < AIM_COS) continue;
          if (d.blocked(me.eye, m.pos.clone().setY(m.pos.y + 1.2))) continue;
          aimIn = 0.35;
          d.send({ a: 'aim', k: m.net.k });
          break;
        }
      choose();
    },
    dispose() {
      talk.dispose();
      feel?.dispose();
      d.gunfx.surface = null;
      boot.removeFromParent();
      for (const f of fans) {
        d.scene.remove(f);
        f.geometry.dispose();
        f.material.dispose();
      }
      for (const p of packs.values()) d.scene.remove(p.obj);
      for (const o of pagers.values()) d.scene.remove(o);
      for (const g of gases) d.scene.remove(g.can);
      drop();
    },
    /** per le prove */
    men,
    bodies,
    sacks,
    goIn,
    goOut,
  };
}
