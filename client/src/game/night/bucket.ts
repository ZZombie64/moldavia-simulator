import { assetMesh } from '../../assets';
import { sfx } from '../../audio/sfx';
import { BUCKET_SECS } from '../../items/traps';
import type { NightDeps } from '../night';
import type { Kit } from './kit';
import type { NightState } from './state';

/** quanto sta su il secchio rispetto agli occhi: dal bordo davanti si vede appena una striscia di pavimento */
const ON_EYES = 0.17;

/**
 * Il secchio d'acqua preso in testa (la trappola «secchio», items/traps.ts): a me copre la vista da dentro, agli altri lo
 * si vede in testa. Dopo BUCKET_SECS casca da solo; con E me lo levo prima.
 */
export function createBuckets(d: NightDeps, st: NightState, { remotes }: Pick<Kit, 'remotes'>) {
  const { camera, net } = d;
  const mine = assetMesh('trappola-secchio', { variant: 'testa', fine: true }).group;
  mine.visible = false;
  mine.position.set(0, ON_EYES, -0.02);
  camera.add(mine);
  let t = 0;
  return {
    /** qualcuno se l'è preso in testa (dal server) */
    on(by: string) {
      if (by !== net.selfId) remotes.bucket(by, BUCKET_SECS);
    },
    off() {
      if (st.bucket > BUCKET_SECS - 0.6) return; // il colpo stordisce: prima un attimo non ci si riesce
      st.bucket = 0;
      sfx.drop();
    },
    update(dt: number) {
      st.bucket = Math.max(0, st.bucket - dt);
      mine.visible = st.bucket > 0;
      if (!mine.visible) return;
      t += dt;
      // balla un po' a ogni passo, e all'inizio rintrona
      const ring = Math.max(0, st.bucket - BUCKET_SECS + 0.8);
      mine.rotation.set(
        0.05 + Math.sin(t * 5.1) * 0.03 + Math.sin(t * 60) * 0.06 * ring,
        0,
        Math.sin(t * 3.7) * 0.05,
      );
    },
    dispose() {
      mine.removeFromParent();
    },
  };
}
