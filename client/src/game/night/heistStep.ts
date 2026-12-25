import * as THREE from 'three';
import { L } from '@game/shared';
import { withKeys } from '../../ui/keys';
import { TROPHY_POINT } from './aim';
import type { NightParts } from './parts';
import type { Screen } from './screen';

/** Il colpo in banca visto da chi gioca: la banca, le scritte del colpo, la fuga, e quando si è a terra. */
export function createHeistStep(n: NightParts, screen: Screen) {
  const {
    st,
    net,
    city,
    camera,
    grab,
    bank,
    escape,
    heistHud,
    heistMusic,
    hintHud,
    guide,
    car,
    sidecar,
    jobs,
    heist,
    player,
    view,
  } = n;
  /** a terra nel colpo: da quanto si tiene premuto per rialzarsi da soli */
  let selfHelp = 0;
  return {
    /** la banca, e quello che si legge a schermo durante il colpo */
    update(dt: number) {
      bank.update(dt, {
        id: net.selfId,
        feet: player.feet,
        eye: camera.getWorldPosition(new THREE.Vector3()),
        look: camera.getWorldDirection(new THREE.Vector3()),
        crouching: player.crouching,
        gun: !!view.weapon,
        out: !!st.down || st.arrested,
        riding: player.riding,
        heavy: !!grab.held,
        yaw: player.yaw,
        running: player.running,
        moving: player.moving,
        doing: st.picking?.key ?? null,
      });
      const jolt = heist && !player.riding && !st.down ? bank.shake() : null;
      if (jolt) {
        camera.rotation.x += jolt.x;
        camera.rotation.z += jolt.y;
      }
      escape?.update(dt);
      heistMusic?.update(!!bank.state?.loud);
      hintHud?.update(
        st.mapOn || st.invOpen || st.arrested ? null : (jobs.hint(performance.now()) ?? guide()),
        camera,
      );
      if (!heistHud || !bank.state) return;
      heistHud.update({
        h: bank.state,
        selfId: net.selfId,
        players: st.others,
        inside: bank.inside,
        base: [TROPHY_POINT.x, TROPHY_POINT.y, TROPHY_POINT.z],
        feet: player.feet,
        car: car.position,
        moto: heist ? sidecar?.position : undefined,
        camera,
        heightAt: city.heightAt,
        now: car.serverNow(),
        quiet: st.mapOn || st.invOpen || st.arrested,
        driving: car.seatOf(net.selfId) >= 0,
        alerts: bank.alerts(),
      });
    },
    /** a terra: si aspetta un compagno; una volta sola ci si rialza da soli tenendo premuto E */
    down(dt: number) {
      const m = bank.state!.men[net.selfId]!;
      const left = Math.max(0, Math.ceil((m.down! - car.serverNow()) / 1000));
      selfHelp = st.holdE && !m.self ? selfHelp + dt : 0;
      screen.progress(selfHelp > 0 ? selfHelp / 4 : null);
      if (selfHelp > 4) {
        selfHelp = 0;
        st.holdE = false;
        net.send({ t: 'heist', act: { a: 'self' } });
      }
      screen.prompt(
        L(`A TERRA · ${left} s`, `DOWN · ${left} s`, `EN EL SUELO · ${left} s`) +
          '<br>' +
          withKeys(
            m.self
              ? L(
                  'Aspetta un compagno che ti rialzi',
                  'Wait for a friend to get you up',
                  'Espera a que te levante alguien de la banda',
                )
              : L(
                  'TIENI E · rialzati da solo (una volta sola)',
                  'HOLD E · get up on your own (only once)',
                  'MANTÉN E · levántate por tu cuenta (una sola vez)',
                ),
          ),
      );
      screen.bare();
    },
  };
}
