import calmUrl from './musica/colpo-stealth.mp3?url';
import { RAVE_LEN, RAVE_PAD, raveUrl } from './rave';
import { loopTrack } from './sfx';

// La musica del colpo in banca. Finché nessuno vi ha visti: «Wet Concrete Steps» di fredxvii (scelta da Phil il 24 dicembre
// 2026), tagliata in un giro di 48 battute. Poi il rave di suoni/colpo_stadio.py, che entra sul primo battito che capita.

/** quanto c'è in più davanti nel file dello stealth (s) */
const PAD = 0.5;
/** quanto dura il giro: 48 battute a circa 109 */
const CALM_LEN = 105.3;
/** un battito dello stealth */
const BEAT = CALM_LEN / 192;
const CALM = 0.42;
const RAVE = 0.39;

export function createHeistMusic() {
  let calm: ReturnType<typeof loopTrack> = null;
  let rave: ReturnType<typeof loopTrack> = null;
  return {
    /** va chiamata di continuo: l'audio parte solo dopo il primo clic */
    update(loud: boolean) {
      if (!calm) {
        calm = loopTrack(calmUrl, PAD, CALM_LEN);
        // il rave si scarica subito, così è pronto quando serve
        rave = loopTrack(raveUrl, RAVE_PAD, RAVE_LEN);
        if (!loud) calm?.start(0, CALM);
      }
      if (loud && calm && rave && !rave.started) {
        const wait = calm.started ? BEAT - (calm.time() % BEAT) : 0;
        rave.start(wait, RAVE);
        calm.stop(wait, 0.15);
      }
    },
    stop() {
      calm?.stop(0, 1.2);
      rave?.stop(0, 1.2);
    },
    /** per le prove */
    debug: () => ({ calm: calm?.started, rave: rave?.started }),
  };
}
