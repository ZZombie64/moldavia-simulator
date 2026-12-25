import * as THREE from 'three';
import type { GuardNet, HeistAct, HeistPrep, HeistState, PlayerState } from '@game/shared';
import type { assetMesh } from '../../assets';
import type { createGunFx } from '../../combat/gunfx';
import type { Physics } from '../../world/physics';
import type { GuardAnim } from '../guardAnim';

// Quello che i pezzi della banca hanno in comune.

/** quanto è più grosso il tank */
export const BIG = 1.12;
export interface Man {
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
  /** sta entrando: da quanto (s) è sulla corda (−1: è già sceso) e quanto è alto da terra */
  rope: number;
  high: number;
  /** ha già smosso le macerie; e quando può gridare di nuovo per un colpo preso */
  climbed: boolean;
  cry: number;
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

export const yawOf = (dx: number, dz: number) => Math.atan2(-dx, -dz);
export const UP = new THREE.Vector3(0, 1, 0);
export const V = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);
