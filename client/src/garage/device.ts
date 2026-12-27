import type * as THREE from 'three';
import type { GarageAction, GarageState } from '@game/shared';

/** cosa deve fare il gioco dopo che si è premuto E su un comando */
export type DeviceResult = 'workshop' | 'billiards' | 'tv' | { sit: number } | void;

/** Un comando del garage: si guarda da vicino, si legge cosa fa, si preme E. */
export interface Device {
  /** dove bisogna guardare (anche più d'uno: la saracinesca ha i comandi dentro e fuori) */
  readonly points: THREE.Vector3[];
  /** il pannello che apre, se è sempre quello */
  readonly panel?: DeviceResult;
  prompt(s: GarageState, day: boolean): string;
  use(s: GarageState, day: boolean): DeviceResult;
}

export type Act = (action: GarageAction) => void;
