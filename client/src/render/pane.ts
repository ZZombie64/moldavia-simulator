import * as THREE from 'three';

/**
 * Il vetro del televisore del garage quando c'è un video: una pagina di YouTube non può diventare una texture, quindi sta
 * sotto al disegno del gioco e l'immagine, lì, è bucata (render/vhs.ts guarda la profondità: chi passa davanti copre).
 * Uno solo, perché di televisori ce n'è uno.
 */
export const pane = {
  on: false,
  /** dal mondo al vetro: x a destra, y in su, z fuori dallo schermo */
  toGlass: new THREE.Matrix4(),
  /** mezza larghezza e mezza altezza (m) */
  half: new THREE.Vector2(0.7, 0.46),
  /** stende la pagina sul vetro: vhs.ts lo chiama appena prima di disegnare, con la videocamera già a posto */
  lay: (_camera: THREE.PerspectiveCamera) => {},
};
