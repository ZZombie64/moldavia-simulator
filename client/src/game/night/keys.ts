import * as THREE from 'three';
import { GROCERIES, GROCERY_IDS, L, WEAPONS, inOffice, weaponOf } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { fromPad } from '../../base/gamepad';
import { toast } from '../../ui/screens';
import type { ActionKeys } from './actions';
import type { Body } from './body';
import type { NightParts } from './parts';
import type { Rides } from './rides';

/** I tasti e il mouse a piedi e sui mezzi (quelli dei singoli mezzi stanno in vehicles/). */
export function createKeys(n: NightParts, body: Body, rides: Rides, actions: ActionKeys) {
  const {
    d,
    st,
    net,
    camera,
    signal,
    paperMap,
    lift,
    feetPos,
    grab,
    sturdyHands,
    refreshCarry,
    setInv,
    atPanel,
    closePanels,
    tapeAsk,
    guns,
    bank,
    atWindow,
    smoking,
    car,
    role,
    isStrong,
    gear,
    isDay,
    heist,
    player,
    view,
  } = n;
  const opts = { signal };
  const holdDir = new THREE.Vector3();
  /** la mano alla bocca: a piedi quella in prima persona, su un mezzo quella di chi è seduto */
  const toMouth = () => (player.riding ? rides.toMouth() : view.act('eat'));
  // click con qualcosa di pesante in mano: lo lancia (e chi lancia un televisore si fa sentire)
  addEventListener(
    'mousedown',
    (e) => {
      if (!st.enabled || st.invOpen || st.arrested || e.button !== 0) return;
      // col controller (grilletto destro) il mouse può non essere catturato
      if (document.pointerLockElement !== d.canvas && !fromPad(e)) return;
      if (lift.held) {
        // lancia solo il Forte; gli altri, col bambino in braccio, il clic non fa niente
        if (!isStrong()) return;
        lift.hurl(camera.getWorldDirection(holdDir));
        view.act('throw');
        refreshCarry();
        return;
      }
      // al volante non si spara
      if (heist && bank.state?.loud && player.riding && !atWindow()) return;
      if (!grab.held && view.weapon) {
        guns.trigger = true;
        return guns.fire();
      }
      if (!grab.held) return;
      camera.getWorldDirection(holdDir);
      const force = sturdyHands() ? 17 : 6;
      grab.release(
        holdDir
          .clone()
          .multiplyScalar(force * 15)
          .setY(holdDir.y * force * 15 + 20),
      );
      view.act('throw');
      refreshCarry();
    },
    opts,
  );
  addEventListener(
    'keydown',
    (e) => {
      if (!st.enabled) return;
      if (st.arrested && (e.code === 'Space' || e.code === 'KeyD')) st.watching++;
      if (st.arrested && e.code === 'KeyA') st.watching--;
      if ((e.code === 'Tab' || e.code === 'KeyI') && !st.arrested) {
        e.preventDefault();
        setInv(!st.invOpen);
        return;
      }
      if (atPanel()) {
        // tenendo premuto E non deve chiudersi e riaprirsi
        if (e.code === 'KeyE' && !st.holdE) {
          st.holdE = true;
          closePanels();
        }
        return;
      }
      if (st.invOpen || st.arrested || tapeAsk.open) return;
      if (e.code === 'Space' && !e.repeat && st.couch !== null) return actions.couch.leave();
      // 1–5: mangia o bevi la spesa dello Sputnik (l'ordine del listino); il server toglie il pezzo
      const eat = e.code.startsWith('Digit') ? GROCERY_IDS[Number(e.code.slice(5)) - 1] : undefined;
      if (eat && !e.repeat) {
        if (net.lobby.gang.pantry?.[net.selfId]?.[eat]) {
          net.send({ t: 'eat', what: eat });
          if (player.riding) rides.mouthOf(net.selfId, eat);
          else view.snack(eat);
        } else
          toast(
            L(
              `Non hai ${GROCERIES[eat].name}`,
              `You have no ${GROCERIES[eat].name}`,
              `No tienes ${GROCERIES[eat].name}`,
            ),
          );
        return;
      }
      if (e.code === 'KeyY' && player.riding && !st.tucked) {
        const seat = car.seatOf(net.selfId);
        if (seat === 0 || seat === 1) tapeAsk.set(true);
        return;
      }
      if (heist && e.code === 'KeyQ' && (!player.riding || atWindow()) && !st.down) {
        // la 9mm; l'Armato poi la mitraglietta; poi mani libere
        const gunner = bank.me?.role === 'armato';
        const w = !view.weapon
          ? 'pistola9'
          : view.weapon === 'pistola9' && gunner
            ? 'mitra9'
            : null;
        view.weapon = w;
        if (player.riding) view.visible = !!w;
        if (w) sfx.cock(false);
        else sfx.pickup();
        return;
      }
      if (heist && e.code === 'KeyC' && !e.repeat) return bank.whistle();
      if (heist && e.code === 'KeyR') return guns.reload();
      // di giorno l'arma si tira fuori solo dentro l'ufficio NAVI (Davide, 19 dicembre)
      if (
        e.code === 'KeyQ' &&
        role === 'armato' &&
        (!isDay || inOffice(feetPos())) &&
        !player.riding
      ) {
        // l'arma di stanotte (una sola, scelta all'armadio) o mani libere
        const w = view.weapon ? null : weaponOf(gear);
        view.weapon = w;
        if (w) sfx.cock(w === 'fucile');
        else sfx.pickup();
        toast(
          w === 'piombini'
            ? L(
                `${WEAPONS[w].name}: ${guns.text(w)}. Fa solo «pof»: uccide i cani, le persone urlano.`,
                `${WEAPONS[w].name}: ${guns.text(w)}. Just a “pop”: kills dogs, people only scream.`,
                `${WEAPONS[w].name}: ${guns.text(w)}. Solo hace «pof»: mata perros, la gente solo grita.`,
              )
            : w
              ? L(
                  `${WEAPONS[w].name}: ${guns.text(w)}. Fa un casino tremendo.`,
                  `${WEAPONS[w].name}: ${guns.text(w)}. It makes a terrible racket.`,
                  `${WEAPONS[w].name}: ${guns.text(w)}. Arma un escándalo tremendo.`,
                )
              : L('Mani libere.', 'Hands free.', 'Manos libres.'),
        );
        return;
      }
      // Z: mi butto a terra (in macchina Z scala marcia: lì body.fall non fa niente)
      if (e.code === 'KeyZ' && !e.repeat && !st.tucked) {
        const f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        body.fall(f.multiplyScalar(2.5).setY(1.5), true);
        return;
      }
      if (e.code === 'KeyM') {
        st.mapOn = !st.mapOn;
        // le soffiate comprate di giorno compaiono subito
        if (st.mapOn && isDay) paperMap.refresh();
        sfx.map(st.mapOn);
        return;
      }
      if (e.code === 'KeyE') {
        if (!st.holdE) actions.press();
        st.holdE = true;
      }
      if (e.code === 'KeyB' && !e.repeat && !st.hideout && !st.down) {
        smoking.light(!smoking.lit);
        toMouth();
      }
      if (e.code === 'KeyV' && player.riding && !st.tucked) {
        st.ride.chase = !st.ride.chase;
        rides.freshView();
        // il pupazzo da vedere sta sul mezzo dove sono: motorino, moto, furgone o auto da rubare, macchina
        if (st.ride.moped) d.moped.showSelf = st.ride.chase;
        else if (st.ride.sidecar && st.ride.which) st.ride.which.showSelf = st.ride.chase;
        else car.showSelf = st.ride.chase;
      }
      if (e.code === 'KeyG' && (grab.held || lift.held)) {
        if (!lift.hurl()) grab.release();
        view.act('drop');
        refreshCarry();
      }
      if (
        e.code === 'KeyR' &&
        !e.repeat &&
        !st.mapOn &&
        !player.riding &&
        !st.hideout &&
        !st.down
      ) {
        if (lift.hurl()) {
          view.act('drop');
          refreshCarry();
        } else if (st.liftable) {
          if (grab.held)
            toast(
              L(
                'Hai già le mani occupate',
                'Your hands are already full',
                'Ya tienes las manos ocupadas',
              ),
            );
          else if (lift.wait > 0)
            toast(
              L(
                `Hai il fiatone: ancora ${Math.ceil(lift.wait)} secondi.`,
                `You’re out of breath: ${Math.ceil(lift.wait)} more seconds.`,
                `Te falta el aliento: ${Math.ceil(lift.wait)} segundos más.`,
              ),
            );
          else {
            view.weapon = null;
            lift.take(st.liftable.key);
          }
        }
      }
    },
    opts,
  );
  addEventListener(
    'keyup',
    (e) => {
      if (e.code === 'KeyE') st.holdE = false;
    },
    opts,
  );
}
