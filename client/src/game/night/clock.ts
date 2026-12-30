import {
  BRIDGE_RISE_MS,
  BRIDGE_SIREN_HOUR,
  BRIDGE_UP_HOUR,
  DAY_HOURS,
  DAY_REAL_MS,
  DAY_START_HOUR,
  L,
  NAVI_SHORE_X,
  NIGHT_HOURS,
  NIGHT_REAL_MS,
  NIGHT_START_HOUR,
  sinceShift,
  type LobbyState,
} from '@game/shared';
import { sfx } from '../../audio/sfx';
import type { Player } from '../../characters/player';
import type { createGrab } from '../../items/grab';
import type { createInventory } from '../../items/inventory';
import type { Net } from '../../net/net';
import { toast } from '../../ui/screens';
import type { createBridge } from '../bridge';

/** L'orologio della videocamera, e quello che va a orario: gli avvisi dell'alba, il turno di Navi, il ponte. */
export function createNightClock(n: {
  net: Net;
  lobby: LobbyState;
  isDay: boolean;
  heist: boolean;
  player: Player;
  bridge: ReturnType<typeof createBridge>;
  inv: ReturnType<typeof createInventory>;
  grab: ReturnType<typeof createGrab>;
  refreshCarry(): void;
  /** nel colpo: da quando il ponte sale (ora del server), se sale */
  raisedAt(): number | undefined;
  serverNow(): number;
  /** sulla barca del porto: la corrente non la ferma */
  afloat(): boolean;
  /** preso: a nuoto non perde più niente */
  out(): boolean;
}) {
  const { net, lobby, isDay, heist, player, bridge, inv, grab, refreshCarry } = n;
  const face = document.getElementById('clock')!;
  const nightT0 = performance.now() - (isDay ? lobby.dayElapsed : lobby.nightElapsed);
  let hour = isDay ? DAY_START_HOUR : NIGHT_START_HOUR;
  let lastShift = 0;
  let warned = 0;
  const two = (n: number) => String(n).padStart(2, '0');

  let bridgeHintIn = 0;
  let sirened = false;
  /** nel colpo: quanto è alzato il ponte */
  let heistLift = 0;

  /** il ponte di Navi: si muove con l'orologio, avvisa, e chi torna a nuoto perde la roba */
  function updateBridge(dt: number) {
    const paid = !!net.lobby.gang.bridge;
    const was = bridge.lift;
    // nel colpo il ponte è giù; con l'allarme il guardiano lo alza, e dalla garitta lo si riabbassa piano
    const up = n.raisedAt();
    if (heist) {
      const want = up ? Math.max(0, Math.min(1, (n.serverNow() - up) / BRIDGE_RISE_MS)) : 0;
      heistLift += Math.max(-dt / 8, Math.min(dt, want - heistLift));
    }
    bridge.update(paid, hour, player.feet, heist ? heistLift : undefined, n.afloat());
    if (heist && was === 0 && bridge.lift > 0) {
      const at = bridge.noiseAt;
      sfx.bridge([at.x, at.y, at.z]);
    }
    // la sirena del turno: si sente solo a Navi
    const shift = sinceShift(!isDay, hour);
    if (lastShift < 0 && shift >= 0 && player.feet.x > NAVI_SHORE_X) {
      sfx.siren([468, 9, -58]);
      if (!heist)
        toast(
          L(
            'La sirena della fabbrica: cambio turno. Per un po’ le strade sono piene.',
            'The factory siren: shift change. The streets will be busy for a while.',
            'La sirena de la fábrica: cambio de turno. Durante un rato habrá mucha gente en la calle.',
          ),
        );
    }
    lastShift = shift;
    if (isDay || heist) return;
    if (paid && !sirened && hour >= BRIDGE_SIREN_HOUR) {
      sirened = true;
      if (hour < BRIDGE_UP_HOUR) {
        sfx.factory();
        toast(
          L(
            'La sirena di Navi: fra poco il ponte si alza. Chi è di là torni adesso!',
            'The Navi siren: the bridge is about to go up. Anyone over there, come back now!',
            'La sirena de Navi: el puente está a punto de levantarse. ¡Quien esté al otro lado, que vuelva ya!',
          ),
        );
      }
    }
    if (was === 0 && bridge.lift > 0) {
      const at = bridge.noiseAt;
      sfx.bridge([at.x, at.y, at.z]);
      toast(
        L(
          'Il ponte di Navi si alza.',
          'The Navi bridge is going up.',
          'El puente de Navi se levanta.',
        ),
      );
    }
    bridgeHintIn -= dt;
    if (bridgeHintIn <= 0 && bridge.waiting(player.feet)) {
      bridgeHintIn = 20;
      toast(
        paid
          ? L(
              'Il ponte ormai è alzato: fino a domani di là non si va.',
              'The bridge is up by now: no crossing until tomorrow.',
              'El puente ya está levantado: hasta mañana no se cruza.',
            )
          : L(
              'Di notte il ponte è alzato, e la corrente è troppo forte. Lo fa abbassare lo Zio Tolea: si paga di giorno.',
              'At night the bridge is up, and the current is too strong. Uncle Tolea can have it lowered: pay him during the day.',
              'De noche el puente está levantado y la corriente es demasiado fuerte. El tío Tolea hace que lo bajen: se paga de día.',
            ),
      );
    }
    if (n.out() || !bridge.swimming(player.feet)) return;
    const gone = [...inv.bagged(), ...(grab.held ? [grab.held.id] : [])];
    if (!gone.length) return;
    // si toglie subito di mano: il server conferma, e intanto non si manda due volte
    for (const id of gone) {
      inv.remove(id);
      grab.forget(id);
    }
    net.send({ t: 'sink', items: gone });
    refreshCarry();
    toast(
      L(
        'Si nuota: quello che avevi in mano e nelle borse è andato a fondo. Le tasche tengono.',
        'You have to swim: what you had in your hands and bags went under. The pockets hold.',
        'Toca nadar: lo que llevabas en las manos y en las bolsas se ha hundido. Los bolsillos aguantan.',
      ),
    );
  }

  function updateClock() {
    // nel colpo il tempo è fermo
    const elapsed = heist ? lobby.nightElapsed : performance.now() - nightT0;
    if (isDay) {
      // giorno: dalle 9 al tramonto, poi resta sera finché il capo non fa uscire la banda
      const fr = Math.min(1, elapsed / DAY_REAL_MS);
      const m = DAY_START_HOUR * 60 + fr * DAY_HOURS * 60;
      hour = m / 60;
      face.innerHTML = `SEP 14 1996<br>${two(Math.floor(m / 60))}:${two(Math.floor(m % 60))}:${two(Math.floor((m * 60) % 60))}`;
      return;
    }
    // orologio della videocamera: dalle 01:00 all'alba
    const frac = Math.min(1, elapsed / NIGHT_REAL_MS);
    const mins = NIGHT_START_HOUR * 60 + frac * NIGHT_HOURS * 60;
    hour = mins / 60;
    const secs = Math.floor((mins * 60) % 60);
    face.innerHTML = `SEP 14 1996<br>${two(Math.floor(mins / 60))}:${two(Math.floor(mins % 60))}:${two(secs)}`;
    if (frac > 0.75 && warned < 1) {
      warned = 1;
      toast(
        L(
          'Il cielo schiarisce: tra poco è l’alba',
          'The sky is getting lighter: dawn is near',
          'El cielo clarea: pronto amanecerá',
        ),
      );
    }
    if (frac > 0.92 && warned < 2) {
      warned = 2;
      toast(
        L(
          'ALBA IMMINENTE: chi non è alla base perde quello che porta!',
          'DAWN IS COMING: whoever isn’t at the base loses what they carry!',
          '¡AMANECE YA: quien no esté en la base pierde lo que lleva!',
        ),
      );
    }
  }

  return {
    /** l'ora, decimale */
    get hour() {
      return hour;
    },
    /** secondi da quando si è usciti */
    get seconds() {
      return (performance.now() - nightT0) / 1000;
    },
    update: updateClock,
    updateBridge,
  };
}
