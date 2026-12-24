import * as THREE from 'three';
import { WEAPONS, hashSeed, mulberry32, type Weapon } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';

// Tutto quello che si vede quando parte un colpo: lampo che illumina la stanza, scia, fumo che resta
// alla bocca, bossoli che rimbalzano, buchi nei muri, schegge. Uguale su ogni schermo (i pallini della
// doppietta si ricavano dalla traiettoria); niente di questo conta per il gioco.

type P3 = [number, number, number];
/** un pezzetto che vola o uno sbuffo: si muove, cambia misura, sparisce */
interface Bit {
  obj: THREE.Object3D;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  t: number;
  life: number;
  gravity: number;
  /** crescita al secondo, e quanto è grande in partenza */
  grow: number;
  size: number;
  /** i bossoli rimbalzano su questo pavimento e ci restano */
  floor?: number;
  shell?: Weapon;
  rest?: boolean;
  /** goccia di sangue: si allunga nel verso in cui vola, e dove tocca terra lascia una macchiolina */
  drip?: boolean;
}

const MAX_HOLES = 48;
const MAX_STAINS = 140;
const MAX_SHELLS = 16;
const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const arr = (v: THREE.Vector3): P3 => [v.x, v.y, v.z];

export function createGunFx(scene: THREE.Scene, phys: Physics) {
  const bits: Bit[] = [];
  const holes: THREE.Object3D[] = [];
  /** schizzi e pozze di sangue: restano lì per la notte, i più vecchi spariscono */
  const stains: { obj: THREE.Object3D; size: number; grow: number }[] = [];
  const stain = (
    variant: 'schizzo' | 'pozza',
    point: THREE.Vector3,
    normal: THREE.Vector3,
    size: number,
    slow = 0,
  ) => {
    const obj = assetMesh('sangue', { variant, fine: true, rnd: Math.random }).group;
    obj.position.copy(point).addScaledVector(normal, 0.004);
    obj.quaternion.setFromUnitVectors(X, normal);
    // per terra si gira a caso; sul muro no, se no le colature andrebbero in su
    if (normal.y > 0.5)
      obj.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(X, rand(0, 6)));
    obj.scale.setScalar(slow ? 0.05 : size);
    scene.add(obj);
    stains.push({ obj, size, grow: slow ? size / slow : 0 });
    if (stains.length > MAX_STAINS) scene.remove(stains.shift()!.obj);
  };
  /** lampi di luce: si spengono in un soffio */
  const glows: { l: PointLight; col: THREE.Vector3; t: number; life: number }[] = [];
  /** canne che fumano ancora: da dove, per quanto */
  const smoking: { muzzle: () => THREE.Vector3 | null; t: number; next: number }[] = [];

  const add = (obj: THREE.Object3D, o: Partial<Bit> & { life: number }) => {
    scene.add(obj);
    const b: Bit = {
      obj,
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      t: 0,
      gravity: 0,
      grow: 0,
      size: obj.scale.x,
      ...o,
    };
    bits.push(b);
    return b;
  };
  const puff = (at: THREE.Vector3, size: number, life: number, vel: THREE.Vector3) => {
    const g = assetMesh('lampo-sparo', { variant: 'fumo' }).group;
    g.position.copy(at);
    g.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    g.scale.setScalar(size);
    add(g, { life, vel, grow: size * 1.6, size, spin: new THREE.Vector3(0, rand(-1, 1), 0) });
  };

  /** bossolo: salta fuori, rimbalza tintinnando e resta per terra */
  const eject = (weapon: Weapon, at: THREE.Vector3, dir: THREE.Vector3) => {
    const g = assetMesh('bossolo', {
      variant: weapon === 'fucile' ? 'fucile' : 'pistola',
      fine: true,
    }).group;
    g.scale.setScalar(1.5);
    g.position.copy(at);
    const side = dir.clone().cross(UP).normalize();
    const vel = side
      .multiplyScalar(weapon === 'fucile' ? rand(-0.5, 0.5) : rand(1.4, 2.1))
      .addScaledVector(dir, weapon === 'fucile' ? -1.1 : -0.4);
    vel.y = weapon === 'fucile' ? 1.4 : rand(1.6, 2.3);
    add(g, {
      life: 30,
      vel,
      gravity: 9.8,
      size: 1.5,
      spin: new THREE.Vector3(rand(-18, 18), rand(-14, 14), rand(-8, 8)),
      floor: at.y - phys.ray(at, DOWN, 4),
      shell: weapon,
    });
    const shells = bits.filter((b) => b.shell);
    if (shells.length > MAX_SHELLS) kill(shells[0]!);
  };

  const kill = (b: Bit) => {
    scene.remove(b.obj);
    bits.splice(bits.indexOf(b), 1);
  };

  /** una lastra larga w e alta h va in pezzi: i cocci cadono dalle due parti (il muro di vetro sta lungo x) */
  const glass = (at: THREE.Vector3, w: number, h: number) => {
    for (let i = 0; i < 26; i++) {
      const g = assetMesh('vetro-sportello', { variant: 'scheggia', fine: true }).group;
      g.position.set(at.x + rand(-w, w) / 2, at.y + rand(-h, h) / 2, at.z);
      g.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
      const size = rand(0.5, 1.7);
      g.scale.setScalar(size);
      add(g, {
        life: rand(0.5, 0.75),
        vel: new THREE.Vector3(rand(-0.7, 0.7), rand(-0.5, 1.2), rand(-1.6, 1.6)),
        gravity: 9.8,
        size,
        spin: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)),
      });
    }
  };

  /** dove arriva: buco (solo su cose ferme), schegge, polvere */
  const impact = (
    weapon: Weapon,
    from: THREE.Vector3,
    dir: THREE.Vector3,
    range: number,
    loud: boolean,
    exclude?: Parameters<Physics['ray']>[3],
  ) => {
    const hit = phys.rayHit(from, dir, range, exclude);
    if (!hit) return;
    const { point, normal, fixed } = hit;
    const shotgun = weapon === 'fucile';
    if (fixed) {
      const hole = assetMesh('foro-colpo', {
        variant: weapon === 'fucile' ? 'fucile' : 'pistola',
        fine: true,
        rnd: Math.random,
      }).group;
      hole.position.copy(point).addScaledVector(normal, 0.006);
      hole.quaternion
        .setFromUnitVectors(X, normal)
        .multiply(new THREE.Quaternion().setFromAxisAngle(X, rand(0, 6)));
      scene.add(hole);
      holes.push(hole);
      if (holes.length > MAX_HOLES) scene.remove(holes.shift()!);
    }
    const n = shotgun ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const kind = !fixed || i === 0 ? 'scintilla' : i % 3 === 1 ? 'legno' : 'intonaco';
      const g = assetMesh('scheggia', { variant: kind }).group;
      g.position.copy(point).addScaledVector(normal, 0.03);
      const vel = normal
        .clone()
        .multiplyScalar(rand(1.2, 3.4))
        .add(new THREE.Vector3(rand(-1.4, 1.4), rand(0.2, 2.4), rand(-1.4, 1.4)));
      add(g, {
        life: rand(0.5, 1),
        vel,
        gravity: 9.8,
        spin: new THREE.Vector3(rand(-15, 15), rand(-15, 15), 0),
        grow: -0.5,
      });
    }
    puff(
      point.clone().addScaledVector(normal, 0.08),
      shotgun ? 0.55 : 0.8,
      0.55,
      normal.clone().multiplyScalar(0.8).setY(0.35),
    );
    if (loud) sfx.impact(arr(point), !fixed);
  };

  /**
   * gocce che partono da at: base è la spinta comune, spread quanto si sparpagliano. Volano allungate e dove cadono
   * lasciano una macchiolina (fino a 4 m più in basso)
   */
  const drops = (at: THREE.Vector3, n: number, base: THREE.Vector3, spread: number, up: number) => {
    const floor = at.y - phys.ray(at, DOWN, 4);
    for (let i = 0; i < n; i++) {
      const g = assetMesh('sangue', { variant: 'goccia' }).group;
      g.position
        .copy(at)
        .add(new THREE.Vector3(rand(-0.08, 0.08), rand(-0.08, 0.08), rand(-0.08, 0.08)));
      const vel = base
        .clone()
        .multiplyScalar(rand(0.3, 1.2))
        .add(new THREE.Vector3(rand(-spread, spread), rand(0.2, up), rand(-spread, spread)));
      // tante piccole e qualcuna grossa
      const s = Math.random() < 0.2 ? rand(1.6, 2.4) : rand(0.5, 1.3);
      g.scale.setScalar(s);
      add(g, { life: 2.5, vel, gravity: 9.8, size: s, floor, drip: true });
    }
  };
  /** schizzi su quello che c'è intorno a at, lungo dir (muri dietro e pavimento sotto) */
  const splash = (at: THREE.Vector3, dir: THREE.Vector3, n: number, reach: number, big = 1) => {
    for (let i = 0; i < n; i++) {
      const d = dir
        .clone()
        .add(new THREE.Vector3(rand(-0.5, 0.5), rand(-1, 0.15), rand(-0.5, 0.5)))
        .normalize();
      const hit = phys.rayHit(at, d, reach * rand(0.6, 1), undefined, true);
      if (hit)
        stain(
          'schizzo',
          hit.point,
          hit.normal,
          rand(0.7, 1.9) * big * (hit.normal.y > 0.5 ? 1 : 0.85),
        );
    }
  };

  return {
    glass,
    /** un colpo che prende qualcuno in `at`, andando verso dir: spruzzo, gocce, e schizzi su quello che c'è dietro */
    blood(at: THREE.Vector3, dir: THREE.Vector3, k = 1) {
      // lo spruzzo che esce dietro, veloce, e le gocce che cadono davanti (dal foro d'entrata)
      drops(at, Math.round(22 * k), dir.clone().multiplyScalar(5), 1.4, 2.4);
      drops(at, Math.round(8 * k), dir.clone().multiplyScalar(-1.2), 0.6, 1);
      // la nuvoletta: tante goccioline minuscole che durano un attimo
      for (let i = 0; i < 10 * k; i++) {
        const g = assetMesh('sangue', { variant: 'goccia' }).group;
        g.position.copy(at);
        const s = rand(0.3, 0.6);
        g.scale.setScalar(s);
        add(g, {
          life: rand(0.15, 0.3),
          vel: dir
            .clone()
            .multiplyScalar(rand(1, 3))
            .add(new THREE.Vector3(rand(-1.5, 1.5), rand(-0.5, 1.5), rand(-1.5, 1.5))),
          size: s,
          grow: 1.5,
        });
      }
      splash(at, dir, Math.round(4 + 3 * k), 4.5, k > 1 ? 1.2 : 1);
      sfx.flesh(arr(at));
    },
    /** uno investito (at: dov'è, push: come vola): una scia di schizzi per terra e un bel po' di gocce */
    runOver(at: THREE.Vector3, push: THREE.Vector3) {
      const dir = push.clone().setY(0);
      const speed = dir.length();
      if (speed > 0.01) dir.divideScalar(speed);
      drops(at, 34, dir.clone().multiplyScalar(Math.min(7, 2 + speed * 0.4)), 1.8, 3);
      splash(at, dir.clone().setY(-0.6), 9, 4, 1.3);
      // la scia per terra, lungo la strada che fa
      for (let i = 0; i < 5; i++) {
        const p = at
          .clone()
          .addScaledVector(dir, i * rand(0.6, 1.1))
          .setY(at.y + 0.6);
        const hit = phys.rayHit(p, DOWN, 3, undefined, true);
        if (hit && hit.normal.y > 0.6) stain('schizzo', hit.point, hit.normal, rand(1.2, 2.2));
      }
      sfx.flesh(arr(at));
    },
    /** la pozza sotto chi è morto: si allarga piano (o c'è già, per chi arriva dopo) */
    pool(at: THREE.Vector3, quick = false) {
      const hit = phys.rayHit(at.clone().setY(at.y + 0.15), DOWN, 2.5, undefined, true);
      if (hit && hit.normal.y > 0.6)
        stain('pozza', hit.point, hit.normal, rand(0.85, 1.2), quick ? 0 : 9);
    },
    /** uno sbuffo di fumo (sigarette) */
    puff,
    get lights() {
      return glows.map((g) => g.l);
    },
    /**
     * Un colpo. eye e to: la traiettoria (dagli occhi di chi spara); muzzle: dov'è la bocca dell'arma;
     * window: da dove salta il bossolo (la doppietta li butta quando si apre: shells()).
     */
    shot(
      weapon: Weapon,
      eye: THREE.Vector3,
      to: THREE.Vector3,
      muzzle: () => THREE.Vector3 | null,
      window: THREE.Vector3 | null,
      exclude?: Parameters<Physics['ray']>[3],
      /** col silenziatore: niente lampo, solo uno sbuffo */
      quiet = false,
    ) {
      const shotgun = weapon === 'fucile';
      const dir = to.clone().sub(eye).normalize();
      const at = muzzle() ?? eye.clone().addScaledVector(dir, 0.7);
      // la pistola a piombini: niente lampo, fumo né bossoli, solo il segnetto dove arriva
      if (weapon === 'piombini')
        return impact(weapon, eye, dir, WEAPONS.piombini.range, false, exclude);

      if (!quiet) {
        // lampo, e la luce che riempie la stanza
        const flash = assetMesh('lampo-sparo', {
          variant: shotgun ? 'vampa' : 'lampo',
          rnd: Math.random,
        }).group;
        flash.position.copy(at);
        flash.quaternion
          .setFromUnitVectors(Z, dir)
          .multiply(new THREE.Quaternion().setFromAxisAngle(Z, rand(0, 6)));
        flash.scale.setScalar(shotgun ? 1.15 : 0.85);
        add(flash, { life: shotgun ? 0.1 : 0.07, grow: 3 });
        const col = new THREE.Vector3(1, 0.72, 0.36).multiplyScalar(shotgun ? 4.2 : 2.4);
        glows.push({
          l: {
            pos: at.clone().addScaledVector(dir, 0.25),
            col: col.clone(),
            range: shotgun ? 15 : 10,
          },
          col,
          t: 0,
          life: shotgun ? 0.2 : 0.13,
        });
      }

      // fumo: una nuvola davanti alla bocca, poi un filo che continua a uscire
      // le 9mm del colpo ne fanno poco e di lato: sparando a raffica il mirino non deve sparire
      const nine = weapon === 'pistola9' || weapon === 'mitra9';
      const off = nine
        ? dir.clone().cross(UP).normalize().multiplyScalar(0.8).setY(0.25)
        : new THREE.Vector3();
      for (let i = 0; i < (shotgun ? 7 : nine ? 1 : 3); i++)
        puff(
          at.clone().addScaledVector(dir, 0.12 + i * (shotgun ? 0.13 : 0.08)),
          shotgun ? rand(0.5, 1) : nine ? rand(0.12, 0.2) : rand(0.25, 0.4),
          nine ? rand(0.25, 0.4) : rand(0.6, shotgun ? 1.5 : 0.9),
          dir
            .clone()
            .multiplyScalar(rand(0.4, shotgun ? 1.8 : 0.9))
            .add(new THREE.Vector3(rand(-0.2, 0.2), rand(0.15, 0.4), rand(-0.2, 0.2)))
            .add(off),
        );
      if (!nine) smoking.push({ muzzle, t: shotgun ? 2.2 : 1.1, next: 0.12 });

      if (shotgun) {
        // la rosa dei pallini: la stessa su ogni schermo
        const rnd = mulberry32(
          hashSeed(Math.round(to.x * 100) * 7 + Math.round(to.z * 100), 'pallini'),
        );
        const side = dir.clone().cross(UP).normalize();
        const up = side.clone().cross(dir);
        for (let i = 0; i < 9; i++) {
          const a = rnd() * Math.PI * 2;
          const r = Math.sqrt(rnd()) * WEAPONS.fucile.spread * 0.75;
          const d = dir
            .clone()
            .addScaledVector(side, Math.cos(a) * r)
            .addScaledVector(up, Math.sin(a) * r)
            .normalize();
          impact(weapon, eye, d, WEAPONS.fucile.range, i === 0, exclude);
        }
      } else {
        const trail = assetMesh('scia-colpo').group;
        trail.position.copy(at);
        trail.quaternion.setFromUnitVectors(Z, dir.clone().negate());
        trail.scale.set(1, 1, Math.max(0.5, at.distanceTo(to)));
        scene.add(trail);
        bits.push({
          obj: trail,
          vel: new THREE.Vector3(),
          spin: new THREE.Vector3(),
          t: 0,
          life: 0.05,
          gravity: 0,
          grow: 0,
          size: 1,
        });
        impact(weapon, eye, dir, WEAPONS[weapon].range, true, exclude);
        // le 9mm buttano fuori il bossolo; la rivoltella li tiene nel tamburo
        if (weapon !== 'pistola' && window) eject(weapon, window, dir);
      }
    },
    /** la doppietta si apre: cadono i due bossoli */
    shells(at: THREE.Vector3, dir: THREE.Vector3) {
      for (let i = 0; i < 2; i++)
        eject(
          'fucile',
          at.clone().add(new THREE.Vector3(rand(-0.03, 0.03), 0, rand(-0.03, 0.03))),
          dir,
        );
    },
    update(dt: number) {
      for (const g of [...glows]) {
        g.t += dt;
        const k = Math.max(0, 1 - g.t / g.life);
        g.l.col.copy(g.col).multiplyScalar(k * k);
        if (!k) glows.splice(glows.indexOf(g), 1);
      }
      for (const s of stains)
        if (s.grow) {
          const k = Math.min(s.size, s.obj.scale.x + s.grow * dt);
          s.obj.scale.setScalar(k);
          if (k >= s.size) s.grow = 0;
        }
      for (const s of [...smoking]) {
        s.t -= dt;
        s.next -= dt;
        const at = s.next <= 0 && s.t > 0 ? s.muzzle() : null;
        if (at)
          puff(
            at,
            rand(0.1, 0.17),
            rand(0.5, 0.9),
            new THREE.Vector3(rand(-0.08, 0.08), rand(0.35, 0.55), rand(-0.08, 0.08)),
          );
        if (s.next <= 0) s.next = 0.11;
        if (s.t <= 0) smoking.splice(smoking.indexOf(s), 1);
      }
      for (const b of [...bits]) {
        b.t += dt;
        if (b.t > b.life) {
          kill(b);
          continue;
        }
        if (b.rest) continue;
        b.vel.y -= b.gravity * dt;
        // il fumo rallenta, le schegge no
        if (!b.gravity) b.vel.multiplyScalar(Math.max(0, 1 - 2.5 * dt));
        b.obj.position.addScaledVector(b.vel, dt);
        if (b.drip) {
          // la goccia si stira nel verso in cui va; a terra diventa una macchiolina
          const v = b.vel.length();
          if (v > 0.01) b.obj.quaternion.setFromUnitVectors(Z, b.vel.clone().divideScalar(v));
          b.obj.scale.set(b.size, b.size, b.size * (1 + Math.min(2.5, v * 0.25)));
          if (b.floor !== undefined && b.obj.position.y < b.floor + 0.01) {
            const p = b.obj.position.clone().setY(b.floor + 0.3);
            const hit = phys.rayHit(p, DOWN, 0.6, undefined, true);
            if (hit && hit.normal.y > 0.5 && b.size > 0.7)
              stain('schizzo', hit.point, hit.normal, b.size * rand(0.18, 0.3));
            kill(b);
          }
          continue;
        }
        b.obj.rotation.x += b.spin.x * dt;
        b.obj.rotation.y += b.spin.y * dt;
        b.obj.rotation.z += b.spin.z * dt;
        if (b.grow) {
          // cresce, e nell'ultimo terzo si sgonfia: la plastilina non sa diventare trasparente
          const k = b.t / b.life;
          const s = (b.size + b.grow * b.t) * (k > 0.66 ? (1 - k) * 3 : 1);
          b.obj.scale.setScalar(Math.max(0.01, s));
        }
        if (b.floor !== undefined && b.obj.position.y < b.floor + 0.01 && b.vel.y < 0) {
          b.obj.position.y = b.floor + 0.01;
          if (b.vel.y < -0.7) sfx.casing(arr(b.obj.position), b.shell === 'fucile');
          b.vel.set(b.vel.x * 0.5, -b.vel.y * 0.4, b.vel.z * 0.5);
          b.spin.multiplyScalar(0.5);
          if (b.vel.y < 0.35) {
            b.rest = true;
            b.obj.rotation.set(0, b.obj.rotation.y, 0);
          }
        }
      }
    },
    /** per le prove */
    get count() {
      return { bits: bits.length, holes: holes.length, stains: stains.length, glows: glows.length };
    },
    dispose() {
      for (const b of bits) scene.remove(b.obj);
      for (const h of holes) scene.remove(h);
      for (const s of stains) scene.remove(s.obj);
      stains.length = 0;
      bits.length = holes.length = glows.length = smoking.length = 0;
    },
  };
}

export type GunFx = ReturnType<typeof createGunFx>;
