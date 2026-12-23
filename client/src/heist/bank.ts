import * as THREE from 'three';
import {
  BANK_OUT,
  HEIST_HP,
  HEIST_HP_ARMATO,
  L,
  PHOTO_NAME,
  WHY_LINE,
  bankLocal,
  bankSees,
  bankWorld,
  doorOf,
  freshHeist,
  heistTime,
  inBank,
  loadsOf,
  mulberry32,
  pick,
  type BankGate,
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
import { inHand, raiseArm } from '../assets/gente';
import { sfx } from '../audio/sfx';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import { createWobble } from '../characters/wobble';
import type { createGunFx } from '../combat/gunfx';
import { STANDING, placed, type ShotTarget } from '../combat/shooting';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';
import { createGuardTalk } from './guardTalk';
import { buildInterior, camSwing, type BankInterior } from './interior';

// La banca di Navi viva (docs/colpo-banca.md): costruisce l'interno quando serve, ci mette le guardie che il server muove,
// e dice a chi gioca cosa può fare lì davanti. Nel colpo tutto; di giorno si entra da clienti e si fotografa.
// Le telecamere guardano ognuno per sé: chi si vede inquadrato lo dice al server.

/** quanto ci mette una telecamera a capire (s), fin dove vede, quanto è largo quello che vede */
const CAM_NOTICE = 1.3;
const CAM_RANGE = 9;
const CAM_COS = Math.cos((30 * Math.PI) / 180);
const AIM_COS = Math.cos((5 * Math.PI) / 180);
/** di giorno l'interno si costruisce quando si arriva qui vicino */
const NEAR = 45;
const FAR = 90;

interface Man {
  net: GuardNet;
  mesh: ReturnType<typeof assetMesh>;
  wobble: ReturnType<typeof createWobble>;
  gun: THREE.Object3D;
  muzzle: THREE.Object3D;
  pos: THREE.Vector3;
  to: THREE.Vector3;
  yaw: number;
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
  /** la garitta del ponte, di là */
  hut: THREE.Vector3;
  gunfx: ReturnType<typeof createGunFx>;
  blocked(a: THREE.Vector3, b: THREE.Vector3): boolean;
  send(act: HeistAct): void;
  toast(text: string): void;
  glitch(k: number): void;
  teleport(x: number, y: number, z: number, yaw: number): void;
  refill(): void;
}

const yawOf = (dx: number, dz: number) => Math.atan2(-dx, -dz);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const V = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);

export function createBank(d: BankDeps) {
  let h: HeistState | null = d.state ?? null;
  let inside: BankInterior | null = null;
  const men = new Map<string, Man>();
  const bodies = new Map<string, Ragdoll>();
  const pushes = new Map<string, THREE.Vector3>();
  /** le guardie chiuse nei sacchi */
  const sacks = new Map<string, THREE.Object3D>();
  /** l'oro caduto a terra, per posizione */
  const dropped = new Map<string, THREE.Object3D>();
  const camAware: number[] = [];
  let camWorst = 0;
  let camAt: THREE.Vector3 | null = null;
  let aimIn = 0;
  let me: BankMe | null = null;
  let taught = false;
  const talk = createGuardTalk(d);

  // la porta sul retro, che da fuori la banca di prima non aveva
  const back = assetMesh('porta-blindata').group;
  {
    const o = BANK_OUT.retro;
    back.position.set(o.x, d.heightAt(o.x, o.z - 0.12), o.z - 0.12);
    back.rotation.y = Math.PI / 2;
    d.scene.add(back);
  }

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
      id: kind === 'milite' ? 'milite' : `guardia-banca-${kind}`,
      rnd: () => mulberry32(n),
    };
  };
  const spawn = (net: GuardNet): Man => {
    const l = look(net.k, net.kind);
    const mesh = assetMesh(l.id, { rnd: l.rnd() });
    const gun = assetMesh(net.kind === 'milite' ? 'mitraglietta9' : 'pistola9');
    // la canna lungo il braccio
    gun.group.rotation.set(-Math.PI / 2, 0, 0);
    inHand(mesh.tags, gun.group, [0, 0, 0]);
    const muzzle = new THREE.Object3D();
    if (gun.anchors['bocca']) muzzle.position.copy(gun.anchors['bocca']);
    gun.group.add(muzzle);
    const at = V(bankWorld({ x: net.x, z: net.z }));
    mesh.group.position.copy(at);
    d.scene.add(mesh.group);
    return {
      net,
      mesh,
      wobble: createWobble(mesh.tags),
      gun: gun.group,
      muzzle,
      pos: at,
      to: at.clone(),
      yaw: net.yaw,
    };
  };
  const kinds = new Map<string, GuardNet['kind']>();
  /** a terra: dal modello al ragdoll, con la spinta del colpo */
  const fall = (k: string, f: { at: Vec3; yaw: number }) => {
    if (bodies.has(k)) return;
    const m = men.get(k);
    const l = look(k, m?.net.kind ?? kinds.get(k) ?? 'giovane');
    if (m) {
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
        // i militi dei rinforzi cadono come quelli di pattuglia (npc/militia.ts)
        l.id === 'milite' ? { person: 'milite' } : { id: l.id, person: '', rnd: l.rnd() },
        pushes.get(k) ?? new THREE.Vector3(0, 1, 0),
      ),
    );
  };
  /** il corpo sparisce lì dove si era fermato, e resta il sacco */
  const sack = (k: string, f: { at: Vec3; yaw: number }) => {
    if (sacks.has(k)) return;
    const o = assetMesh('sacco-cadavere').group;
    const body = bodies.get(k);
    const at = body ? body.torso : V(f.at);
    o.position.set(at.x, f.at[1], at.z);
    o.rotation.y = f.yaw;
    d.scene.add(o);
    sacks.set(k, o);
    body?.dispose();
    bodies.delete(k);
    sfx.tape(o.position.toArray() as Vec3);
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
      if (x.samovar) {
        const s = assetMesh('samovar-oro').group;
        s.position.set(0.55, 0, 0);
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
  const set = (next: HeistState) => {
    const was = h;
    if (inside && inside.seed !== next.seed) drop();
    h = next;
    if (!d.isDay) build();
    inside?.apply(next);
    if (inside) for (const [k, f] of Object.entries(next.fallen)) f.sack ? sack(k, f) : fall(k, f);
    syncDrops();
    if (d.isDay || !was) return;
    if (next.loud && !was.loud) {
      sfx.siren(bankWorld({ x: 0, y: 3, z: 0 }));
      d.glitch(0.7);
      d.toast(
        `${next.why ? pick(WHY_LINE[next.why]) : ''}. ${L('L’allarme è partito!', 'The alarm is off!')}`,
      );
    }
    if (next.alarmOff && !was.alarmOff)
      d.toast(
        L(
          'Allarme staccato: niente sirena, e la teca si può rompere.',
          'Alarm disconnected: no siren, and the case can be broken.',
        ),
      );
    if (next.camsOff && !was.camsOff) d.toast(L('Telecamere spente.', 'Cameras off.'));
    if (next.keys && !was.keys)
      d.toast(L('Avete le chiavi della banca.', 'You have the bank keys.'));
    if (next.code && !was.code)
      d.toast(L('Avete il codice del caveau.', 'You have the vault code.'));
    if (next.drill?.jam && !was.drill?.jam)
      d.toast(L('Il trapano si è inceppato!', 'The drill has jammed!'));
    if (!next.car && was.car)
      d.toast(
        L(
          'L’auto è finita nel lago. Il bottino è sulla riva, dalla parte del quartiere: raccoglietelo.',
          'The car is in the lake. The loot is on the shore, on the neighbourhood side: pick it up.',
        ),
      );
    if (next.bridge && !was.bridge)
      d.toast(
        L(
          'Il guardiano sta alzando il ponte! Saltatelo, oppure riabbassatelo dalla garitta.',
          'The keeper is raising the bridge! Jump it, or lower it again from the hut.',
        ),
      );
    if (!next.bridge && was.bridge) d.toast(L('Il ponte scende.', 'The bridge is coming down.'));
  };
  if (h) {
    build();
    for (const [k, f] of Object.entries(h.fallen)) f.sack ? sack(k, f) : fall(k, f);
    syncDrops();
  }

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
        ),
      );
    }
  };
  const goOut = (g: BankGate) => {
    const o = BANK_OUT[g];
    const z = o.z + o.nz * 1.6;
    sfx.doorOpen();
    d.glitch(0.45);
    d.teleport(o.x, d.heightAt(o.x, z) + 0.05, z, yawOf(0, o.nz));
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
        if (me.feet.distanceTo(at) > 4) continue;
        const key = `banca:${g}`;
        if (d.isDay) {
          if (g === 'strada' && (h ?? day()))
            add({
              key,
              at,
              reach: 2.8,
              time: 0,
              text: L('E · entra in banca', 'E · go into the bank'),
              done: () => goIn(g),
            });
          else if (g === 'retro') photo(add, 'retro', at);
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
            text: L('E · entra', 'E · go in'),
            done: () => goIn(g),
          });
        else lock(add, g, at, 2.8);
      }
      if (h && !d.isDay) {
        const m = mine();
        const c = d.car();
        if (m && (m.bag || m.samovar) && me.feet.distanceTo(c) < 5)
          add({
            key: 'carica',
            at: c.clone().setY(c.y + 0.5),
            reach: 4,
            sharp: 0.4,
            time: 1,
            text: L('TIENI E · carica il bottino in auto', 'HOLD E · load the loot into the car'),
            done: () => {
              d.send({ a: 'load' });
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
            text: L('TIENI E · riabbassa il ponte', 'HOLD E · lower the bridge again'),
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
          text: L('E · esci', 'E · go out'),
          done: () => goOut(g),
        });
      else
        add({
          key: `esci:${g}`,
          at: pt,
          time: 1.6,
          text: L('TIENI E · tira i catenacci da dentro', 'HOLD E · draw the bolts from inside'),
          done: () => d.send({ a: 'open', d: g, how: 'scasso' }),
        });
    }
    if (d.isDay) {
      p.telecamere.forEach((s) => photo(add, 'telecamere', at(s)));
      for (const m of men.values()) photo(add, 'guardie', m.pos.clone().setY(m.pos.y + 1.3));
      photo(add, 'quadro', at(p.quadro));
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
    for (const id of ['banco', 'sbarre'] as const)
      if (!h.open.includes(id)) lock(add, id, at(doorOf(p, id), 1.2), 2.2);
    if (!h.camsOff && !h.loud)
      add({
        key: 'cams',
        at: at(p.monitor, 0.3),
        reach: 2.4,
        time: heistTime('cams', role),
        text:
          L('TIENI E · spegni le telecamere', 'HOLD E · switch off the cameras') + best('hacker'),
        sound: () => sfx.ui(),
        done: () => d.send({ a: 'cams' }),
      });
    if (!h.alarmOff && !h.loud)
      add({
        key: 'allarme',
        at: at(p.quadro),
        time: heistTime('alarm', role),
        text:
          L('TIENI E · stacca l’allarme', 'HOLD E · disconnect the alarm') +
          (role === 'hacker'
            ? ''
            : L(' (piano: puoi sbagliare filo)', ' (slow: you might cut the wrong wire)')) +
          best('hacker'),
        done: () => d.send({ a: 'alarm' }),
      });
    if (!h.keys)
      add({
        key: 'chiavi',
        at: at(p.chiavi),
        time: 0,
        text: L('E · prendi le chiavi', 'E · take the keys'),
        done: () => {
          sfx.pickup();
          d.send({ a: 'keys' });
        },
      });
    if (!h.code)
      add({
        key: 'nota',
        at: at(p.nota),
        time: 0,
        text: L('E · prendi il biglietto col codice', 'E · take the note with the code'),
        done: () => {
          sfx.map(true);
          d.send({ a: 'code' });
        },
      });
    if (!h.open.includes('caveau')) {
      if (!h.loud && !h.drill)
        add(
          h.code
            ? {
                key: 'codice',
                at: at(p.tastierino),
                time: heistTime('codice', role),
                text: L('TIENI E · batti il codice', 'HOLD E · type in the code'),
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
                  ) + best('hacker'),
                sound: () => sfx.ui(),
                done: () => d.send({ a: 'code' }),
              },
        );
      if (!h.drill || h.drill.jam)
        add({
          key: 'trapano',
          at: at(p.trapano, 1.1),
          reach: 2.5,
          time: heistTime('drill', role),
          text:
            (h.drill
              ? L('TIENI E · sblocca il trapano', 'HOLD E · unjam the drill')
              : L(
                  'TIENI E · monta il trapano sul caveau',
                  'HOLD E · set up the drill on the vault',
                )) + best('scassinatore'),
          sound: () => sfx.crank(),
          done: () => d.send({ a: 'drill' }),
        });
    } else {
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
                  )
                : L('Il borsone è pieno: portalo in auto', 'Your bag is full: take it to the car'),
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
            L('TIENI E · rompi la teca del samovar', 'HOLD E · smash the samovar case') +
            (h.alarmOff || h.loud ? '' : L(' (ha l’allarme!)', ' (it’s alarmed!)')),
          done: () => {
            sfx.shatter(bankWorld({ ...p.teca, y: 1.3 }), 1);
            d.send({ a: 'glass' });
          },
        });
      else if (h.samovar === 'teca')
        add({
          key: 'samovar',
          at: at(p.teca, 1.3),
          time: 0,
          text: L('E · prendi il samovar d’oro', 'E · take the golden samovar'),
          done: () => {
            sfx.trophy();
            d.send({ a: 'samovar' });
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
          text: L('TIENI E · medicati', 'HOLD E · patch yourself up'),
          sound: () => sfx.tape(),
          done: () => d.send({ a: 'medkit', i }),
        });
    });
    add({
      key: 'munizioni',
      at: at(p.munizioni),
      time: 0,
      text: L('E · prendi le munizioni', 'E · take the ammo'),
      done: () => d.refill(),
    });
    // le guardie: da dietro, o tenute a bada con l'arma
    if (!h.loud)
      for (const g of men.values()) {
        const dx = me.feet.x - g.pos.x,
          dz = me.feet.z - g.pos.z;
        if (Math.hypot(dx, dz) > 1.9) continue;
        const behind = Math.cos(wrap(yawOf(dx, dz) - g.yaw)) < 0.2;
        if (g.net.mode !== 'mani' && !behind) continue;
        add({
          key: `ko:${g.net.k}`,
          at: g.pos.clone().setY(g.pos.y + 1.2),
          time: heistTime('ko', role),
          text: L('TIENI E · mettila a dormire', 'HOLD E · put them to sleep'),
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
  function lock(add: Add, id: DoorId, at: THREE.Vector3, reach: number) {
    const role = mine()?.role;
    const how = h!.keys
      ? 'chiave'
      : role === 'scassinatore'
        ? 'scasso'
        : role === 'forte' || h!.loud
          ? 'forza'
          : 'scasso';
    const name =
      id === 'sbarre'
        ? L('il cancello', 'the gate')
        : id === 'banco'
          ? L('la porta di servizio', 'the staff door')
          : L('la porta', 'the door');
    add({
      key: `porta:${id}:${how}`,
      at,
      reach,
      time: heistTime(how, role),
      text:
        how === 'chiave'
          ? L(`TIENI E · apri ${name} con le chiavi`, `HOLD E · open ${name} with the keys`)
          : how === 'scasso'
            ? L(`TIENI E · scassina ${name}`, `HOLD E · pick ${name}`) + best('scassinatore')
            : L(`TIENI E · sfonda ${name} (fa rumore)`, `HOLD E · break ${name} (noisy)`) +
              best('forte'),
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
        text: L(`TIENI E · rialza ${o.name}`, `HOLD E · get ${o.name} back up`),
        sound: () => sfx.tape(),
        done: () => d.send({ a: 'revive', id: o.id }),
      });
    }
    // con l'allarme partito non serve più nasconderli
    if (m.sacks > 0 && !h.loud)
      for (const [k, b] of bodies)
        add({
          key: `sacco:${k}`,
          at: b.torso.clone(),
          reach: 2.6,
          time: heistTime('sack', m.role),
          text:
            L('TIENI E · chiudilo in un sacco', 'HOLD E · put them in a body bag') +
            ` (${m.sacks})`,
          sound: () => sfx.tape(),
          done: () => d.send({ a: 'sack', k }),
        });
    h.drops.forEach((x, i) =>
      add({
        key: `terra:${i}`,
        at: V(x.pos).setY(x.pos[1] + 0.3),
        reach: 2.6,
        time: 0,
        text: L('E · raccogli il bottino caduto', 'E · pick up the dropped loot'),
        done: () => {
          sfx.pickup();
          d.send({ a: 'drop', i });
        },
      }),
    );
  }
  /** di giorno: la foto per la lavagna */
  function photo(add: Add, what: HeistPhoto, at: THREE.Vector3) {
    const p = d.prep();
    if (!p || p.photos.includes(what) || !me) return;
    if (inBank(at.toArray())) {
      if (!inside || !h) return;
      const [ax, , az] = bankLocal(me.feet.toArray()),
        [bx, , bz] = bankLocal(at.toArray());
      // il punto sul muro sta dentro il muro: ci si ferma un po' prima
      const k = 1 - 0.35 / Math.max(0.5, Math.hypot(bx - ax, bz - az));
      if (
        !bankSees(
          inside.plan,
          h.open,
          { x: ax, z: az },
          { x: ax + (bx - ax) * k, z: az + (bz - az) * k },
          1.6,
        )
      )
        return;
    }
    add({
      key: `foto:${what}`,
      at,
      reach: 12,
      sharp: 0.985,
      time: 1.4,
      text: L(
        `TIENI E · fotografa ${pick(PHOTO_NAME[what])}`,
        `HOLD E · photograph ${pick(PHOTO_NAME[what])}`,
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
  const noises = (dt: number) => {
    if (!h || !inside || d.isDay) return;
    if (h.loud && (nextBell -= dt) <= 0) {
      nextBell = ++rung < 8 ? 1.55 : 9;
      sfx.bell(bankWorld({ x: 0, y: 3, z: 0 }));
    }
    if (h.drill && !h.drill.jam && (nextDrill -= dt) <= 0) {
      nextDrill = 1.1;
      sfx.vaultDrill(bankWorld({ ...inside.plan.trapano, y: 1.1 }));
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
      const s = c + 0.15 / (1 + far);
      if (s <= score) continue;
      score = s;
      current = j;
    }
  };

  // ---- guardie e telecamere ----
  function drawMan(m: Man, dt: number) {
    m.pos.lerp(m.to, Math.min(1, dt * 11));
    m.yaw += wrap(m.net.yaw - m.yaw) * Math.min(1, dt * 11);
    m.mesh.group.position.copy(m.pos);
    m.mesh.group.rotation.y = m.yaw;
    m.wobble.update(dt, m.pos, m.yaw);
    const mode = m.net.mode;
    m.gun.visible = mode === 'spara' || mode === 'corre' || !!h?.loud;
    if (mode === 'mani') {
      raiseArm(m.mesh.tags, 'd', 2.9);
      raiseArm(m.mesh.tags, 's', 2.9);
    } else if (mode === 'chiama') raiseArm(m.mesh.tags, 'd', 2.2);
    else if (mode === 'spara') raiseArm(m.mesh.tags, 'd', 1.5, 0, true);
    else if (mode === 'corre') raiseArm(m.mesh.tags, 'd', 0.7);
  }
  function watchCams(dt: number) {
    camWorst = 0;
    camAt = null;
    if (!h || !inside || d.isDay || h.loud || h.camsOff || h.alarmOff || !me) return;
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
        hit = far < CAM_RANGE && c > CAM_COS && !d.blocked(from, head);
        if (hit && (camAware[i] ?? 0) >= camWorst) camAt = from;
      }
      const was = camAware[i] ?? 0;
      const k = (camAware[i] = Math.max(0, Math.min(1, was + (hit ? dt / CAM_NOTICE : -dt * 0.5))));
      camWorst = Math.max(camWorst, k);
      if (k >= 1 && was < 1) d.send({ a: 'cam', i });
    });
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
    watcher(): { pos: THREE.Vector3; aware: number; chasing: boolean } | null {
      if (!me || !inBank(me.feet.toArray()) || (h?.loud && !d.isDay)) return null;
      let best: { pos: THREE.Vector3; aware: number; chasing: boolean } | null = null;
      for (const m of men.values()) {
        const aware = m.net.mode === 'chiama' ? 1 : m.net.mode === 'sospetta' ? 0.6 : 0;
        if (aware > (best?.aware ?? 0)) best = { pos: m.pos, aware, chasing: aware === 1 };
      }
      if (camAt && camWorst > (best?.aware ?? 0.05))
        best = { pos: camAt, aware: camWorst, chasing: false };
      return best;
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
          if (msg.d === 'caveau') {
            sfx.shutter(at);
            d.toast(L('IL CAVEAU È APERTO.', 'THE VAULT IS OPEN.'));
          } else if (msg.how === 'forza') sfx.doorKick(at);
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
          if (!msg.hit)
            aim.add(
              new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5),
            );
          const end = msg.hit
            ? aim
            : from.clone().add(aim.clone().sub(from).normalize().multiplyScalar(25));
          sfx.gunshot(from.toArray() as Vec3, true);
          d.gunfx.shot(
            'pistola9',
            from,
            end,
            () => m.muzzle.getWorldPosition(new THREE.Vector3()),
            null,
          );
          if (msg.hit) d.gunfx.blood(aim, aim.clone().sub(from).normalize(), 0.7);
          if (msg.target === me?.id) d.glitch(msg.hit ? 0.5 : 0.15);
          return;
        }
        case 'heistWave':
          sfx.doorKick(bankWorld({ ...doorOf(inside!.plan, msg.gate), y: 1 }));
          return d.toast(
            msg.gate === 'strada'
              ? L('Arriva la milizia dall’atrio!', 'Police coming in through the lobby!')
              : L('Arriva la milizia dal retro!', 'Police coming in from the back!'),
          );
        case 'heistPhoto': {
          const n = pick(PHOTO_NAME[msg.what]);
          return d.toast(
            L(
              `Fotografata: ${n}. È sulla lavagna del colpo.`,
              `Photographed: ${n}. It’s on the heist board.`,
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
            ),
          );
      }
    },
    targets(): ShotTarget[] {
      return [...men.values()].map((m) => ({
        hit: { who: 'banca' as const, k: m.net.k },
        parts: placed(STANDING, m.pos, m.yaw),
      }));
    },
    /** la spinta del colpo: se va a terra vola di lì */
    push(hit: ShotHit, push: (at: THREE.Vector3) => THREE.Vector3) {
      if (hit.who !== 'banca') return;
      const m = men.get(hit.k);
      if (m) pushes.set(hit.k, push(m.pos.clone()));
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
      noises(dt);
      for (const [k, m] of men) {
        drawMan(m, dt);
        if (me && inBank(me.feet.toArray())) talk.hear(k, m.net.kind, m.net.mode, m.pos, me.eye);
      }
      talk.update();
      for (const b of bodies.values()) b.update(dt);
      watchCams(dt);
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
      drop();
      d.scene.remove(back);
    },
    /** per le prove */
    men,
    goIn,
    goOut,
  };
}
