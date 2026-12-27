import { L, RADIO_NAMES, nextStation, type GarageState } from '@game/shared';
import { createRadio, sfx } from '../audio/sfx';
import { SPOT } from '../world/garage/layout';
import type { Act, Device } from './device';

/** La radio sul frigo: le stesse stazioni dell'autoradio, a tempo per tutti. */
export class GarageRadio implements Device {
  readonly points = [SPOT.radio];
  private readonly radio = createRadio();

  /** la banda ha già portato a casa un colpo: c'è una stazione in più */
  won = false;

  constructor(private readonly act: Act) {}

  prompt(s: GarageState) {
    return s.radio
      ? L(
          `E · cambia stazione (${RADIO_NAMES[s.radio]})`,
          `E · change station (${RADIO_NAMES[s.radio]})`,
          `E · cambia de emisora (${RADIO_NAMES[s.radio]})`,
        )
      : L('E · accendi la radio', 'E · turn on the radio', 'E · enciende la radio');
  }

  use(s: GarageState) {
    sfx.pickClick();
    this.act({ do: 'radio', station: nextStation(s.radio, { won: this.won }) });
  }

  update(s: GarageState, serverNow: () => number) {
    const p = this.points[0]!;
    this.radio.set(s.radio, [p.x, p.y, p.z], 0.8, serverNow);
  }
}
