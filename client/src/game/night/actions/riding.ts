import { L } from '@game/shared';
import type { NightParts } from '../parts';

/** I comandi del mezzo su cui si sta: si leggono appena saliti, poi spariscono (restano in COMANDI). */
export function createRidingPrompt(n: NightParts) {
  const { st, net, bank, car, moped, sidecar, barca, moto, heist } = n;
  let ridingSince = 0;
  return {
    /** a piedi: la prossima volta che si sale si rileggono */
    off() {
      ridingSince = 0;
    },
    text() {
      ridingSince ||= performance.now();
      // coprivano il quadro
      if (performance.now() - ridingSince > 8000) return '';
      if (st.ride.sidecar && !st.ride.which?.mine)
        return L('V visuale · E scendi', 'V view · E get out', 'V vista · E bajar');
      if (
        st.ride.sidecar &&
        (heist ||
          st.ride.which === sidecar ||
          st.ride.which === moto.ride ||
          st.ride.which?.apt === 'moto')
      )
        return L(
          'W gas · S freno (fermo: indietro) · A/D sterzo · SPAZIO freno a mano, si va di traverso · V visuale · E scendi',
          'W throttle · S brake (stopped: back up) · A/D steer · SPACE handbrake, slide · V view · E get off',
          'W gas · S freno (parado: marcha atrás) · A/D dirección · ESPACIO freno de mano, derrapas · V vista · E bajar',
        );
      if (st.ride.sidecar && st.ride.which === barca)
        return L(
          'W gas · S indietro · A/D timone · V visuale · E scendi',
          'W throttle · S reverse · A/D rudder · V view · E get off',
          'W gas · S atrás · A/D timón · V vista · E bajar',
        );
      if (st.ride.sidecar)
        return L(
          'W gas · S freno (fermo: indietro) · A/D sterzo · V visuale · E scendi',
          'W throttle · S brake (stopped: back up) · A/D steer · V view · E get off',
          'W gas · S freno (parado: marcha atrás) · A/D dirección · V vista · E bajar',
        );
      if (st.ride.moped && moped.tuned)
        return L(
          'W gas · SHIFT + W impenna · SHIFT + S stoppino (molla prima di ribaltarti) · A/D piega · SPAZIO blocca dietro · H clacson · V visuale · E scendi',
          'W throttle · SHIFT + W wheelie · SHIFT + S stoppie (let go before you flip) · A/D lean · SPACE locks the rear · H horn · V view · E get off',
          'W gas · SHIFT + W caballito · SHIFT + S invertido (suelta antes de volcar) · A/D inclinar · ESPACIO bloquea atrás · H claxon · V vista · E bajar',
        );
      if (st.ride.moped)
        return L(
          'W gas · S freno (fermo: indietro) · A/D piega · SPAZIO blocca la ruota dietro · H clacson · V visuale · E scendi',
          'W throttle · S brake (stopped: back up) · A/D lean · SPACE locks the rear wheel · H horn · V view · E get off',
          'W gas · S freno (parado: marcha atrás) · A/D inclinar · ESPACIO bloquea la rueda trasera · H claxon · V vista · E bajar',
        );
      return car.seatOf(net.selfId) === 0
        ? L(
            `${car.auto ? 'W/S e vai: cambia da solo' : 'SHIFT su · Z giù di marcia'} · SPAZIO freno a mano · E scendi<br>T radio · F finestrino · L fari · V visuale · B sigaretta${car.fuga ? ' · K alza · J abbassa' : ''}`,
            `${car.auto ? 'W/S and go: it shifts by itself' : 'SHIFT up · Z down a gear'} · SPACE handbrake · E get out<br>T radio · F window · L headlights · V view · B cigarette${car.fuga ? ' · K raise · J lower' : ''}`,
            `${car.auto ? 'W/S y listo: cambia solo' : 'SHIFT sube · Z baja de marcha'} · ESPACIO freno de mano · E bajar<br>T radio · F ventanilla · L luces · V vista · B cigarrillo${car.fuga ? ' · K sube · J baja' : ''}`,
          )
        : L(
            `${bank.state?.loud ? 'Q pistola · clic spara dal finestrino · ' : ''}E scendi · F finestrino${car.seatOf(net.selfId) === 1 ? ' · T radio' : ''} · B sigaretta`,
            `${bank.state?.loud ? 'Q gun · click to shoot out the window · ' : ''}E get out · F window${car.seatOf(net.selfId) === 1 ? ' · T radio' : ''} · B cigarette`,
            `${bank.state?.loud ? 'Q pistola · clic dispara por la ventanilla · ' : ''}E bajar · F ventanilla${car.seatOf(net.selfId) === 1 ? ' · T radio' : ''} · B cigarrillo`,
          );
    },
  };
}
