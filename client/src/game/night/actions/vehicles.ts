import { BOAT_ID, BOAT_LOAD, GANG_MOTO_ID, L, fitsMoped } from '@game/shared';
import { toast } from '../../../ui/screens';
import type { Sidecar } from '../../../vehicles/sidecar';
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
    onVan,
    hold,
    car,
    moped,
    elevator,
    isFred,
    canTie,
    sidecar,
    barca,
    jobs,
    van,
    moto,
    heist,
  } = n;
  const onBoat = () => Object.values(net.world.items).filter((s) => s.at === 'barca').length;
  /**
   * le moto col sidecar, tutte uguali: il primo guida, poi nella barchetta ci sta uno, o una cosa pesante. `first`: cosa si
   * legge quando la sella è libera
   */
  const bike = {
    prompt(r: Sidecar | null | undefined, first: () => string) {
      if (!r) return '';
      if (grab.held && !heist) {
        if (!fitsMoped(grab.held.kind))
          return L(
            'Questo nel sidecar non ci sta',
            'This won’t fit in the sidecar',
            'Esto no cabe en el sidecar',
          );
        if (r.tub === 'libera')
          return L(
            'E · carica nel sidecar',
            'E · load it into the sidecar',
            'E · carga en el sidecar',
          );
      } else {
        if (!r.rider) return first();
        if (r.tub === 'libera')
          return L('E · sali nel sidecar', 'E · get in the sidecar', 'E · súbete al sidecar');
      }
      return L('Il sidecar è occupato', 'The sidecar is taken', 'El sidecar está ocupado');
    },
    hands(r: Sidecar | null | undefined) {
      if (!r || !grab.held || heist || r.tub !== 'libera' || !fitsMoped(grab.held.kind))
        return false;
      sendPlace();
      net.send({ t: 'sidecarLoad', item: grab.held.id, apt: r.apt });
      return true;
    },
    press(r: Sidecar | null | undefined, which?: 'moto' | typeof GANG_MOTO_ID) {
      if (r?.rider && r.tub !== 'libera')
        return toast(
          L('Il sidecar è occupato.', 'The sidecar is taken.', 'El sidecar está ocupado.'),
        );
      sendPlace();
      return net.send({ t: 'sidecarRide', on: true, which });
    },
  };
  /**
   * dietro a un mezzo, con un tasto solo: si carica la cosa pesante che si ha in mano, a mani vuote si tira giù l'ultima. La
   * roba piccola resta nelle borse
   */
  const cargo = () => {
    const at = hold();
    if (!at) return null;
    const n = `${at.n}/${at.max}`;
    const big = onVan();
    if (grab.held) {
      if (at.n >= at.max)
        return {
          text: big
            ? L(
                `Il furgone è pieno (${n})`,
                `The van is full (${n})`,
                `La furgoneta va llena (${n})`,
              )
            : L(
                `Il baule è pieno (${n})`,
                `The boot is full (${n})`,
                `El maletero va lleno (${n})`,
              ),
        };
      return {
        act: 'load' as const,
        text: big
          ? L(
              `E · carica nel furgone (${n})`,
              `E · load it into the van (${n})`,
              `E · carga en la furgoneta (${n})`,
            )
          : L(
              `E · carica nel baule (${n})`,
              `E · load it into the boot (${n})`,
              `E · carga en el maletero (${n})`,
            ),
      };
    }
    if (at.n)
      return {
        act: 'unload' as const,
        text: L(
          `E · tira giù l’ultima cosa (${n})`,
          `E · take the last thing out (${n})`,
          `E · baja lo último (${n})`,
        ),
      };
    if (!big) return { act: 'doors' as const, text: lid() };
    return {
      act: 'doors' as const,
      text: car.trunkOpen
        ? L('E · chiudi i portelloni', 'E · close the back doors', 'E · cierra las puertas')
        : L('E · apri i portelloni', 'E · open the back doors', 'E · abre las puertas'),
    };
  };
  const lid = () =>
    car.trunkOpen
      ? L('E · chiudi il baule', 'E · close the boot', 'E · cierra el maletero')
      : L('E · apri il baule', 'E · open the boot', 'E · abre el maletero');
  return {
    trunk: {
      prompt() {
        const load = cargo();
        if (load) return load.text;
        return grab.held && car.trunkOpen
          ? L(
              'CLIC · butta nel baule · E molla',
              'CLICK · throw in the boot · E let go',
              'CLIC · tira al maletero · E suelta',
            )
          : lid();
      },
      early() {
        const load = cargo();
        if (load && load.act !== 'doors') {
          // pieno: quello che si ha in mano si posa come sempre
          if (!load.act) return false;
          sendPlace();
          net.send(
            load.act === 'load'
              ? { t: 'trunk', act: 'load', item: grab.held!.id }
              : { t: 'trunk', act: 'unload' },
          );
          return true;
        }
        if (grab.held && car.trunkOpen) return false;
        turnTrunk();
        return true;
      },
    },
    car: {
      prompt() {
        if (onVan()) {
          if (car.freeSeat() < 0)
            return L('Il furgone è pieno', 'The van is full', 'La furgoneta está llena');
          return car.seats[0]
            ? L('E · sali sul furgone', 'E · get in the van', 'E · sube a la furgoneta')
            : L('E · guida il furgone', 'E · drive the van', 'E · conduce la furgoneta');
        }
        if (car.freeSeat() < 0)
          return L('La macchina è piena', 'The car is full', 'El coche está lleno');
        return car.seats[0]
          ? L('E · sali (passeggero)', 'E · get in (passenger)', 'E · sube (pasajero)')
          : L('E · guida la macchina', 'E · drive the car', 'E · conduce el coche');
      },
      press() {
        const seat = car.freeSeat();
        if (seat < 0 && onVan())
          return toast(L('Il furgone è pieno', 'The van is full', 'La furgoneta está llena'));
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
        return bike.prompt(sidecar, () =>
          L(
            'E · sali sulla moto col sidecar',
            'E · get on the sidecar motorbike',
            'E · súbete a la moto con sidecar',
          ),
        );
      },
      hands: () => bike.hands(sidecar),
      press: () => bike.press(sidecar),
    },
    barca: {
      prompt() {
        const n = `${onBoat()}/${BOAT_LOAD}`;
        if (grab.held)
          return onBoat() < BOAT_LOAD
            ? L(
                `E · carica sulla barca (${n})`,
                `E · load the boat (${n})`,
                `E · carga la barca (${n})`,
              )
            : L('La barca è carica', 'The boat is full', 'La barca va llena');
        if (barca.full) return L('Non ci si sta più', 'No more room', 'Ya no cabe nadie');
        return barca.rider
          ? L('E · sali a bordo', 'E · get on board', 'E · sube a bordo')
          : L(
              'E · sali sulla barca e guida',
              'E · get in the boat and drive',
              'E · súbete a la barca y conduce',
            );
      },
      hands() {
        if (!grab.held) return false;
        if (onBoat() < BOAT_LOAD) {
          sendPlace();
          net.send({ t: 'boatLoad', item: grab.held.id });
        }
        return true;
      },
      press() {
        if (barca.full) return;
        sendPlace();
        return net.send({ t: 'sidecarRide', on: true, which: BOAT_ID });
      },
    },
    moto: {
      prompt() {
        return bike.prompt(moto.ride, () =>
          L(
            'E · sali sulla moto della banda',
            'E · get on the gang’s motorbike',
            'E · súbete a la moto de la banda',
          ),
        );
      },
      hands: () => bike.hands(moto.ride),
      press: () => bike.press(moto.ride, GANG_MOTO_ID),
    },
    ride: {
      prompt(f) {
        const r = jobs.rides.get(f.id);
        if (!r) return '';
        const own = () => jobs.ridePrompt(f.id, r);
        return f.id === 'moto' && !jobs.theft(f.id) ? bike.prompt(r, own) : own();
      },
      hands: (f) => f.id === 'moto' && !jobs.theft(f.id) && bike.hands(jobs.rides.get(f.id)),
      press(f) {
        // la prima volta si ruba tenendo premuto (hold)
        if (jobs.theft(f.id)) return;
        if (f.id === 'moto') return bike.press(jobs.rides.get(f.id), f.id);
        if (jobs.rides.get(f.id)?.rider) return;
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
      prompt: () => van.job().text,
      press() {
        if (!van.job().act) return;
        sendPlace();
        net.send({ t: 'van', act: 'hook' });
      },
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
