import {
  ANNEX_LOCK,
  L,
  OFFICE_APT,
  OFFICE_LOCK,
  PLACES,
  SECRETS,
  canOpen,
  picker,
} from '@game/shared';
import { sfx } from '../../../audio/sfx';
import { BARRICADE_NOISE, BARRICADE_TIME } from '../../barricades';
import { GATE_NOISE, GATE_TIME } from '../../villaGates';
import { lockTime, usesNote } from '../lines';
import type { NightParts } from '../parts';
import type { Spot } from './types';

/** I punti dove si agisce per dove si sta: barricate, cancelli, le porte di ufficio, rimesse, municipio e chiesa. */
export function createSpots(n: NightParts) {
  const {
    st,
    net,
    lift,
    grab,
    office,
    places,
    annexes,
    barricades,
    villaGates,
    role,
    gear,
    lv,
    isDay,
    heist,
    player,
  } = n;
  /** di notte, fuori dal colpo, a mani vuote: solo così si scassina */
  const canPick = () => !isDay && !heist && !grab.held && !lift.held;
  /** quanto fa rumore scassinare una porta */
  const lockNoise = () => (role === 'scassinatore' ? picker(gear).noise : 3.5);
  const timeFor = (lock: Parameters<typeof lockTime>[0]) => () =>
    lockTime(lock, role, lv('grimaldelli'), gear.equip.includes('piede'), gear);

  /** la barricata della scala crollata: la sfonda solo il Forte, a mani vuote */
  const barricade: Spot = {
    prompt() {
      return isDay
        ? ''
        : barricades.prompt(player.feet, role === 'forte', !!grab.held || !!lift.held);
    },
    hold() {
      const bar =
        role === 'forte' && !grab.held && !lift.held ? barricades.facing(player.feet) : null;
      if (bar === null) return null;
      return {
        key: `barricata:${bar}`,
        time: () => BARRICADE_TIME,
        noise: BARRICADE_NOISE,
        why: 'barricata',
        sound: () => sfx.thud([player.feet.x, player.feet.y + 1, player.feet.z], 0.35),
        done: () => net.send({ t: 'barricade', bi: bar }),
      };
    },
  };
  /** il lucchetto del cancello della villetta: le pinze o lo Scassinatore */
  const gate: Spot = {
    prompt() {
      return isDay
        ? ''
        : villaGates.prompt(player.feet, role === 'scassinatore' || gear.equip.includes('pinze'));
    },
    hold() {
      const pinze = gear.equip.includes('pinze');
      const gate =
        !isDay && (pinze || role === 'scassinatore') ? villaGates.facing(player.feet) : null;
      if (gate === null) return null;
      return {
        key: `cancello:${gate}`,
        time: () => (pinze ? GATE_TIME.pinze : GATE_TIME.scassinatore),
        noise: GATE_NOISE,
        why: 'scasso',
        done: () => net.send({ t: 'gate', apt: gate }),
      };
    },
  };
  /** la porta a vetri dell'ufficio NAVI, di notte: una serratura come le altre */
  const officeDoor: Spot = {
    prompt() {
      if (!canPick() || !office.doorFacing(player.feet)) return '';
      return L(
        'TIENI E · scassina la porta a vetri dell’ufficio NAVI',
        'HOLD E · pick the lock on the NAVI office glass door',
        'MANTÉN E · fuerza la puerta de cristal de la oficina NAVI',
      );
    },
    hold() {
      if (!canPick() || !office.doorFacing(player.feet)) return null;
      return {
        key: OFFICE_APT,
        time: timeFor(OFFICE_LOCK),
        noise: lockNoise(),
        why: 'porta',
        done: () => net.send({ t: 'office', act: { a: 'unlock' } }),
      };
    },
  };
  /** le rimesse delle villette: garage, cantina del vignaiolo, officina */
  const shed: Spot = {
    prompt() {
      const s = canPick() ? annexes.facing(player.feet) : null;
      if (!s) return '';
      return (
        annexes.prompt(s) + (!s.away && ANNEX_LOCK[s.kind] === 2 ? usesNote(gear, 'piede') : '')
      );
    },
    hold() {
      const shed = canPick() ? annexes.facing(player.feet) : null;
      if (!shed || shed.away) return null;
      return {
        key: shed.id,
        time: timeFor(ANNEX_LOCK[shed.kind]),
        noise: lockNoise(),
        why: 'porta',
        done: () => net.send({ t: 'place', place: shed.id, act: 'porta' }),
      };
    },
  };
  /** municipio, chiesa e baracca del mercato: la porta, e la cassaforte del sindaco */
  const place: Spot = {
    prompt() {
      if (!canPick()) return '';
      const door = places.doorFacing(player.feet);
      if (door)
        return (
          L(
            'TIENI E · scassina ',
            'HOLD E · pick the lock on ',
            'MANTÉN E · fuerza la cerradura de ',
          ) +
          places.doorName(door) +
          (PLACES[door].door.lock === 2 ? usesNote(gear, 'piede') : '')
        );
      const safe = st.focus?.type === 'item' ? null : places.safeFacing(player.feet);
      if (safe)
        return canOpen(role, gear, 'cassaforte')
          ? L(
              'TIENI E · apri la cassaforte del sindaco',
              'HOLD E · crack the mayor’s safe',
              'MANTÉN E · abre la caja fuerte del alcalde',
            ) + usesNote(gear, 'stetoscopio')
          : L(
              'La cassaforte del sindaco: serve lo stetoscopio, o lo Scassinatore',
              'The mayor’s safe: you need the stethoscope, or the Lockpicker',
              'La caja fuerte del alcalde: hace falta el estetoscopio, o el Cerrajero',
            );
      return '';
    },
    hold() {
      if (!canPick()) return null;
      const door = places.doorFacing(player.feet);
      if (door)
        return {
          key: door,
          time: timeFor(PLACES[door].door.lock),
          noise: lockNoise(),
          why: 'porta',
          done: () => net.send({ t: 'place', place: door, act: 'porta' }),
        };
      const safe = st.focus?.type === 'item' ? null : places.safeFacing(player.feet);
      if (safe && canOpen(role, gear, 'cassaforte')) {
        const x = SECRETS.cassaforte;
        return {
          key: `${safe}:cassaforte`,
          time: () => x.time * (role === x.role && gear.equip.includes(x.tool) ? 0.6 : 1),
          noise: x.noise,
          why: 'scasso',
          done: () => net.send({ t: 'place', place: safe, act: 'cassa' }),
        };
      }
      return null;
    },
  };
  return { barricade, gate, officeDoor, shed, place };
}
