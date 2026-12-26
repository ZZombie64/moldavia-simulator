import { GANG_MOTO_ID, L, fitsMoped } from '@game/shared';
import { toast } from '../../../ui/screens';
import type { NightParts } from '../parts';
import type { Actions } from './types';

/** Macchina, baule, motorino, moto e furgoni, tornitore, ascensore. */
export function vehicleActions(n: NightParts) {
  const {
    net,
    loot,
    grab,
    sendPlace,
    turnTrunk,
    car,
    moped,
    elevator,
    isFred,
    canTie,
    sidecar,
    jobs,
    van,
    moto,
    inv,
  } = n;
  const carried = () => [...inv.all(), ...(grab.held ? [grab.held.id] : [])];
  const useVan = (back: boolean) => {
    const { act } = van.job(back, carried().length);
    if (!act) return false;
    sendPlace();
    net.send(act === 'load' ? { t: 'van', act, items: carried() } : { t: 'van', act });
    return true;
  };
  return {
    trunk: {
      prompt() {
        if (!car.trunkOpen)
          return L('E · apri il baule', 'E · open the boot', 'E · abre el maletero');
        return grab.held
          ? L(
              'CLIC · butta nel baule · E molla',
              'CLICK · throw in the boot · E let go',
              'CLIC · tira al maletero · E suelta',
            )
          : L('E · chiudi il baule', 'E · close the boot', 'E · cierra el maletero');
      },
      early() {
        if (grab.held && car.trunkOpen) return false;
        turnTrunk();
        return true;
      },
    },
    car: {
      prompt() {
        if (car.freeSeat() < 0)
          return L('La macchina è piena', 'The car is full', 'El coche está lleno');
        return car.seats[0]
          ? L('E · sali (passeggero)', 'E · get in (passenger)', 'E · sube (pasajero)')
          : L('E · guida la macchina', 'E · drive the car', 'E · conduce el coche');
      },
      press() {
        const seat = car.freeSeat();
        if (seat < 0)
          return toast(
            L(
              'La macchina è piena. Il bagagliaio non si apre.',
              'The car is full. The boot doesn’t open.',
              'El coche está lleno. El maletero no se abre.',
            ),
          );
        sendPlace();
        return net.send({ t: 'seat', seat });
      },
    },
    moped: {
      prompt() {
        if (grab.held && !fitsMoped(grab.held.kind))
          return L(
            'Questo è più grosso del motorino',
            'This is bigger than the scooter',
            'Esto es más grande que el ciclomotor',
          );
        if (grab.held)
          return canTie()
            ? L(
                'E · lega dietro al motorino',
                'E · strap it to the back of the scooter',
                'E · átalo detrás del ciclomotor',
              )
            : moped.loaded
              ? L(
                  'C’è già qualcosa legato dietro',
                  'Something is already strapped to the back',
                  'Ya hay algo atado detrás',
                )
              : '';
        if (!isFred()) return L('Il motorino di Fred', 'Fred’s scooter', 'El ciclomotor de Fred');
        return moped.rider
          ? ''
          : L('E · sali sul motorino', 'E · get on the scooter', 'E · súbete al ciclomotor');
      },
      hands() {
        if (!grab.held || !fitsMoped(grab.held.kind) || !canTie()) return false;
        sendPlace();
        net.send({ t: 'mopedTie', item: grab.held.id });
        return true;
      },
      press() {
        if (!isFred())
          return toast(
            L(
              'È il motorino di Fred. Solo lui ci sale.',
              'It’s Fred’s scooter. Only he gets on it.',
              'Es el ciclomotor de Fred. Solo se sube él.',
            ),
          );
        if (moped.rider)
          return toast(
            L('C’è già qualcuno sopra.', 'Someone is already on it.', 'Ya hay alguien encima.'),
          );
        sendPlace();
        return net.send({ t: 'mopedRide', on: true });
      },
    },
    sidecar: {
      prompt() {
        return sidecar?.rider
          ? ''
          : L(
              'E · sali sulla moto col sidecar',
              'E · get on the sidecar motorbike',
              'E · súbete a la moto con sidecar',
            );
      },
      press() {
        if (sidecar?.rider)
          return toast(
            L('C’è già qualcuno sopra.', 'Someone is already on it.', 'Ya hay alguien encima.'),
          );
        sendPlace();
        return net.send({ t: 'sidecarRide', on: true });
      },
    },
    moto: {
      prompt() {
        return moto.ride?.rider
          ? ''
          : L(
              'E · sali sulla moto della banda',
              'E · get on the gang’s motorbike',
              'E · súbete a la moto de la banda',
            );
      },
      press() {
        if (moto.ride?.rider)
          return toast(
            L('C’è già qualcuno sopra.', 'Someone is already on it.', 'Ya hay alguien encima.'),
          );
        sendPlace();
        return net.send({ t: 'sidecarRide', on: true, which: GANG_MOTO_ID });
      },
    },
    ride: {
      prompt(f) {
        const r = jobs.rides.get(f.id);
        return r ? jobs.ridePrompt(f.id, r) : '';
      },
      press(f) {
        // la prima volta si ruba tenendo premuto (hold)
        if (jobs.theft(f.id) || jobs.rides.get(f.id)?.rider) return;
        sendPlace();
        return net.send({ t: 'sidecarRide', on: true, which: f.id });
      },
      hold(f) {
        const r = jobs.rides.get(f.id);
        const t = jobs.theft(f.id);
        if (!t || !r || r.rider || Math.abs(r.speed) > 1.2) return null;
        return { key: `ruba:${f.id}`, why: 'scasso', ...t };
      },
    },
    van: {
      prompt: (f) => van.job(f.back, carried().length).text,
      hands: (f) => f.back && useVan(true),
      press: (f) => void useVan(f.back),
    },
    turner: {
      prompt() {
        return jobs.turnerJob(grab.held)?.text ?? '';
      },
      hands() {
        const give = grab.held && jobs.turnerJob(grab.held)?.act;
        if (!give) return false;
        give();
        return true;
      },
      press() {
        return jobs.turnerJob(grab.held)?.act?.();
      },
      hold() {
        if (grab.held) return null;
        const t = jobs.turnerPay();
        return t && { key: 'tornitore:paga', why: 'scasso', sound: () => {}, ...t };
      },
    },
    elevator: {
      prompt(f) {
        if (!elevator?.idle)
          return L('L’ascensore è in viaggio', 'The lift is moving', 'El ascensor está en marcha');
        return f.inCab
          ? L(`E · piano ${f.floor + 1}`, `E · floor ${f.floor + 1}`, `E · planta ${f.floor + 1}`)
          : L('E · chiama l’ascensore', 'E · call the lift', 'E · llama el ascensor');
      },
      press(f) {
        if (!elevator?.idle)
          return toast(
            L(
              'L’ascensore è già in viaggio',
              'The lift is already on its way',
              'El ascensor ya está en marcha',
            ),
          );
        net.send({ t: 'elevator', floor: f.floor, items: elevator.cargo(loot.grounded()) });
        return;
      },
    },
  } satisfies Partial<Actions>;
}
