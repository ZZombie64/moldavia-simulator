import * as THREE from 'three';

// L'ingombro dei mezzi per la plastilina (render/clay.ts, uRide): dentro `box` la grana sta attaccata al mezzo, e `foot`
// (mezza lunghezza, mezza larghezza, altezza della terra) è la chiazza scura sotto la pancia. Nei loro assi: x avanti.

export interface Room {
  box: { mid: THREE.Vector3; half: THREE.Vector3 };
  foot: THREE.Vector4;
}
/** l'origine sta al centro della scocca, 57 cm da terra */
export const CAR_ROOM: Room = {
  box: { mid: new THREE.Vector3(0, 0.25, 0), half: new THREE.Vector3(2.25, 0.72, 1) },
  foot: new THREE.Vector4(1.8, 0.62, -0.57, 0),
};
/** il furgone: più lungo e alto, stessa origine */
export const VAN_ROOM: Room = {
  box: { mid: new THREE.Vector3(0, 0.55, 0), half: new THREE.Vector3(2.55, 1.15, 1.15) },
  foot: new THREE.Vector4(2.1, 0.74, -0.57, 0),
};
/** l'origine sta a terra; il sidecar è a destra */
export const BIKE_ROOM: Room = {
  box: { mid: new THREE.Vector3(0, 0.95, 0.3), half: new THREE.Vector3(1.4, 0.85, 1.1) },
  foot: new THREE.Vector4(0, 0, 0, 0),
};
