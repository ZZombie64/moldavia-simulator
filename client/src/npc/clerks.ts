import * as THREE from 'three';
import { CLOTHES_CLERK, MARKET_CASHIER, type Vec3 } from '@game/shared';
import { sfx } from '../audio/sfx';
import { gaitOf, gesture, mix, pulse } from './acting';
import { arms, bow, createRounds, type Tags } from './rounds';

// I commessi dei negozi sul viale (Phil, 26 dicembre): dietro al bancone hanno da fare finché non arriva un cliente (il giro:
// rounds.ts). Le soste sono in metri dal loro posto; i banconi sono in world/city/market.ts e clothesShop.ts.

const TALL = 1.5;
const from =
  (c: Vec3) =>
  (p: readonly [number, number]): [number, number] => [c[0] + p[0], c[2] + p[1]];
/** la testa di ognuno: city.ts la dà a chi guarda per comprare (game/night/aim.ts) */
export const FILIPP_HEAD = new THREE.Vector3(MARKET_CASHIER[0], 0.3 + TALL, MARKET_CASHIER[2]);
export const FRANCISCU_HEAD = new THREE.Vector3(CLOTHES_CLERK[0], 0.25 + TALL, CLOTHES_CLERK[2]);

/** quanto manca a Filipp per finire di porgere quello che ha venduto (s) */
let serving = 0;
export const filippServes = () => (serving = 1.1);

/** Filipp Rotonov, allo Sputnik: batte i conti, pesa, sistema lo scaffale, dà la caccia a una mosca e si addormenta in piedi */
export function createFilipp(tags: Tags) {
  let slapped = -1;
  return createRounds(tags, {
    stops: [
      { job: 'cassa', at: [0.2, 0.5], to: [1, 0.5], secs: 24 },
      { job: 'mosca', at: [0.2, 0.05], to: [1, 0.05], secs: 16 },
      { job: 'scaffale', at: [-1.32, 0.1], to: [-2, 0.1], secs: 26 },
      { job: 'bilancia', at: [0.2, -0.4], to: [1, -0.4], secs: 18 },
      { job: 'sonno', at: [0.12, 0], to: [1, 0], secs: 30 },
    ],
    world: from(MARKET_CASHIER),
    gait: gaitOf('uomo'),
    speed: 0.8,
    head: FILIPP_HEAD,
    tall: TALL,
    notice: 3.6,
    leave: 4.6,
    desk: [0.1, 0],
    near({ k, dt }) {
      // prende da sotto il banco, appoggia davanti al cliente, e una mano sulla cassa
      if (serving <= 0) return;
      serving = Math.max(0, serving - dt);
      const u = 1 - serving / 1.1;
      const w = k * Math.min(1, u / 0.12, (1 - u) / 0.2);
      const low = Math.max(0, 1 - u / 0.3);
      arms(
        tags,
        w,
        [0.75 + (1 - low) * 0.6, -0.05, 0.7 - (1 - low) * 0.4, 0],
        [0.6, 0.1, 0.9 + Math.max(0, Math.sin(u * 26)) * 0.12, 0.3],
      );
      bow(tags, (0.1 + low * 0.3) * w, 0.1 * w);
    },
    act: {
      cassa({ k, t }) {
        // batte sui tasti con un dito solo, poi guarda il totale e ci pensa
        const m = k * pulse(t, 9, 6.4);
        const tap = Math.max(0, Math.sin(t * 9)) * 0.14;
        arms(tags, k, [0.75, -0.05, 0.85, 0], [0.55, 0.05, 0.95, 0.3]);
        mix(tags['avambraccio-d'], m, 0.98 - tap, 0, Math.sin(t * 3.1) * 0.12);
        bow(tags, 0.1 * k, (0.12 + 0.16 * pulse(t, 9, 6.4)) * k);
        gesture(tags, 'gratta', k * pulse(t + 2.2, 9, 2), 1.3);
      },
      mosca({ at, k, t }) {
        // la segue con gli occhi, alza la mano piano, e giù
        const u = t % 5.4;
        const up = pulse(u, 5.4, 4.1);
        const down = u > 3.55 && u < 4.1 ? 1 : 0;
        arms(
          tags,
          k,
          down ? [0.95, 0, 0.35, 0] : [0.5 + up * 1.15, 0.15 * up, 0.8 + up * 0.35, 0],
          [0.5, 0.05, 0.9, 0.25],
        );
        const n = Math.floor(t / 5.4);
        if (down && n !== slapped && k > 0.8) {
          slapped = n;
          sfx.slap(at.toArray());
        }
        bow(tags, down * 0.22 * k, (down * 0.25 + 0.1) * k);
        tags.testa!.rotation.y +=
          (down ? 0 : Math.sin(t * 2.3) * 0.6 + Math.sin(t * 5.1) * 0.2) * k;
      },
      scaffale({ k, t }) {
        // prende, guarda la scadenza, rimette a posto: prima in alto, poi in basso
        const c = t % 6;
        const reach = pulse(c, 6, 2.2) + pulse(c - 3.4, 6, 2.2);
        const high = c < 3 ? 1 : 0;
        arms(
          tags,
          k,
          [
            0.7 + reach * (high ? 1.5 : 0.15),
            0.02 + reach * 0.45,
            1.35 - reach * 1,
            -0.15 * (1 - reach),
          ],
          [0.65 + reach * (high ? 0.5 : 0.1), -0.02, 1.35 - reach * 0.55, 0.15],
        );
        tags.busto!.rotation.z += reach * (high ? 0.14 : -0.1) * k;
        bow(tags, (high ? -0.04 : 0.34 * reach) * k, (high ? -0.15 * reach : 0.1) * k);
      },
      bilancia({ k, t }) {
        // appoggia, si china a leggere l'ago, e un colpetto col dito perché si muova
        const u = pulse(t, 7, 4.5);
        const tick = pulse(t + 1.5, 7, 1.4) * Math.max(0, Math.sin(t * 12)) * 0.16;
        arms(tags, k, [0.85, -0.1, 0.65 + tick, -0.1], [0.6, 0, 0.95, 0.2]);
        bow(tags, 0.2 * u * k, 0.12 * u * k);
        tags.testa!.rotation.z += 0.16 * u * k;
      },
      sonno({ k, t }) {
        // la testa scende piano piano, poi si sveglia di colpo e fa finta di niente
        const u = t % 10;
        const sleep = u < 7.4 ? Math.min(1, u / 5.5) ** 2 : 0;
        const jolt = u >= 7.4 ? Math.exp(-(u - 7.4) * 3) : 0;
        arms(tags, k, [0.72, 0.12, 0.75, -0.35], [0.72, -0.12, 0.75, 0.35]);
        bow(
          tags,
          (0.1 + sleep * 0.16 - jolt * 0.18) * k,
          (sleep * 0.62 + (sleep > 0.9 ? Math.sin(t * 1.9) * 0.04 : 0) - jolt * 0.3) * k,
        );
        if (u > 7.8) tags.testa!.rotation.y += Math.sin((u - 7.8) * 2.9) * 0.55 * k;
      },
    },
  });
}

/** Franciscu Conturv, ai vestiti: piega maglie, fa i conti sul pallottoliere, si sistema i capelli allo specchio e balla */
export function createFranciscu(tags: Tags) {
  let bead = 0;
  return createRounds(tags, {
    stops: [
      { job: 'piega', at: [-0.12, 0.72], to: [-0.9, 0.72], secs: 28 },
      { job: 'conti', at: [-0.12, -0.25], to: [-0.9, -0.25], secs: 20 },
      { job: 'balla', at: [0.45, -0.2], to: [-0.9, -0.5], secs: 22 },
      { job: 'specchio', at: [0.35, 0.95], to: [-1.3, 3.4], secs: 20 },
    ],
    world: from(CLOTHES_CLERK),
    gait: gaitOf('uomo'),
    speed: 1,
    head: FRANCISCU_HEAD,
    tall: TALL,
    notice: 3.6,
    leave: 4.6,
    desk: [0, 0],
    act: {
      piega({ k, t }) {
        // una manica, l'altra, e la liscia col palmo
        const c = t % 4.8;
        const [r, l] = [pulse(c, 4.8, 1.5), pulse(c - 1.5, 4.8, 1.5)];
        const flat = pulse(c - 3, 4.8, 1.7) * Math.sin(t * 6);
        arms(
          tags,
          k,
          [0.8 - r * 0.12, 0.2 - r * 0.5 + flat * 0.12, 0.72 + r * 0.35, -0.1 - r * 0.3],
          [0.8 - l * 0.12, -0.2 + l * 0.5 + flat * 0.12, 0.72 + l * 0.35, 0.1 + l * 0.3],
        );
        bow(tags, 0.16 * k, 0.28 * k);
        tags.testa!.rotation.z += (r - l) * 0.08 * k;
      },
      conti({ at, k, t }) {
        // le palline di qua e di là, poi scrive sul quaderno dei debiti e scuote la testa
        const c = t % 8;
        const m = c < 5 ? 1 : 0;
        const side = Math.sin(t * 7);
        arms(
          tags,
          k,
          [0.82, side * 0.14 * m, 0.72 + (m ? 0 : Math.sin(t * 13) * 0.05), -0.12],
          [0.6, 0.02, 1, 0.3],
        );
        const n = Math.floor((t * 7) / Math.PI);
        if (m && n !== bead && k > 0.8) {
          bead = n;
          sfx.bead(at.toArray());
        }
        bow(tags, 0.12 * k, 0.3 * k);
        tags.testa!.rotation.y += Math.sin(t * 5) * 0.2 * k * pulse(c - 6, 8, 1.8);
      },
      balla({ k, t }) {
        // una canzone che sente solo lui: spalle, testa, e ogni tanto le mani in alto
        const b = t * 7.2;
        const hands = pulse(t, 7, 3);
        const [s, s2] = [Math.sin(b), Math.sin(b / 2)];
        arms(
          tags,
          k,
          [0.55 + hands * 1.35 + s * 0.12, 0.1 + hands * 0.25, 1.35 - hands * 0.35, s2 * 0.2],
          [0.55 + hands * 1.35 - s * 0.12, -0.1 - hands * 0.25, 1.35 - hands * 0.35, s2 * 0.2],
        );
        tags.busto!.rotation.z += s2 * 0.13 * k;
        tags.busto!.rotation.y += s2 * 0.2 * k;
        tags.testa!.rotation.x -= Math.abs(s) * 0.17 * k;
        tags.testa!.rotation.z -= s2 * 0.12 * k;
      },
      specchio({ k, t }) {
        // le mani nei capelli, un profilo e l'altro, poi il petto in fuori
        const q = pulse(t, 6.5, 2.8);
        const pose = pulse(t + 3, 6.5, 2.6);
        const comb = Math.sin(t * 5) * 0.12 * q;
        arms(
          tags,
          k,
          [
            q * 1.8 - pose * 0.25,
            0.3 * q + 0.35 * pose,
            q * 1.75 + comb + pose * 1.5,
            -0.3 * q - pose * 0.6,
          ],
          [
            q * 1.8 - pose * 0.25,
            -0.3 * q - 0.35 * pose,
            q * 1.75 + comb + pose * 1.5,
            0.3 * q + pose * 0.6,
          ],
        );
        bow(tags, (0.06 * q - 0.14 * pose) * k, -0.08 * pose * k);
        tags.testa!.rotation.y += Math.sin(t * 1.3) * 0.5 * pose * k;
      },
    },
  });
}
