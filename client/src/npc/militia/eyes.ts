import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { PlayerState } from '@game/shared';
import { DARK, LIGHTS_OFF, LIT, takes, wonder } from './doubt';
import { CAR_SIGHT, type MilitiaDeps, type Ride, type Sim, crewOf } from './kit';
import type { Patrols } from './patrols';
import type { Squad } from './squad';

export const SIGHT = 14;
/** chi insegue in macchina tiene d'occhio la preda da più lontano */
export const CHASE_SIGHT = 65;

/** una macchina ferma e nascosta si nota la metà */
export const STILL_SIGHT = 0.5;
/** il fascio della torcia degli agenti (mezzo angolo) */
export const BEAM_COS = Math.cos((18 * Math.PI) / 180);

export const FOV_COS = Math.cos((65 * Math.PI) / 180);
export const HEAR = 3.5;
/**
 * Per le scale: chi scappa su o giù dentro un palazzo si sente dai passi. Finché è entro STAIR_EAR piani e non va piano
 * o accovacciato, gli stanno dietro anche senza vederlo, per STAIR_CHASE secondi al massimo dall'ultima volta.
 */
export const STAIR_EAR = 2.3 * 2.8;

/** chi è visto entrare nell'armadio: per quanto se lo ricordano (s) */
export const HIDE_MEMORY = 45;

/** chi intravede, a che punto della vista (1: al limite), e su quale mezzo */
interface Glimpse {
  p: PlayerState & { self?: boolean };
  k: number;
  ride?: Ride['key'];
}

/** Cosa vedono e sentono: linea di vista, chi si nasconde sotto i loro occhi, i passi per le scale. */
export function createEyes(d: MilitiaDeps, squad: Squad, patrols: Patrols) {
  const { caught, rideOf, sims, st, tracks } = squad;
  const { cars } = patrols;
  const { phys, nav } = d;

  /** chi è stato visto entrare nell'armadio, fino a quando se lo ricordano */
  const sawHide = new Map<string, number>();
  /** chi era già nascosto al passo prima (per sapere chi ci è appena entrato) */
  const wasHidden = new Set<string>();

  /**
   * Il capo: vede qualcuno? (Fred a piedi passa per un passante, se non porta niente di grosso; sul motorino no)
   * Di notte si vede poco: chi tiene la torcia accesa si fa vedere da più lontano, chi va
   * accovacciato da meno; dentro il fascio della torcia dell'agente si vede meglio.
   */
  function glimpse(s: Sim, only?: string | null): Glimpse | null {
    const eye = s.pos.clone().setY(s.pos.y + (s.seat !== null ? 1.4 : 1.6));
    const fwd = new THREE.Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw));
    let best: Glimpse | null = null;
    let bd = Infinity;
    const own = cars.get(crewOf(s.id))?.solid.body.handle;
    const shield = d.seeThrough();
    // né la propria macchina né la roba che uno si trascina davanti fanno da riparo
    const skip = (c: RAPIER.Collider) =>
      c.handle === shield || (own !== undefined && c.parent()?.handle === own);
    for (const p of d.players()) {
      if (only && p.id !== only) continue;
      if (p.arrested || caught.has(p.id) || p.hidden || p.pos[1] < -50) continue;
      const gc = rideOf(p.id);
      const inCar = !!gc;
      if (p.role === 'fred' && !p.carry && !inCar && s.chasing !== p.id) continue;
      // e il mezzo della banda non nasconde chi ci sta sopra
      const skipBoth = (c: RAPIER.Collider) =>
        skip(c) || (gc?.body !== undefined && c.parent()?.handle === gc.body);
      // in macchina si guarda il tetto (la macchina stessa non nasconde chi c'è dentro)
      const head = gc
        ? gc.pos.clone().setY(gc.pos.y + gc.top)
        : new THREE.Vector3(p.pos[0], p.pos[1] + 1.5, p.pos[2]);
      const to = head.clone().sub(eye);
      const dist = to.length();
      const facing = to.clone().setY(0).normalize().dot(fwd);
      let sight = inCar ? CAR_SIGHT : SIGHT;
      if (inCar && s.seat !== null && s.crew.drive?.why === 'chase') sight = CHASE_SIGHT;
      // fermi in un angolo, dopo averli persi: passano vicino e non vi notano
      if (gc && Math.abs(gc.speed) < 1 && (s.crew.drive?.quarry?.lost ?? 9) > 1.5)
        sight *= STILL_SIGHT;
      // a fari spenti si sparisce molto prima
      if (gc?.dark) sight *= sight === CHASE_SIGHT ? LIGHTS_OFF.chase : LIGHTS_OFF.look;
      if (!inCar) {
        if (!p.torch) sight *= shade(p);
        if (p.torch) sight *= 1.4;
        if (p.crouch) sight *= 0.6;
        if (facing > BEAM_COS) sight *= 1.25;
      }
      if (dist > sight || Math.abs(head.y - eye.y) > 4) continue;
      const chasingThis = s.chasing === p.id;
      if (dist > HEAR && facing < FOV_COS && !chasingThis && !inCar) continue;
      if (phys.blocked(eye, head, 0.5, s.collider, inCar ? skipBoth : skip)) continue;
      if (dist < bd) {
        bd = dist;
        best = { p, k: dist / sight, ride: gc?.key };
      }
    }
    return best;
  }
  const lookFor = (s: Sim) => glimpse(s)?.p ?? null;

  /** sotto un lampione o al buio (fuori; in casa è uguale dappertutto). Si rifà qualche volta al secondo */
  const shades = new Map<string, { k: number; at: number }>();
  function shade(p: PlayerState) {
    const was = shades.get(p.id);
    if (was && st.clock - was.at < 0.25) return was.k;
    const [x, y, z] = p.pos;
    const lamps = d.lamps?.();
    let k = 1;
    if (lamps && nav.outdoor(new THREE.Vector3(x, y, z)))
      k = lamps.some((l) => l.pos.y > y + 1 && Math.hypot(l.pos.x - x, l.pos.z - z) < l.range * 0.4)
        ? LIT
        : DARK;
    shades.set(p.id, { k, at: st.clock });
    return k;
  }

  /**
   * Quello che intravede, e se l'ha riconosciuto: solo allora lo rende. Chi lo stava già inseguendo lo riconosce subito.
   * In macchina cercano il mezzo che hanno visto: chi è sceso di nascosto, o ne ha preso un altro, all'inizio è uno
   * qualsiasi [Phil, 2 gennaio]. Nella fuga dalla banca non ci pensano su: sparano
   */
  function recognise(s: Sim, dt: number) {
    const g = glimpse(s);
    const q = s.seat !== null ? s.crew.drive?.quarry : null;
    const sure = ({ p, ride }: Glimpse) => {
      if (d.raid?.()) return true;
      if (!q) return s.chasing === p.id;
      return (ride ?? p.id) === q.key || (q.lost < 1.5 && s.chasing === p.id);
    };
    if (g && sure(g)) {
      s.doubt = null;
      return g.p;
    }
    const [x, y, z] = g?.p.pos ?? [0, 0, 0];
    s.doubt = wonder(
      s.doubt,
      dt,
      g && {
        id: g.p.id,
        at: { x, y, z },
        takes: takes(g.k, s.mode === 'search' || s.mode === 'chase', !!q),
      },
    );
    if (!g) return null;
    // intanto non perde di vista quello che insegue: uno più vicino non basta a distrarlo
    if (!s.doubt || s.doubt.n < 1) {
      const prey = s.chasing && s.chasing !== g.p.id ? glimpse(s, s.chasing) : null;
      return prey && sure(prey) ? prey.p : null;
    }
    s.doubt = null;
    return g.p;
  }

  /**
   * L'armadio: dentro non ti vede nessuno (`lookFor` salta chi è nascosto), a meno che un agente
   * non ti stesse guardando proprio mentre ci entravi. Allora se lo ricorda per un po', viene ad aprirlo
   * e ti arresta.
   */
  function noteHiding() {
    for (const p of d.players()) {
      if (!p.hidden) {
        wasHidden.delete(p.id);
        sawHide.delete(p.id);
        continue;
      }
      if (wasHidden.has(p.id)) continue;
      wasHidden.add(p.id);
      const seenBy = [...sims.values()].some(
        (s) => s.seat === null && s.mode === 'chase' && s.chasing === p.id && s.lostFor < 0.6,
      );
      if (seenBy) sawHide.set(p.id, st.clock + HIDE_MEMORY);
    }
    for (const [id, until] of sawHide) if (st.clock > until) sawHide.delete(id);
  }

  /** dentro un palazzo, su o giù per le scale: lo sente correre? (piano o accovacciati no) */
  function hearsSteps(s: Sim, p: PlayerState) {
    const t = tracks.get(p.id);
    if (!t || p.crouch || p.hidden || nav.outdoor(t.pos) || t.vel.length() < 1.6) return false;
    return (
      Math.abs(t.pos.y - s.pos.y) < STAIR_EAR &&
      Math.hypot(t.pos.x - s.pos.x, t.pos.z - s.pos.z) < 12
    );
  }

  return { noteHiding, lookFor, recognise, sawHide, hearsSteps };
}

export type Eyes = ReturnType<typeof createEyes>;
