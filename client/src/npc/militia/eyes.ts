import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { PlayerState } from '@game/shared';
import { CAR_SIGHT, type MilitiaDeps, type Sim, crewOf } from './kit';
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
  function lookFor(s: Sim): (PlayerState & { self?: boolean }) | null {
    const eye = s.pos.clone().setY(s.pos.y + (s.seat !== null ? 1.4 : 1.6));
    const fwd = new THREE.Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw));
    let best: (PlayerState & { self?: boolean }) | null = null;
    let bd = Infinity;
    const own = cars.get(crewOf(s.id))?.solid.body.handle;
    const shield = d.seeThrough();
    // né la propria macchina né la roba che uno si trascina davanti fanno da riparo
    const skip = (c: RAPIER.Collider) =>
      c.handle === shield || (own !== undefined && c.parent()?.handle === own);
    for (const p of d.players()) {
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
      if (!inCar) {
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
        best = p;
      }
    }
    return best;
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

  return { noteHiding, lookFor, sawHide, hearsSteps };
}

export type Eyes = ReturnType<typeof createEyes>;
