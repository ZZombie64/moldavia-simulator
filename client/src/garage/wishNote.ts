import * as THREE from 'three';
import { ITEMS, L, MARKET_CASHIER, wishPrice, type GangState } from '@game/shared';
import { wishTime } from '../game/map/tips';
import { SPOT, onGarage } from '../world/garage/layout';
import { HAND, STAMP, paper, sheet, write, type Pen } from './quotaSheet';

// Il biglietto di Filipp (shared/src/wish.ts): che cosa cerca, quanto la paga e quante notti restano. Uno è attaccato
// con lo scotch alla stash, dove finisce la roba pesante; l'altro alla cassa dello Sputnik.

const W = 256;
const H = 200;

function draw(g: Pen, { wish }: GangState) {
  if (!wish) return;
  const ink = '#26336b';
  // un foglio di quaderno a quadretti
  paper(g, W, H, '#dcd8c6');
  g.strokeStyle = 'rgba(70,90,140,0.22)';
  g.lineWidth = 1;
  for (let k = 12; k < W; k += 14) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k, H);
    if (k < H) {
      g.moveTo(0, k);
      g.lineTo(W, k);
    }
    g.stroke();
  }
  // lo scotch
  g.fillStyle = 'rgba(196,170,104,0.8)';
  g.fillRect(W / 2 - 38, 0, 76, 20);
  g.textAlign = 'center';
  write(g, L('CERCO', 'WANTED', 'BUSCO'), W / 2, 56, `34px ${STAMP}`, '#a3231a', W - 40);
  write(g, ITEMS[wish.kind].name, W / 2, 94, `bold 30px ${HAND}`, ink, W - 20);
  write(g, `${wishPrice(wish.kind)} lei`, W / 2, 136, `bold 36px ${HAND}`, ink, W - 30);
  write(g, wishTime(wish.nights), W / 2, 164, `bold 20px ${HAND}`, '#2b2620', W - 24);
  write(g, '— Filipp', W - 62, 189, `bold 18px ${HAND}`, ink, 100);
}

export function createWishNote(scene: THREE.Scene, lit: () => boolean) {
  const home = sheet(W, H, 0.0017);
  const shop = sheet(W, H, 0.0013);
  const shelf = new THREE.Group();
  shelf.add(home.mesh);
  scene.add(shelf, shop.mesh);
  onGarage(({ yaw }, level) => {
    // nel box la stash è bassa: al muro lì sopra; gli altri hanno i ferri dello scaffale, dal lato libero
    if (level === 1) home.mesh.position.set(-0.32, 1.42, -0.5);
    else home.mesh.position.set(0.36, 1.35, 1.28);
    home.mesh.rotation.x = 0.04;
    shelf.position.set(SPOT.depot.x, 0, SPOT.depot.z);
    shelf.rotation.y = yaw.depot;
  });
  shop.mesh.position.set(MARKET_CASHIER[0] + 1.5, 0.95, MARKET_CASHIER[2] + 0.3);
  shop.mesh.rotation.x = -0.03;
  shop.paint.color.setScalar(0.75);
  let was = '';
  let shade = 0;
  return {
    /** non l'ha ancora attaccato (game/filippVisit.ts) */
    hide(on: boolean) {
      home.mesh.visible = !on;
    },
    /** dov'è il biglietto della stash nel mondo, e da che parte sta chi lo legge */
    spot() {
      shelf.updateMatrixWorld(true);
      return {
        at: home.mesh.getWorldPosition(new THREE.Vector3()),
        out: new THREE.Vector3(1, 0, 0).applyQuaternion(shelf.quaternion),
      };
    },
    sync(gang: GangState) {
      shelf.visible = shop.mesh.visible = !!gang.wish;
      const now = JSON.stringify([gang.wish, L('it', 'en', 'es')]);
      if (now === was) return;
      was = now;
      for (const s of [home, shop]) {
        draw(s.pen, gang);
        s.map.needsUpdate = true;
      }
    },
    update() {
      const k = lit() ? 0.8 : 0.16;
      if (k === shade) return;
      shade = k;
      home.paint.color.setScalar(k);
    },
  };
}
