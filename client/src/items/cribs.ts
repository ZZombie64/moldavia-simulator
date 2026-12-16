import * as THREE from 'three';
import { babyLook, bodyKey, buildingOf } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import type { ApartmentInfo } from '../world/apartments/apartment';
import type { Physics } from '../world/physics';
import type { ShotTarget } from '../combat/shooting';

// Le culle delle case (le mette world/apartments/furnish.ts nelle camere): non sono cotte nella casa ma disegnate a
// parte, come gli acquari, perché il bambino dentro si può prendere in braccio (chiunque, con R) e lanciare (solo
// il Forte). Uno per culla, e non tutti uguali: l'aspetto (BABY_LOOKS) lo sceglie la casa, sempre lo stesso per
// tutti. Il bambino preso diventa un ragdoll uguale a com'era nella culla (asset `neonato`, corpo e testa); la
// culla si ridisegna vuota. Chi manca lo dice il server (`world.bodies`, chiavi `neonato:<casa>.<n>`): resta fuori
// per tutta la notte, e la notte dopo è di nuovo nella culla.
// Col troppo rumore vicino piange (hear): lo dice al server chi fa rumore, e il server lo fa piangere per tutti
// (cry); piangendo fa rumore anche lui (lo conta il server).

/** com'è il bambino di una culla: babyLook in shared/src/trophies.ts, così anche il server ne riconosce i rari */
const lookOf = babyLook;
/** dove sta il bambino nella culla (davanti = +x, come l'asset) */
const BABY_AT = new THREE.Vector3(0, 0.95, 0);
/** fin dove arriva il rumore a un bambino (m): solo a bruciapelo (Davide), e quanto fastidio lo fa piangere */
const HEAR_R = 1;
const CRY_AT = 2;
/** ogni quanto (s) ricomincia il lamento, mentre piange */
const SOB_EVERY = 1.3;

export type Cribs = ReturnType<typeof createCribs>;

export function createCribs(
  scene: THREE.Scene,
  phys: Physics,
  apartments: ApartmentInfo[],
  isOpen: (building: number) => boolean,
) {
  const UP = new THREE.Vector3(0, 1, 0);
  const list = apartments.flatMap((apt) =>
    apt.cribs.map((at, c) => ({
      apt: apt.id,
      c,
      at,
      key: bodyKey('neonato', `${apt.id}.${c}`),
      /** com'è fatto: uguale per tutti, dalla casa e dal numero della culla */
      look: lookOf(`${apt.id}.${c}`),
      name: `${apt.id}.${c}`,
      /** non è più nella culla */
      gone: false,
      obj: null as THREE.Group | null,
    })),
  );
  type Crib = (typeof list)[number];
  const byKey = new Map(list.map((t) => [t.key, t]));
  const worldAt = (t: Crib) => BABY_AT.clone().applyAxisAngle(UP, t.at.yaw).add(t.at.pos);
  const draw = (t: Crib) => {
    if (t.obj) {
      t.obj.removeFromParent();
      t.obj.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    }
    // k.n della culla: com'è il bambino, -1 se è vuota
    const g = assetMesh('culla', { ...t.at.opts, n: t.gone ? -1 : t.look }).group;
    g.position.copy(t.at.pos);
    g.rotation.y = t.at.yaw;
    g.visible = isOpen(buildingOf(t.apt));
    scene.add(g);
    t.obj = g;
  };
  for (const t of list) draw(t);
  /** i bambini fuori dalla culla */
  const out = new Map<string, Ragdoll>();
  /** chi piange, fino a quando (s, orologio di performance), e fra quanto il prossimo lamento */
  const crying = new Map<string, { until: number; next: number }>();
  /** il fastidio del rumore, per bambino: cala da solo */
  const bother = new Map<string, number>();
  /** dov'è adesso un bambino (in braccio, per terra o nella culla); null se è sparito */
  const posOf = (t: Crib) => {
    const r = out.get(t.key);
    if (r) return r.torso.clone();
    return t.gone ? null : worldAt(t);
  };

  return {
    /** quelli da prendere: nella culla (case aperte) o già fuori, a terra; chiave e dove guardare */
    liftable: () => [
      ...list.flatMap((t) => (t.obj?.visible && !t.gone ? [{ key: t.key, pos: worldAt(t) }] : [])),
      ...[...out].map(([key, r]) => ({ key, pos: r.torso })),
    ],
    /** quelli fuori dalla culla: colpiti spariscono nel fumo rosso (lyingKid) */
    targets: (inCrib = false): ShotTarget[] => [
      ...[...out].map(([key, r]) => ({
        hit: { who: 'lyingKid' as const, key },
        parts: r.capsules(),
        slack: 0.25,
      })),
      // a piombini anche quelli ancora nella culla (Davide): li fa riaddormentare
      ...(inCrib
        ? list
            .filter((t) => t.obj?.visible && !t.gone && !out.has(t.key))
            .map((t) => {
              const p = worldAt(t);
              const side = new THREE.Vector3(0.16, 0, 0).applyAxisAngle(UP, t.at.yaw);
              return {
                hit: { who: 'lyingKid' as const, key: t.key },
                parts: [{ a: p.clone().sub(side), b: p.clone().add(side), r: 0.13 }],
                slack: 0.25,
              };
            })
        : []),
    ],
    /**
     * colpito: sparisce (lo dice il server) e non torna nella culla fino alla notte dopo. Torna dov'era, o null se
     * non era fuori (chi arriva dopo: la culla resta vuota)
     */
    vanish(key: string): THREE.Vector3 | null {
      const t = byKey.get(key);
      crying.delete(key);
      if (t && !t.gone) {
        t.gone = true;
        draw(t);
      }
      const r = out.get(key);
      if (!r) return null;
      const at = r.torso.clone();
      r.dispose();
      out.delete(key);
      return at;
    },
    rag: (key: string) => out.get(key) ?? null,
    /** esce dalla culla (se non è già fuori): il ragdoll col suo aspetto, uguale per tutti */
    take(key: string, push: (at: THREE.Vector3) => THREE.Vector3) {
      const was = out.get(key);
      if (was) return was;
      const t = byKey.get(key);
      if (!t) return null;
      t.gone = true;
      draw(t);
      // un po' sopra la culla: dentro il suo collisore schizzerebbe via
      const feet = worldAt(t).setY(t.at.pos.y + 1);
      const rag = createRagdoll(phys, scene, feet, t.at.yaw, { baby: t.look }, push(feet));
      out.set(key, rag);
      return rag;
    },
    /**
     * il mio rumore (amount, nell'ultimo mezzo secondo) da `at`: chi è vicino si innervosisce, e se è troppo
     * piange. Lo dice al server (cry), che lo fa piangere per tutti
     */
    hear(at: THREE.Vector3, amount: number, cry: (key: string, pos: THREE.Vector3) => void) {
      for (const t of list) {
        const p = posOf(t);
        let b = (bother.get(t.key) ?? 0) * 0.85;
        if (p && amount > 0 && Math.abs(p.y - at.y) < 2.2) {
          const d = p.distanceTo(at);
          if (d < HEAR_R) b += amount * (1 - d / HEAR_R);
        }
        if (b < 0.01) {
          bother.delete(t.key);
          continue;
        }
        bother.set(t.key, b);
        if (p && b >= CRY_AT && !crying.has(t.key)) {
          bother.set(t.key, 0);
          cry(t.key, p);
        }
      }
    },
    /** il server dice che piange (per secs secondi) */
    cry(key: string, secs: number) {
      if (!byKey.has(key)) return;
      const now = performance.now() / 1000;
      crying.set(key, { until: now + secs, next: now });
    },
    /** dov'è un bambino adesso (per i messaggi a schermo); null se è sparito */
    where: (key: string) => {
      const t = byKey.get(key);
      return t ? posOf(t) : null;
    },
    update(dt: number) {
      for (const r of out.values()) r.update(dt);
      const now = performance.now() / 1000;
      for (const [key, c] of crying) {
        const t = byKey.get(key);
        const p = t && posOf(t);
        if (!p || now > c.until) {
          crying.delete(key);
          continue;
        }
        if (now < c.next) continue;
        c.next = now + SOB_EVERY * (0.85 + Math.random() * 0.3);
        sfx.babyCry([p.x, p.y, p.z]);
      }
    },
    /**
     * nuova sessione (giorno o notte): tutti di nuovo nella culla, zitti; chi è fuori lo dice poi il server.
     * seed: il seme della notte (world.lootSeed), che sceglie com'è ogni bambino
     */
    reset(seed?: number) {
      for (const r of out.values()) r.dispose();
      out.clear();
      crying.clear();
      bother.clear();
      for (const t of list) {
        const look = seed === undefined ? t.look : lookOf(t.name, seed);
        if (t.gone || look !== t.look) {
          t.gone = false;
          t.look = look;
          draw(t);
        }
      }
    },
    /** sono cambiati i palazzi aperti */
    syncOpen() {
      for (const t of list) if (t.obj) t.obj.visible = isOpen(buildingOf(t.apt));
    },
    /** per le prove */
    debug: () =>
      list.map((t) => ({
        key: t.key,
        look: t.look,
        gone: t.gone,
        crying: crying.has(t.key),
        bother: +(bother.get(t.key) ?? 0).toFixed(2),
        pos: worldAt(t).toArray(),
      })),
  };
}
