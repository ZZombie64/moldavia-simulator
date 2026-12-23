import calmUrl from './musica/colpo-piano.mp3?url';
import raveUrl from './musica/colpo-rave.mp3?url';
import { loopTrack } from './sfx';

// La musica del colpo in banca (la fa suoni/colpo.py): bassa e nervosa finché nessuno vi ha visti, poi lo stesso giro diventa
// un rave. Il passaggio aspetta la battuta, così la cassa entra a tempo.

/** una battuta del rave (s): quella lenta ne dura due */
const BAR = 1.6;
/** quanto dura il giro, e quanto c'è in più davanti nel file (suoni/colpo.py: LEN e PAD) */
const LEN = 32 * BAR;
const PAD = 0.5;
const CALM = 0.42;
const RAVE = 0.5;

export function createHeistMusic() {
  let calm: ReturnType<typeof loopTrack> = null;
  let rave: ReturnType<typeof loopTrack> = null;
  return {
    /** va chiamata di continuo: l'audio parte solo dopo il primo clic */
    update(loud: boolean) {
      if (!calm) {
        calm = loopTrack(calmUrl, PAD, LEN);
        // il rave si scarica subito, così è pronto quando serve
        rave = loopTrack(raveUrl, PAD, LEN);
        if (!loud) calm?.start(0, CALM);
      }
      if (loud && calm && rave && !rave.started) {
        const wait = calm.started ? BAR - (calm.time() % BAR) : 0;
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
