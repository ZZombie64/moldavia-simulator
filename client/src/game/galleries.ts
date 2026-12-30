import * as THREE from 'three';
import { L, type Vec3 } from '@game/shared';
import type { Stairwell } from '../world/city/building';

// Il palazzo col ballatoio (docs/design.md, «Tipi di scala»): dalla ringhiera del ballatoio si scavalca e si salta
// giù in strada (dal primo piano niente di male, più su l'atterraggio ti stende: player.takeLanding), e la roba che si
// trascina si cala direttamente in strada invece di portarla giù per la scala. Le porte nella nicchia si vedono dalla
// strada da sole: chi guarda (milizia, passanti) ha la sua vista contro i muri.
// Dai portelloni della casa dei portuali di Navi, col paranco, uguale: in strada davanti al portone.
// Lo stesso alla ringhiera della scala col pozzo: si salta nella tromba o ci si cala la roba, che arriva in fondo.

/** quanto vicino alla ringhiera, e quanto si deve guardare fuori (coseno) */
const REACH = 0.8;
const FACING = 0.5;
/** fuori dalla ringhiera: dove si cade e dove si posa la roba calata */
const PAST = 0.6;

export interface GalleryRail {
  bi: number;
  floor: number;
  a: THREE.Vector3;
  b: THREE.Vector3;
  out: THREE.Vector3;
  /** la tromba della scala col pozzo: in fondo c'è il pavimento del palazzo, non la strada */
  shaft?: boolean;
  /** il portellone dei portuali: la roba va giù col paranco */
  hoist?: boolean;
}

/** la roba lasciata un passo avanti (`pos`) da chi sta sul ballatoio in `from`: resta di qua dalla ringhiera */
export function insideRails(wells: Stairwell[], from: THREE.Vector3, pos: Vec3): Vec3 {
  const p: Vec3 = [...pos];
  for (const w of wells)
    for (const { a, b, out } of w.gallery?.rails ?? []) {
      const near = (v: number, m: number, n: number) =>
        v > Math.min(m, n) - 0.8 && v < Math.max(m, n) + 0.8;
      if (Math.abs(from.y - a.y) > 0.5 || !near(p[0], a.x, b.x) || !near(p[2], a.z, b.z)) continue;
      const past = (x: number, z: number) => (x - a.x) * out.x + (z - a.z) * out.z;
      const over = past(p[0], p[2]) + 0.25;
      if (past(from.x, from.z) >= 0 || over <= 0) continue;
      p[0] -= out.x * over;
      p[2] -= out.z * over;
    }
  return p;
}

export function createGalleries(wells: Stairwell[], heightAt: (x: number, z: number) => number) {
  const rails: GalleryRail[] = wells.flatMap((w) => [
    ...(w.gallery?.rails ?? []).map((r) => ({ bi: w.bi, ...r })),
    ...(w.hoist?.rails ?? []).map((r) => ({ bi: w.bi, hoist: true, ...r })),
    ...(w.shaft?.rails ?? []).map((r) => ({ bi: w.bi, shaft: true, ...r })),
  ]);
  const seg = new THREE.Line3();
  const near = new THREE.Vector3();
  const look = new THREE.Vector3();
  /** la ringhiera che ho davanti (ci sono vicino, alla sua quota, e guardo fuori), col punto più vicino */
  const atRail = (p: THREE.Vector3, yaw: number) => {
    look.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    for (const r of rails) {
      if (Math.abs(p.y - r.a.y) > 0.5 || look.dot(r.out) < FACING) continue;
      seg.set(r.a, r.b);
      seg.closestPointToPoint(near.set(p.x, r.a.y, p.z), true, near);
      const d = Math.hypot(p.x - near.x, p.z - near.z);
      // dalla parte di dentro, non già fuori
      const inside = (p.x - near.x) * r.out.x + (p.z - near.z) * r.out.z < 0;
      if (d < REACH && inside) return { rail: r, at: near.clone() };
    }
    return null;
  };
  return {
    rails,
    /** cosa scrivere vicino alla ringhiera */
    prompt(p: THREE.Vector3, yaw: number, dragging: boolean) {
      const r = atRail(p, yaw);
      if (!r) return '';
      if (dragging && r.rail.shaft)
        return L(
          'E · cala la roba nella tromba',
          'E · lower the loot down the stairwell',
          'E · baja el botín por el hueco de la escalera',
        );
      if (dragging && r.rail.hoist)
        return L(
          'E · cala la roba in strada col paranco',
          'E · lower the loot to the street with the hoist',
          'E · baja el botín a la calle con la polea',
        );
      return dragging
        ? L(
            'E · cala la roba in strada',
            'E · lower the loot to the street',
            'E · baja el botín a la calle',
          )
        : r.rail.floor > 1
          ? L(
              'E · scavalca e salta giù (da qui ti fai male)',
              'E · climb over and jump (you’ll get hurt from here)',
              'E · salta la barandilla (desde aquí te harás daño)',
            )
          : L(
              'E · scavalca e salta giù',
              'E · climb over and jump down',
              'E · salta la barandilla',
            );
    },
    /**
     * dove va chi scavalca (appena fuori dalla ringhiera, alla quota del ballatoio: poi cade da solo) o la roba calata
     * (in strada sotto la ringhiera), o null se non sono a una ringhiera
     */
    over(p: THREE.Vector3, yaw: number) {
      const r = atRail(p, yaw);
      if (!r) return null;
      const out = r.at.clone().addScaledVector(r.rail.out, PAST);
      const shaft = !!r.rail.shaft;
      const ground = out.clone().setY(shaft ? 0.05 : heightAt(out.x, out.z));
      return { jump: out.setY(r.rail.a.y + 0.2), ground, floor: r.rail.floor, shaft };
    },
  };
}
