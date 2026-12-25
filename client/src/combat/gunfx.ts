import * as THREE from 'three';
import { WEAPONS, hashSeed, mulberry32, type Weapon } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { clayDecal, clayMaterial, type RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import { quality } from '../render/quality';
import type { Smoke } from '../render/smoke';
import type { Physics } from '../world/physics';

// Tutto quello che si vede quando parte un colpo: lampo che illumina la stanza, scia, fumo che resta
// alla bocca, bossoli che rimbalzano, buchi nei muri, schegge, l'intonaco che continua a cadere. Uguale su ogni
// schermo (i pallini della doppietta si ricavano dalla traiettoria); niente di questo conta per il gioco.
// Fumo e polvere sono di render/smoke.ts; qui i pezzi che volano.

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
  /** cosa si sente quando batte per terra (se no è un bossolo) */
  clank?: (at: P3) => void;
  /** scheggia o scintilla: rimbalza senza rumore; la scintilla vola di punta e si allunga con la velocità */
  bit?: 'scheggia' | 'scintilla';
  /** di che forma è: la disegna quella, tutti i pezzi uguali insieme (le armi cadute no: stanno nella scena) */
  from?: Shape;
}
/** una forma e tutti i pezzi che ce l'hanno: un disegno solo a istanze, invece di uno per scheggia e per ombra */
interface Shape {
  draws: THREE.InstancedMesh[];
  /** quelli che si vedono: solo posto, verso e misura, non stanno nella scena */
  live: THREE.Object3D[];
  /** fori e macchie stanno fermi: si riscrivono solo quando cambiano */
  still: boolean;
  dirty: boolean;
}
/** di che cosa è fatto quello che si colpisce */
export type Surface = 'muro' | 'legno' | 'metallo' | 'vetro';

const MAX_HOLES = 48;
const MAX_STAINS = 140;
const MAX_SHELLS = 16;
/** armi, scudi e caricatori lasciati per terra */
const MAX_TOSSED = 14;
/** pezzetti in volo tutti insieme: oltre, spariscono i più vecchi */
const MAX_BITS = 240;
/** quanti pezzi della stessa forma insieme: i bossoli e le scie passano un po' il limite qui sopra */
const MAX_SAME = 320;
/** quanti buchi nel muro perdono ancora briciole */
const MAX_LEAKS = 7;
/** i pezzi dello scudo */
const PLASTIC: [string, string] = ['scudo-antisommossa', 'scheggia'];
/** il colore delle scintille */
const SPARK = new THREE.Vector3(1.3, 0.75, 0.3);
const PLASTER: RGB = [0.62, 0.59, 0.53];
const SAWDUST: RGB = [0.66, 0.52, 0.36];
const SOIL: RGB = [0.5, 0.41, 0.3];
const POWDER: RGB = [0.6, 0.59, 0.58];
const RED: RGB = [0.5, 0.05, 0.05];
const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const arr = (v: THREE.Vector3): P3 => [v.x, v.y, v.z];

/** a grafica bassa, la metà dei pezzetti */
const few = (n: number) => (quality().grain ? n : Math.ceil(n / 2));
/** un verso a caso, largo `side` e alto fra lo e hi */
const toss3 = (side: number, lo: number, hi: number) =>
  new THREE.Vector3(rand(-side, side), rand(lo, hi), rand(-side, side));

export function createGunFx(
  scene: THREE.Scene,
  phys: Physics,
  smoke: Smoke,
  /** il punto è per terra, fuori, sulla terra o sull'erba */
  soil: (at: THREE.Vector3) => boolean,
) {
  const bits: Bit[] = [];
  const holes: { obj: THREE.Object3D; from: Shape }[] = [];
  /** le forme già costruite: a raffica non se ne costruiscono di nuove */
  const shapes = new Map<string, Shape>();
  /** fuoco e scintille: più chiari di qualunque muro illuminato dal lampo, se no accanto sembrano spenti */
  const hot = clayMaterial({
    vertexColors: true,
    unlit: true,
    amp: 0,
    freq: 1,
    color: [3.2, 2.7, 2.2],
  });
  /** fori e macchie: vengono avanti di 5 cm (solo in profondità), perché fuori i muri si gonfiano fino a 4 */
  const flat = clayDecal({ vertexColors: true, pull: 0.05 });
  /** la forma numero n di `many`: si costruisce la prima volta che serve */
  const shape = (
    id: string,
    variant: string | undefined,
    fine: boolean,
    n: number,
    many: number,
  ) => {
    const key = `${id}|${variant}|${fine}|${n}`;
    let s = shapes.get(key);
    if (s) return s;
    const { group } = assetMesh(id, {
      variant,
      fine,
      rnd: many > 1 ? () => (n + 0.5) / many : undefined,
    });
    const lit = id !== 'lampo-sparo' && id !== 'scia-colpo' && variant !== 'scintilla';
    const still = id === 'foro-colpo' || variant === 'schizzo' || variant === 'pozza';
    const draws = (group.children as THREE.Mesh[]).map((part) => {
      const mat = still ? flat : lit ? (part.material as THREE.Material) : hot;
      const mesh = new THREE.InstancedMesh(part.geometry, mat, MAX_SAME);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.name = id;
      mesh.count = 0;
      mesh.visible = false;
      mesh.frustumCulled = false;
      // il fuoco e quello che è appiccicato al muro non fanno ombra
      mesh.userData.backdrop = still || !lit;
      scene.add(mesh);
      return mesh;
    });
    shapes.set(key, (s = { draws, live: [], still, dirty: false }));
    return s;
  };
  /** many: quante forme diverse ci sono */
  const take = (id: string, variant?: string, fine = false, many = 1) => {
    const from = shape(id, variant, fine, Math.floor(Math.random() * many), many);
    return { obj: new THREE.Object3D(), from };
  };
  const show = (obj: THREE.Object3D, from?: Shape) => {
    if (!from) return void scene.add(obj);
    from.live.push(obj);
    from.dirty = true;
  };
  const give = (obj: THREE.Object3D, from?: Shape) => {
    if (from) {
      from.live.splice(from.live.indexOf(obj), 1);
      from.dirty = true;
      return;
    }
    // un'arma caduta è solo sua: senza dispose la sua forma resterebbe sulla scheda video
    scene.remove(obj);
    obj.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
  };
  /** i pezzi dove sono adesso, passati alla scheda video */
  const draw = () => {
    for (const s of shapes.values()) {
      if (!s.dirty && (s.still || !s.live.length)) continue;
      s.dirty = false;
      const n = Math.min(MAX_SAME, s.live.length);
      for (let i = 0; i < n; i++) s.live[i]!.updateMatrix();
      for (const m of s.draws) {
        for (let i = 0; i < n; i++) m.setMatrixAt(i, s.live[i]!.matrix);
        m.count = n;
        m.visible = n > 0;
        m.instanceMatrix.clearUpdateRanges();
        m.instanceMatrix.addUpdateRange(0, n * 16);
        m.instanceMatrix.needsUpdate = true;
      }
    }
  };
  /** di che cosa è fatto un punto (la banca lo sa); null: non si sa */
  let surface: ((at: THREE.Vector3) => Surface | null) | null = null;
  /** schizzi e pozze di sangue: restano lì per la notte, i più vecchi spariscono */
  const stains: { obj: THREE.Object3D; from: Shape; size: number; grow: number }[] = [];
  const stain = (
    variant: 'schizzo' | 'pozza',
    point: THREE.Vector3,
    normal: THREE.Vector3,
    size: number,
    slow = 0,
  ) => {
    const { obj, from } = take('sangue', variant, true, variant === 'pozza' ? 3 : 5);
    obj.position.copy(point).addScaledVector(normal, 0.004);
    obj.quaternion.setFromUnitVectors(X, normal);
    // per terra si gira a caso; sul muro no, se no le colature andrebbero in su
    if (normal.y > 0.5)
      obj.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(X, rand(0, 6)));
    obj.scale.setScalar(slow ? 0.05 : size);
    show(obj, from);
    stains.push({ obj, from, size, grow: slow ? size / slow : 0 });
    if (stains.length > MAX_STAINS) {
      const old = stains.shift()!;
      give(old.obj, old.from);
    }
  };
  /** lampi di luce: si spengono in un soffio */
  const glows: { l: PointLight; col: THREE.Vector3; t: number; life: number }[] = [];
  /** intonaco che continua a cadere da un buco: da dove, per quanto */
  const leaks: { at: THREE.Vector3; out: THREE.Vector3; floor: number; t: number; next: number }[] =
    [];
  /** canne che fumano ancora: da dove, per quanto */
  const smoking: { muzzle: () => THREE.Vector3 | null; t: number; next: number }[] = [];

  /** un lampo di luce che si spegne da solo */
  const glow = (pos: THREE.Vector3, col: THREE.Vector3, range: number, life: number) =>
    glows.push({ l: { pos, col: col.clone(), range }, col, t: 0, life });

  const add = (obj: THREE.Object3D, o: Partial<Bit> & { life: number }) => {
    show(obj, o.from);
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
    if (bits.length > MAX_BITS) {
      const old = bits.find((x) => !x.shell && !x.clank);
      if (old) kill(old);
    }
    return b;
  };
  /** bossolo: salta fuori, rimbalza tintinnando e resta per terra */
  const eject = (weapon: Weapon, at: THREE.Vector3, dir: THREE.Vector3) => {
    const { obj: g, from } = take('bossolo', weapon === 'fucile' ? 'fucile' : 'pistola', true);
    g.scale.setScalar(1.5);
    g.position.copy(at);
    const side = dir.clone().cross(UP).normalize();
    const vel = side
      .multiplyScalar(weapon === 'fucile' ? rand(-0.5, 0.5) : rand(1.4, 2.1))
      .addScaledVector(dir, weapon === 'fucile' ? -1.1 : -0.4);
    vel.y = weapon === 'fucile' ? 1.4 : rand(1.6, 2.3);
    add(g, {
      from,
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
    give(b.obj, b.from);
    bits.splice(bits.indexOf(b), 1);
  };
  const under = (at: THREE.Vector3) => at.y - phys.ray(at, DOWN, 4);
  /** n pezzetti che saltano da at verso out, sparpagliati: cadono, rimbalzano e restano lì un po' */
  const chips = (
    at: THREE.Vector3,
    out: THREE.Vector3,
    n: number,
    what: [id: string, variant: string],
    o: {
      speed?: number;
      spread?: number;
      size?: number;
      life?: number;
      spark?: boolean;
      floor?: number;
    } = {},
  ) => {
    const { speed = 2.4, spread = 1.4, size = 1, spark = false } = o;
    const { life = spark ? 0.6 : 5, floor = under(at) } = o;
    for (let i = 0; i < few(n); i++) {
      const { obj: g, from } = take(what[0], what[1], false, spark ? 1 : 3);
      g.position.copy(at);
      const vel = out
        .clone()
        .multiplyScalar(speed * rand(0.4, 1.5))
        .add(toss3(spread, 0.1, spread * 1.5));
      // tante briciole e qualche pezzo grosso
      const s = size * (spark ? rand(0.7, 1.3) : 0.45 + 1.1 * Math.random() ** 2.5);
      g.scale.setScalar(s);
      add(g, {
        from,
        life: life * rand(0.6, 1.3),
        vel,
        gravity: 9.8,
        size: s,
        floor,
        bit: spark ? 'scintilla' : 'scheggia',
        spin: spark ? new THREE.Vector3() : toss3(15, -15, 15),
      });
    }
  };
  /** quanta polvere c'è già per aria: a raffica se ne aggiunge sempre meno, se no non si vede più a chi si spara */
  let stirred = 0;
  /** la polvere di un colpo: lo sbuffo che salta fuori, e quella che resta per aria e scende piano */
  const dust = (at: THREE.Vector3, out: THREE.Vector3, color: RGB, k: number, hang: number) => {
    const thin = 1 / (1 + stirred);
    stirred += k * 0.8;
    smoke.puff(at, {
      from: 0.1 * k,
      to: 0.85 * k,
      life: rand(0.8, 1.2),
      vel: out
        .clone()
        .multiplyScalar(2.6)
        .add(toss3(0.3, 0, 0.5)),
      color,
      thick: 0.6 * thin,
      drag: 4.5,
      lift: -0.1,
    });
    for (let i = 0; i < Math.round(hang * thin); i++)
      smoke.puff(at, {
        from: 0.12 * k,
        to: rand(0.7, 1.2) * k,
        life: rand(2.6, 4.6),
        vel: out
          .clone()
          .multiplyScalar(rand(0.5, 1.6))
          .add(toss3(0.35, -0.1, 0.4)),
        color,
        thick: 0.22,
        drag: 2,
        lift: -0.09,
        floor: under(at),
      });
  };

  /** una lastra larga w e alta h va in pezzi: i cocci cadono dalle due parti (il muro di vetro sta lungo x) */
  const glass = (at: THREE.Vector3, w: number, h: number) => {
    for (let i = 0; i < few(46); i++) {
      const { obj: g, from } = take('vetro-sportello', 'scheggia', true);
      g.position.set(at.x + rand(-w, w) / 2, at.y + rand(-h, h) / 2, at.z);
      g.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
      const size = 0.5 + 1.7 * Math.random() ** 2;
      g.scale.setScalar(size);
      const vel = new THREE.Vector3(rand(-0.7, 0.7), rand(-0.5, 1.2), rand(-1.8, 1.8));
      // chi vola corto resta sul bancone, chi vola lungo cade per terra: ognuno col suo pavimento
      const floor = under(g.position.clone().addScaledVector(vel, 0.5).setY(at.y));
      add(g, {
        from,
        life: rand(7, 12),
        vel,
        gravity: 9.8,
        size,
        floor,
        bit: 'scheggia',
        spin: toss3(9, -9, 9),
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
    const dirt = fixed && normal.y > 0.7 && soil(point);
    // dove nessuno lo sa: quello che sta fermo è intonaco, quello che si sposta è ferro
    const known = fixed ? (surface?.(point) ?? null) : null;
    const made = known ?? (fixed ? 'muro' : 'metallo');
    if (fixed && !dirt && made !== 'vetro') {
      const kind =
        made === 'legno' ? 'legno' : made === 'metallo' ? 'ferro' : shotgun ? 'fucile' : 'pistola';
      const { obj: hole, from: pile } = take('foro-colpo', kind, true, 4);
      if (shotgun && kind !== 'fucile') hole.scale.setScalar(0.6);
      hole.position.copy(point).addScaledVector(normal, 0.006);
      hole.quaternion.setFromUnitVectors(X, normal);
      // il legno si strappa lungo la vena, che sta in verticale; il resto si gira a caso
      if (kind !== 'legno')
        hole.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(X, rand(0, 6)));
      show(hole, pile);
      holes.push({ obj: hole, from: pile });
      if (holes.length > MAX_HOLES) {
        const old = holes.shift()!;
        give(old.obj, old.from);
      }
    }
    const p = point.clone().addScaledVector(normal, 0.03);
    const n = shotgun ? 2 : 7;
    if (dirt) {
      chips(p, normal, n, ['scheggia', 'intonaco'], { size: 0.6, life: 2 });
      dust(p, normal, SOIL, shotgun ? 0.6 : 0.8, loud ? 2 : 0);
    } else if (made === 'metallo') {
      // le scintille scappano di striscio, dalla parte dove andava il colpo
      const skip = dir.clone().reflect(normal).multiplyScalar(0.6).add(normal).multiplyScalar(0.7);
      chips(p, skip, shotgun ? 3 : 12, ['scheggia', 'scintilla'], {
        speed: 4.5,
        spread: 2,
        spark: true,
      });
      // rischiarano il ferro attorno (della rosa dei pallini, uno solo)
      if (loud) glow(p.clone().addScaledVector(normal, 0.15), SPARK.clone(), 2.6, 0.2);
      smoke.puff(p, {
        from: 0.04,
        to: 0.26,
        life: 0.6,
        vel: normal.clone().multiplyScalar(0.4),
        thick: 0.3,
      });
    } else if (made === 'legno') {
      chips(p, normal, n + 2, ['scheggia', 'legno'], { size: 1.1 });
      dust(p, normal, SAWDUST, 0.42, loud ? 1 : 0);
    } else if (made === 'vetro')
      chips(p, normal, n, ['vetro-sportello', 'scheggia'], { speed: 1.8, size: 0.7, life: 5 });
    else {
      chips(p, normal, n, ['scheggia', 'intonaco'], { life: 7 });
      dust(p, normal, PLASTER, shotgun ? 0.7 : 1, loud ? 3 : 0);
      // il muro è vecchio: dal buco continua a venire giù roba
      if (loud && normal.y < 0.5 && leaks.length < few(MAX_LEAKS))
        leaks.push({ at: p, out: normal.clone(), floor: under(p), t: rand(1.4, 2.6), next: 0.15 });
    }
    if (!loud) return;
    if (known === 'legno' || known === 'vetro') sfx.chip(arr(point), known);
    else sfx.impact(arr(point), made === 'metallo');
  };

  /**
   * gocce che partono da at: base è la spinta comune, spread quanto si sparpagliano. Volano allungate e dove cadono
   * lasciano una macchiolina (fino a 4 m più in basso)
   */
  const drops = (at: THREE.Vector3, n: number, base: THREE.Vector3, spread: number, up: number) => {
    const floor = at.y - phys.ray(at, DOWN, 4);
    for (let i = 0; i < n; i++) {
      const { obj: g, from } = take('sangue', 'goccia');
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
      add(g, { from, life: 2.5, vel, gravity: 9.8, size: s, floor, drip: true });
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
    /** pezzetti che saltano, per chi rompe altro: trapano, teca, urti (scintille con spark) */
    chips,
    /** la banca dice di che cosa sono fatti i suoi mobili (null: si torna a non saperlo) */
    set surface(f: ((at: THREE.Vector3) => Surface | null) | null) {
      surface = f;
    },
    /** un colpo fermato in `at` che andava verso dir: scintille sulla corazza, schegge di plastica sullo scudo */
    blocked(at: THREE.Vector3, dir: THREE.Vector3, on: 'scudo' | 'corazza') {
      const back = dir.clone().negate();
      const hard = on === 'corazza';
      chips(at, back, hard ? 13 : 4, ['scheggia', 'scintilla'], {
        speed: hard ? 4.5 : 3,
        spread: hard ? 2.6 : 1.6,
        life: 0.5,
        spark: true,
      });
      if (hard) glow(at.clone().addScaledVector(back, 0.2), SPARK.clone(), 2.6, 0.2);
      else chips(at, back, 4, PLASTIC, { speed: 2.2, size: 0.25, life: 3 });
      smoke.puff(at, {
        from: 0.04,
        to: hard ? 0.25 : 0.4,
        life: 0.5,
        vel: back.multiplyScalar(0.6),
        thick: 0.35,
      });
      sfx.block(arr(at), on);
    },
    /** lo scudo che si spacca, o la visiera che salta: pezzi dappertutto */
    burst(at: THREE.Vector3, on: 'scudo' | 'corazza') {
      const shield = on === 'scudo';
      for (let i = 0; i < (shield ? 20 : 14); i++) {
        const p = at.clone();
        if (shield) p.add(new THREE.Vector3(rand(-0.3, 0.3), rand(-0.5, 0.5), rand(-0.3, 0.3)));
        chips(p, UP, 1, shield ? PLASTIC : ['scheggia', 'scintilla'], {
          speed: 1.4,
          spread: 2.8,
          size: shield ? 0.8 : 1.3,
          life: shield ? 6 : 1,
          spark: !shield,
        });
      }
      smoke.puff(at, {
        from: 0.2,
        to: 1,
        life: 0.9,
        vel: new THREE.Vector3(0, 0.4, 0),
        thick: 0.4,
      });
      sfx.burst(arr(at), on);
    },
    /** qualcosa che cade di mano (un'arma, uno scudo, un caricatore) e resta per terra; posto e verso li ha già obj */
    toss(obj: THREE.Object3D, vel: THREE.Vector3, clank: (at: P3) => void) {
      add(obj, {
        life: 40,
        vel,
        gravity: 9.8,
        spin: new THREE.Vector3(rand(-6, 6), rand(-4, 4), rand(-6, 6)),
        floor: obj.position.y - phys.ray(obj.position, DOWN, 4) + 0.03,
        clank,
      });
      const down = bits.filter((b) => b.clank);
      if (down.length > MAX_TOSSED) kill(down[0]!);
    },
    /** un colpo che prende qualcuno in `at`, andando verso dir: spruzzo, gocce, e schizzi su quello che c'è dietro */
    blood(at: THREE.Vector3, dir: THREE.Vector3, k = 1) {
      // lo spruzzo che esce dietro, veloce, e le gocce che cadono davanti (dal foro d'entrata)
      drops(at, Math.round(22 * k), dir.clone().multiplyScalar(5), 1.4, 2.4);
      drops(at, Math.round(8 * k), dir.clone().multiplyScalar(-1.2), 0.6, 1);
      // la nuvoletta: appena un soffio, e passa subito
      for (let i = 0; i < 2 + k; i++)
        smoke.puff(at, {
          from: 0.06,
          to: rand(0.3, 0.5),
          life: rand(0.25, 0.45),
          vel: dir
            .clone()
            .multiplyScalar(rand(1, 4))
            .add(toss3(0.5, -0.2, 0.6)),
          color: RED,
          thick: 0.5,
          drag: 5,
          lift: -0.6,
        });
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
    /** l'acquario spaccato: vetri e acqua che si rovesciano (at: il centro della vasca) */
    water(at: THREE.Vector3) {
      const floor = at.y - 0.86;
      chips(at, UP, 18, ['vetro-sportello', 'scheggia'], { speed: 0.8, size: 0.7, life: 9, floor });
      for (let i = 0; i < few(54); i++) {
        const { obj: g, from } = take('scheggia', 'acqua');
        g.position.copy(at).add(toss3(0.3, -0.2, 0.2));
        const s = rand(0.6, 2.2);
        g.scale.setScalar(s);
        add(g, {
          from,
          life: rand(0.5, 1.1),
          vel: toss3(1.9, -0.4, 2),
          gravity: 9.8,
          size: s,
          floor,
          bit: 'scintilla',
        });
      }
      // l'onda che viene giù e si allarga sul pavimento
      for (let i = 0; i < 12; i++)
        smoke.puff(at.clone().add(toss3(0.25, -0.2, 0.1)), {
          from: 0.25,
          to: rand(0.9, 1.5),
          life: rand(0.6, 1.1),
          vel: toss3(1.6, -2.6, -0.4),
          color: [0.66, 0.78, 0.8],
          thick: 0.42,
          lift: -2,
          floor,
          flat: 0.4,
        });
    },
    /** ferro che morde ferro (trapano, telecamera spaccata): scintille verso out, e qualche sbuffo di fumo */
    sparks(
      at: THREE.Vector3,
      out: THREE.Vector3,
      n: number,
      o: { smoke?: number; dark?: boolean } = {},
    ) {
      chips(at, out, n, ['scheggia', 'scintilla'], {
        speed: 2.6,
        spread: 1.1,
        life: 0.55,
        spark: true,
      });
      if (n) glow(at.clone().addScaledVector(out, 0.12), SPARK.clone(), 2.4, 0.14);
      for (let i = 0; i < (o.smoke ?? 0); i++)
        smoke.puff(at, {
          from: 0.12,
          to: rand(0.5, 0.95),
          life: rand(1.2, 2.4),
          vel: out
            .clone()
            .multiplyScalar(0.3)
            .add(toss3(0.12, 0.2, 0.6)),
          color: o.dark ? [0.3, 0.29, 0.28] : [0.7, 0.7, 0.7],
          thick: o.dark ? 0.8 : 0.55,
          lift: 0.3,
        });
    },
    /** un muro che salta verso out: lampo, scintille, calcinacci in volo e una nuvola che riempie la stanza */
    blast(at: THREE.Vector3, out: THREE.Vector3) {
      for (let i = 0; i < 3; i++) {
        const { obj: g, from } = take('lampo-sparo', 'vampa', false, 3);
        const way = out
          .clone()
          .add(toss3(i ? 0.8 : 0.1, -0.2, 0.7))
          .normalize();
        g.position.copy(at).addScaledVector(out, 0.1);
        g.quaternion.setFromUnitVectors(Z, way);
        g.scale.setScalar(i ? 1.6 : 2.6);
        add(g, { from, life: rand(0.12, 0.2), grow: 5 });
      }
      glow(at.clone().addScaledVector(out, 0.6), new THREE.Vector3(5, 3.1, 1.4), 14, 0.4);
      chips(at, out, 16, ['scheggia', 'scintilla'], {
        speed: 5,
        spread: 3,
        life: 0.9,
        spark: true,
      });
      chips(at, out, 40, ['scheggia', 'intonaco'], { speed: 5, spread: 2.6, size: 1.7, life: 12 });
      const floor = under(at);
      for (let i = 0; i < 16; i++) {
        const dark = i % 4 === 0;
        smoke.puff(at.clone().add(toss3(0.5, -0.9, 0.9)), {
          from: 0.45,
          to: rand(1.5, 2.5),
          life: rand(2.2, 4.6),
          vel: out
            .clone()
            .multiplyScalar(rand(1.5, 6))
            .add(toss3(1.4, -0.3, 1.2)),
          color: dark ? [0.26, 0.24, 0.23] : PLASTER,
          thick: dark ? 0.7 : 0.62,
          drag: 2.8,
          lift: -0.05,
          floor,
        });
      }
    },
    /** la mina: fiammata, terra e intonaco per aria, e una nuvola che ci mette a posarsi */
    boom(at: THREE.Vector3) {
      const mid = at.clone().setY(at.y + 0.35);
      for (let i = 0; i < 4; i++) {
        const { obj: g, from } = take('lampo-sparo', 'vampa', false, 3);
        const way = toss3(i ? 0.9 : 0.1, 0.7, 1).normalize();
        g.position.copy(at).addScaledVector(way, 0.15);
        g.quaternion.setFromUnitVectors(Z, way);
        g.scale.setScalar(i ? 1.7 : 2.6);
        add(g, { from, life: rand(0.12, 0.2), grow: 5 });
      }
      glow(
        mid.clone().setY(at.y + 0.8),
        new THREE.Vector3(1, 0.62, 0.28).multiplyScalar(5),
        16,
        0.45,
      );
      chips(mid, UP, 14, ['scheggia', 'scintilla'], {
        speed: 5,
        spread: 4,
        life: 0.9,
        spark: true,
      });
      chips(mid, UP, 34, ['scheggia', 'intonaco'], { speed: 4, spread: 3.2, size: 1.6, life: 10 });
      // la colonna scura al centro, e l'anello di polvere che corre per terra
      for (let i = 0; i < 9; i++)
        smoke.puff(mid, {
          from: 0.5,
          to: rand(1.4, 2.4),
          life: rand(1.8, 3.6),
          vel: toss3(1.6, 1, 6),
          color: i % 3 ? [0.4, 0.37, 0.34] : [0.24, 0.22, 0.21],
          thick: 0.7,
          drag: 3,
          lift: 0.15,
        });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + rand(-0.2, 0.2);
        smoke.puff(mid, {
          from: 0.4,
          to: rand(1.4, 2),
          life: rand(2.5, 4.5),
          vel: new THREE.Vector3(Math.cos(a), 0.05, Math.sin(a)).multiplyScalar(rand(4, 7)),
          color: PLASTER,
          thick: 0.4,
          drag: 3.2,
          lift: -0.1,
          floor: at.y,
          flat: 0.6,
        });
      }
      // dal soffitto viene giù l'intonaco, per un pezzo
      const up = phys.ray(mid, UP, 5);
      if (up < 5)
        for (let i = 0; i < 4; i++) {
          const top = mid
            .clone()
            .add(toss3(1.3, 0, 0))
            .setY(mid.y + up - 0.1);
          leaks.push({
            at: top,
            out: DOWN.clone(),
            floor: at.y,
            t: rand(2.5, 5),
            next: rand(0.2, 0.6),
          });
        }
    },
    smoke,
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
        const { obj: flash, from: pile } = take(
          'lampo-sparo',
          shotgun ? 'vampa' : 'lampo',
          false,
          3,
        );
        const smg = weapon === 'mitra9';
        // la mitraglietta fa vampe corte, le pistole una piena
        const big = shotgun ? 1.15 : smg ? rand(0.5, 0.75) : 0.9;
        flash.position.copy(at);
        flash.quaternion
          .setFromUnitVectors(Z, dir)
          .multiply(new THREE.Quaternion().setFromAxisAngle(Z, rand(0, 6)));
        flash.scale.setScalar(big);
        add(flash, { from: pile, life: shotgun ? 0.1 : smg ? 0.05 : 0.07, grow: 3 });
        const col = new THREE.Vector3(1, 0.72, 0.36).multiplyScalar(shotgun ? 4.2 : 2.4);
        glow(at.clone().addScaledVector(dir, 0.25), col, shotgun ? 15 : 10, shotgun ? 0.2 : 0.13);
      }

      // fumo: esce di corsa, si ferma e si apre; poi un filo che continua a uscire
      // le 9mm del colpo ne fanno poco e di lato: sparando a raffica il mirino non deve sparire
      const nine = weapon === 'pistola9' || weapon === 'mitra9';
      const off = nine
        ? dir.clone().cross(UP).normalize().multiplyScalar(1.1).setY(0.25)
        : new THREE.Vector3();
      const [n, thick] = shotgun ? [8, 0.3] : nine ? [1, 0.2] : [3, 0.32];
      for (let i = 0; i < n; i++)
        smoke.puff(at.clone().addScaledVector(dir, 0.05 + i * 0.05), {
          from: shotgun ? 0.14 : 0.06,
          to: shotgun ? rand(0.7, 1.15) : nine ? 0.28 : rand(0.4, 0.6),
          life: shotgun ? rand(1.1, 2.4) : nine ? rand(0.4, 0.6) : rand(0.9, 1.6),
          vel: dir
            .clone()
            .multiplyScalar(shotgun ? 1.5 + i * 0.8 : nine ? 0.6 : 0.8 + i * 0.9)
            .add(toss3(shotgun ? 0.7 : 0.15, 0.1, shotgun ? 0.9 : 0.35))
            .add(off),
          color: POWDER,
          thick,
          drag: 3.4,
          lift: 0.12,
        });
      if (!nine) smoking.push({ muzzle, t: shotgun ? 2.6 : 1.4, next: 0.12 });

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
        const { obj: trail, from: pile } = take('scia-colpo');
        trail.position.copy(at);
        trail.quaternion.setFromUnitVectors(Z, dir.clone().negate());
        trail.scale.set(1, 1, Math.max(0.5, at.distanceTo(to)));
        show(trail, pile);
        bits.push({
          from: pile,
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
          s.from.dirty = true;
          if (k >= s.size) s.grow = 0;
        }
      for (const s of [...smoking]) {
        s.t -= dt;
        s.next -= dt;
        const at = s.next <= 0 && s.t > 0 ? s.muzzle() : null;
        if (at)
          smoke.puff(at, {
            from: 0.025,
            to: rand(0.16, 0.28),
            life: rand(0.8, 1.4),
            vel: toss3(0.06, 0.25, 0.4),
            color: POWDER,
            thick: 0.32,
            drag: 1,
          });
        if (s.next <= 0) s.next = 0.09;
        if (s.t <= 0) smoking.splice(smoking.indexOf(s), 1);
      }
      stirred *= Math.exp(-dt * 0.9);
      for (const l of [...leaks]) {
        l.t -= dt;
        l.next -= dt;
        if (l.next <= 0) {
          l.next = rand(0.05, 0.22);
          chips(l.at, l.out, 1, ['scheggia', 'intonaco'], {
            speed: 0.25,
            spread: 0.12,
            size: 0.6,
            life: 5,
            floor: l.floor,
          });
          if (Math.random() < 0.4)
            smoke.puff(l.at, {
              from: 0.04,
              to: rand(0.25, 0.5),
              life: rand(1.6, 2.8),
              vel: l.out
                .clone()
                .multiplyScalar(0.12)
                .add(toss3(0.05, -0.5, -0.2)),
              color: PLASTER,
              thick: 0.26,
              drag: 0.8,
              lift: -0.12,
              floor: l.floor,
            });
        }
        if (l.t <= 0) leaks.splice(leaks.indexOf(l), 1);
      }
      for (const b of [...bits]) {
        b.t += dt;
        if (b.t > b.life) {
          kill(b);
          continue;
        }
        // le schegge per terra alla fine si rimpiccioliscono, invece di sparire di colpo
        if (b.bit === 'scheggia' && b.life - b.t < 0.4)
          b.obj.scale.setScalar(b.size * Math.max(0.01, (b.life - b.t) / 0.4));
        if (b.rest) continue;
        b.vel.y -= b.gravity * dt;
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
        if (b.bit === 'scintilla') {
          // di punta, lunga quanto corre, e si spegne
          const v = b.vel.length();
          if (v > 0.01) b.obj.quaternion.setFromUnitVectors(Z, b.vel.clone().divideScalar(v));
          const s = b.size * (1 - (b.t / b.life) ** 3);
          b.obj.scale.set(s, s, s * (0.3 + Math.min(0.9, v * 0.2)));
          if (b.floor !== undefined && b.obj.position.y < b.floor + 0.01 && b.vel.y < 0) {
            b.obj.position.y = b.floor + 0.01;
            b.vel.set(b.vel.x * 0.7, -b.vel.y * 0.45, b.vel.z * 0.7);
          }
          continue;
        }
        b.obj.rotation.x += b.spin.x * dt;
        b.obj.rotation.y += b.spin.y * dt;
        b.obj.rotation.z += b.spin.z * dt;
        if (b.grow) {
          // il lampo cresce, e nell'ultimo terzo si sgonfia
          const k = b.t / b.life;
          const s = (b.size + b.grow * b.t) * (k > 0.66 ? (1 - k) * 3 : 1);
          b.obj.scale.setScalar(Math.max(0.01, s));
        }
        if (b.floor !== undefined && b.obj.position.y < b.floor + 0.01 && b.vel.y < 0) {
          b.obj.position.y = b.floor + 0.01;
          if (b.vel.y < -0.7 && !b.bit) {
            if (b.clank) b.clank(arr(b.obj.position));
            else sfx.casing(arr(b.obj.position), b.shell === 'fucile');
          }
          b.vel.set(b.vel.x * 0.5, -b.vel.y * 0.4, b.vel.z * 0.5);
          b.spin.multiplyScalar(0.5);
          if (b.vel.y < 0.35) {
            b.rest = true;
            // un'arma si corica sul fianco, un bossolo è già steso
            b.obj.rotation.set(0, b.obj.rotation.y, b.clank ? Math.PI / 2 : 0);
          }
        }
      }
      draw();
    },
    /** per le prove */
    get count() {
      return {
        bits: bits.length,
        holes: holes.length,
        stains: stains.length,
        glows: glows.length,
        smoke: smoke.count,
      };
    },
    dispose() {
      for (const b of bits) if (!b.from) give(b.obj);
      for (const s of shapes.values())
        for (const m of s.draws) {
          scene.remove(m);
          m.geometry.dispose();
          m.dispose();
        }
      shapes.clear();
      stains.length = 0;
      bits.length = holes.length = glows.length = smoking.length = leaks.length = 0;
      smoke.clear();
    },
  };
}

export type GunFx = ReturnType<typeof createGunFx>;
