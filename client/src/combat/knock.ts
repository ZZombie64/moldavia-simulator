import * as THREE from 'three';

// Chi va a terra: investito dalla macchina della banda o colpito dalla roba lanciata.
// Ogni client lo calcola per quello che simula lui (sé stesso, i passanti; il capo gli agenti),
// dalla posizione della macchina che vedono tutti: la velocità la ricava dagli spostamenti.

/** metà della macchina (davanti = +x), con un po' di margine per chi sta accanto; il furgone è più grosso */
const HALF = new THREE.Vector3(2.4, 1.1, 1.1);
const MARGIN = 0.25;
const MIN_SPEED = 2.8;

export function createCarWatch() {
  const last = new THREE.Vector3();
  const vel = new THREE.Vector3();
  const inv = new THREE.Quaternion();
  const rel = new THREE.Vector3();
  let has = false;
  let [long, wide] = [HALF.x, HALF.z];
  return {
    vel,
    /** da chiamare ogni fotogramma con la posizione della macchina */
    track(dt: number, pos: THREE.Vector3, quat: THREE.Quaternion, half: { x: number; z: number }) {
      long = Math.max(HALF.x, half.x + MARGIN);
      wide = Math.max(HALF.z, half.z + MARGIN);
      if (has && dt > 0) {
        // la posizione arriva a scatti dalla rete: la velocità si ammorbidisce
        rel.subVectors(pos, last).divideScalar(dt);
        if (rel.lengthSq() < 60 * 60) vel.lerp(rel, Math.min(1, dt * 12));
      }
      last.copy(pos);
      inv.copy(quat).invert();
      has = true;
    },
    /** se la macchina in corsa sta passando sopra a `feet`: la spinta, altrimenti null */
    hit(feet: THREE.Vector3): THREE.Vector3 | null {
      const speed = vel.length();
      if (!has || speed < MIN_SPEED) return null;
      rel.set(feet.x - last.x, feet.y + 0.9 - last.y, feet.z - last.z);
      // ci viene incontro?
      if (rel.dot(vel) <= 0) return null;
      rel.applyQuaternion(inv);
      if (Math.abs(rel.x) > long || Math.abs(rel.y) > HALF.y + 0.6 || Math.abs(rel.z) > wide)
        return null;
      return vel
        .clone()
        .multiplyScalar(0.8)
        .setY(2.5 + speed * 0.25);
    },
  };
}

/** un colpo per bersaglio ogni tanto, non uno per fotogramma */
export function createCooldown(seconds: number) {
  const until = new Map<string, number>();
  return (id: string) => {
    const now = performance.now();
    if ((until.get(id) ?? 0) > now) return false;
    until.set(id, now + seconds * 1000);
    return true;
  };
}
