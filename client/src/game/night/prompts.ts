import type * as THREE from 'three';
import {
  CASHIER_NAME,
  CLERK_NAME,
  COMBO,
  DEALER_NAME,
  DISARM,
  ITEMS,
  L,
  MARKET_NAME,
  RADIATOR,
  ROLE_INFO,
  SECRETS,
  TOOLS,
  canDisarm,
  canOpen,
  canUnbolt,
  fitsMoped,
  type DrawerFurniture,
  type Gear,
  type JobRide,
  type Role,
  type SecretKind,
  type TrapKind,
} from '@game/shared';
import type { Player } from '../../characters/player';
import type { DeviceTarget, Garage } from '../../garage/garage';
import type { createBank } from '../../heist/bank';
import type { createJobs } from '../../heist/jobs';
import { DRAWER_NAME } from '../../items/drawers';
import type { createGrab } from '../../items/grab';
import type { createInventory } from '../../items/inventory';
import type { createLift } from '../../items/lift';
import type { Target } from '../../items/loot';
import { TRAP_NAME } from '../../items/traps';
import type { Net } from '../../net/net';
import type { createOffice } from '../../npc/office';
import type { createPlaces } from '../../npc/places';
import type { GangCar } from '../../vehicles/car';
import type { Moped } from '../../vehicles/moped';
import type { Sidecar } from '../../vehicles/sidecar';
import type { ApartmentInfo } from '../../world/apartments/apartment';
import type { VillaInfo } from '../../world/apartments/villa';
import type { createElevator } from '../../world/elevator';
import type { createAnnexes } from '../annexes';
import type { createBarricades } from '../barricades';
import type { createGalleries } from '../galleries';
import type { createVillaGates } from '../villaGates';
import type { VillaAct, createVillas } from '../villas';
import { worth } from './lines';

/** quello che si ha davanti e si può usare */
export type Focus =
  | Target
  | { type: 'stash'; point: THREE.Vector3 }
  | { type: 'board'; point: THREE.Vector3 }
  | { type: 'shop'; point: THREE.Vector3 }
  | { type: 'wardrobe'; point: THREE.Vector3 }
  | { type: 'trophies'; point: THREE.Vector3 }
  | { type: 'heistBoard'; point: THREE.Vector3 }
  | { type: 'market'; point: THREE.Vector3 }
  | { type: 'clothes'; point: THREE.Vector3 }
  | { type: 'arms'; point: THREE.Vector3 }
  | ({ type: 'garage' } & DeviceTarget)
  | { type: 'hide'; apt: ApartmentInfo; point: THREE.Vector3 }
  | { type: 'secret'; apt: string; kind: SecretKind; point: THREE.Vector3 }
  | { type: 'drawer'; apt: string; n: number; kind: DrawerFurniture; point: THREE.Vector3 }
  | { type: 'disarm'; apt: string; n: number; kind: TrapKind; point: THREE.Vector3 }
  | { type: 'phone' | 'tie' | 'ko' | 'tank'; apt: string; point: THREE.Vector3 }
  | { type: 'car'; point: THREE.Vector3 }
  | { type: 'moped'; point: THREE.Vector3 }
  | { type: 'sidecar'; point: THREE.Vector3 }
  | { type: 'ride'; point: THREE.Vector3; id: JobRide }
  | { type: 'turner'; point: THREE.Vector3 }
  | { type: 'trunk'; point: THREE.Vector3 }
  /** un tasto dell'ascensore: in cabina (il piano dove andare) o sul pianerottolo (chiamarlo lì) */
  | { type: 'elevator'; floor: number; inCab: boolean; point: THREE.Vector3 }
  /** le villette: la finestrella, la botola, il chiavistello della porta di casa */
  | { type: 'villa'; villa: VillaInfo; what: VillaAct; point: THREE.Vector3 };

/** La scritta sotto il mirino: che tasto premere, su che cosa, e perché magari non si può. */
export function createPrompts(n: {
  net: Net;
  role: Role | null;
  gear: Gear;
  isDay: boolean;
  heist: boolean;
  player: Player;
  car: GangCar;
  moped: Moped;
  elevator: ReturnType<typeof createElevator>;
  sidecar: Sidecar | null;
  garage: Garage;
  inv: ReturnType<typeof createInventory>;
  grab: ReturnType<typeof createGrab>;
  lift: ReturnType<typeof createLift>;
  bank: ReturnType<typeof createBank>;
  jobs: ReturnType<typeof createJobs>;
  office: ReturnType<typeof createOffice>;
  places: ReturnType<typeof createPlaces>;
  annexes: ReturnType<typeof createAnnexes>;
  villas: ReturnType<typeof createVillas>;
  barricades: ReturnType<typeof createBarricades>;
  villaGates: ReturnType<typeof createVillaGates>;
  galleries: ReturnType<typeof createGalleries>;
  /** case coi sigilli della milizia: quante notti ancora */
  sealed: Record<string, number>;
  away(apt: string): boolean;
  bolted(f: Focus): boolean;
  knowsCombo(apt: string): boolean;
  isFred(): boolean;
  canTie(): boolean;
  canClose(): boolean;
  /** quello che cambia da un momento all'altro */
  now(): {
    focus: Focus | null;
    hideout: ApartmentInfo | null;
    snared: boolean;
    onMoped: boolean;
    onSidecar: boolean;
  };
}) {
  const {
    net,
    role,
    gear,
    isDay,
    heist,
    player,
    car,
    moped,
    elevator,
    sidecar,
    garage,
    inv,
    grab,
    lift,
    bank,
    jobs,
    office,
    places,
    annexes,
    villas,
    barricades,
    villaGates,
    galleries,
    sealed,
    away,
    bolted,
    knowsCombo,
    isFred,
    canTie,
    canClose,
  } = n;
  let ridingSince = 0;
  return function promptText(): string {
    const { focus, hideout, snared, onMoped, onSidecar } = n.now();
    if (hideout)
      return L('E · esci dall’armadio', 'E · get out of the wardrobe', 'E · sal del armario');
    if (snared)
      return L(
        'TIENI E · apri la tagliola',
        'HOLD E · open the bear trap',
        'MANTÉN E · abre el cepo',
      );
    if (!player.riding) ridingSince = 0;
    else if (!ridingSince) ridingSince = performance.now();
    // i comandi si leggono appena saliti, poi spariscono: coprivano il quadro (restano in COMANDI)
    if (player.riding && performance.now() - ridingSince > 8000) return '';
    if (onSidecar && (heist || !jobs.driving))
      return L(
        'W gas · S freno (fermo: indietro) · A/D sterzo · SPAZIO freno a mano, si va di traverso · V visuale · E scendi',
        'W throttle · S brake (stopped: back up) · A/D steer · SPACE handbrake, slide · V view · E get off',
        'W gas · S freno (parado: marcha atrás) · A/D dirección · ESPACIO freno de mano, derrapas · V vista · E bajar',
      );
    if (onSidecar)
      return L(
        'W gas · S freno (fermo: indietro) · A/D sterzo · V visuale · E scendi',
        'W throttle · S brake (stopped: back up) · A/D steer · V view · E get off',
        'W gas · S freno (parado: marcha atrás) · A/D dirección · V vista · E bajar',
      );
    if (onMoped && moped.tuned)
      return L(
        'W gas · SHIFT + W impenna · SHIFT + S stoppino (molla prima di ribaltarti) · A/D piega · SPAZIO blocca dietro · H clacson · V visuale · E scendi',
        'W throttle · SHIFT + W wheelie · SHIFT + S stoppie (let go before you flip) · A/D lean · SPACE locks the rear · H horn · V view · E get off',
        'W gas · SHIFT + W caballito · SHIFT + S invertido (suelta antes de volcar) · A/D inclinar · ESPACIO bloquea atrás · H claxon · V vista · E bajar',
      );
    if (onMoped)
      return L(
        'W gas · S freno (fermo: indietro) · A/D piega · SPAZIO blocca la ruota dietro · H clacson · V visuale · E scendi',
        'W throttle · S brake (stopped: back up) · A/D lean · SPACE locks the rear wheel · H horn · V view · E get off',
        'W gas · S freno (parado: marcha atrás) · A/D inclinar · ESPACIO bloquea la rueda trasera · H claxon · V vista · E bajar',
      );
    if (player.riding)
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
    if (bank.job) return bank.job.text;
    const bp = isDay
      ? ''
      : barricades.prompt(player.feet, role === 'forte', !!grab.held || !!lift.held);
    if (bp) return bp;
    const gp =
      !isDay && !lift.held && (grab.held || !focus)
        ? galleries.prompt(player.feet, player.yaw, !!grab.held)
        : '';
    if (gp) return gp;
    if (!isDay && !heist && !grab.held && !lift.held && office.doorFacing(player.feet))
      return L(
        'TIENI E · scassina la porta a vetri dell’ufficio NAVI',
        'HOLD E · pick the lock on the NAVI office glass door',
        'MANTÉN E · fuerza la puerta de cristal de la oficina NAVI',
      );
    if (!isDay && !heist && !grab.held && !lift.held) {
      const shed = annexes.facing(player.feet);
      if (shed) return annexes.prompt(shed);
      const door = places.doorFacing(player.feet);
      if (door)
        return (
          L(
            'TIENI E · scassina ',
            'HOLD E · pick the lock on ',
            'MANTÉN E · fuerza la cerradura de ',
          ) + places.doorName(door)
        );
      const safe = focus?.type === 'item' ? null : places.safeFacing(player.feet);
      if (safe)
        return canOpen(role, gear, 'cassaforte')
          ? L(
              'TIENI E · apri la cassaforte del sindaco',
              'HOLD E · crack the mayor’s safe',
              'MANTÉN E · abre la caja fuerte del alcalde',
            )
          : L(
              'La cassaforte del sindaco: serve lo stetoscopio, o lo Scassinatore',
              'The mayor’s safe: you need the stethoscope, or the Lockpicker',
              'La caja fuerte del alcalde: hace falta el estetoscopio, o el Cerrajero',
            );
    }
    const vg = isDay
      ? ''
      : villaGates.prompt(player.feet, role === 'scassinatore' || gear.equip.includes('pinze'));
    if (vg) return vg;
    if (!focus) return '';
    switch (focus.type) {
      case 'trunk':
        if (!car.trunkOpen)
          return L('E · apri il baule', 'E · open the boot', 'E · abre el maletero');
        return grab.held
          ? L(
              'CLIC · butta nel baule · E molla',
              'CLICK · throw in the boot · E let go',
              'CLIC · tira al maletero · E suelta',
            )
          : L('E · chiudi il baule', 'E · close the boot', 'E · cierra el maletero');
      case 'ride': {
        const r = jobs.rides.get(focus.id);
        return r ? jobs.ridePrompt(focus.id, r) : '';
      }
      case 'turner':
        return jobs.turnerJob(grab.held)?.text ?? '';
      case 'sidecar':
        return sidecar?.rider
          ? ''
          : L(
              'E · sali sulla moto col sidecar',
              'E · get on the sidecar motorbike',
              'E · súbete a la moto con sidecar',
            );
      case 'moped':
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
      case 'car':
        if (car.freeSeat() < 0)
          return L('La macchina è piena', 'The car is full', 'El coche está lleno');
        return car.seats[0]
          ? L('E · sali (passeggero)', 'E · get in (passenger)', 'E · sube (pasajero)')
          : L('E · guida la macchina', 'E · drive the car', 'E · conduce el coche');
      case 'door': {
        if (isDay)
          return L(
            'Di giorno c’è gente in casa: si torna stanotte',
            'People are home during the day: come back tonight',
            'De día hay gente en casa: volved esta noche',
          );
        const left = sealed[focus.apt.id];
        if (left)
          return L(
            `Sigilli della milizia: qui è morto qualcuno. ${left === 1 ? 'Ancora stanotte' : `Ancora ${left} notti`}`,
            `Police seals: someone died here. ${left === 1 ? 'Tonight too' : `${left} more nights`}`,
            `Precintos de la milicia: aquí ha muerto alguien. ${left === 1 ? 'Esta noche aún' : `Quedan ${left} noches`}`,
          );
        if (away(focus.apt.id))
          return L(
            'Stanotte la famiglia è via: è tutto sbarrato',
            'The family is away tonight: everything is boarded up',
            'Esta noche la familia está fuera: todo está atrancado',
          );
        const lock = focus.apt.lock;
        const what =
          lock === 0
            ? L('socchiusa', 'ajar', 'entreabierta')
            : lock === 2
              ? L('blindata', 'armoured', 'blindada')
              : L('chiusa', 'locked', 'cerrada');
        return L(
          `TIENI E · scassina (porta ${what})`,
          `HOLD E · pick the lock (${what} door)`,
          `MANTÉN E · fuerza la cerradura (puerta ${what})`,
        );
      }
      case 'item':
        if (bolted(focus))
          return canUnbolt(role, gear)
            ? L(
                `TIENI E · stacca il termosifone (${ITEMS[focus.kind].value} lei)`,
                `HOLD E · unbolt the radiator (${ITEMS[focus.kind].value} lei)`,
                `MANTÉN E · desmonta el radiador (${ITEMS[focus.kind].value} lei)`,
              )
            : L(
                `${ITEMS[focus.kind].name}: serve ${TOOLS[RADIATOR.tool].name.toLowerCase()} (o ${ROLE_INFO[RADIATOR.role].name})`,
                `${ITEMS[focus.kind].name}: needs ${TOOLS[RADIATOR.tool].name.toLowerCase()} (or the ${ROLE_INFO[RADIATOR.role].name})`,
                `${ITEMS[focus.kind].name}: hace falta ${TOOLS[RADIATOR.tool].name.toLowerCase()} (o el ${ROLE_INFO[RADIATOR.role].name})`,
              );
        return L(
          `E · prendi ${ITEMS[focus.kind].name}${worth(focus.kind)}`,
          `E · take ${ITEMS[focus.kind].name}${worth(focus.kind)}`,
          `E · coge ${ITEMS[focus.kind].name}${worth(focus.kind)}`,
        );
      case 'stash':
        return inv.count()
          ? L(
              `E · deposita tutto (${inv.value()} lei)`,
              `E · drop off everything (${inv.value()} lei)`,
              `E · deja todo en el depósito (${inv.value()} lei)`,
            )
          : L(
              'Banco della banda: qui si deposita la roba',
              'Gang counter: drop off the stuff here',
              'Mostrador de la banda: aquí se deja el botín',
            );
      case 'shop':
        return isDay
          ? L(
              'E · lo Zio Tolea, il ricettatore: compra per la banda',
              'E · Uncle Tolea, the fence: buy for the gang',
              'E · el tío Tolea, el perista: compra para la banda',
            )
          : L('Lo Zio Tolea dorme', 'Uncle Tolea is asleep', 'El tío Tolea duerme');
      case 'hide':
        return L(
          'E · nasconditi nell’armadio',
          'E · hide in the wardrobe',
          'E · escóndete en el armario',
        );
      case 'villa':
        return villas.prompt(focus.what, player.crouching, !!grab.held || !!lift.held, focus.villa);
      case 'garage':
        return garage.prompt(focus.device);
      case 'elevator':
        if (!elevator?.idle)
          return L('L’ascensore è in viaggio', 'The lift is moving', 'El ascensor está en marcha');
        return focus.inCab
          ? L(
              `E · piano ${focus.floor + 1}`,
              `E · floor ${focus.floor + 1}`,
              `E · planta ${focus.floor + 1}`,
            )
          : L('E · chiama l’ascensore', 'E · call the lift', 'E · llama el ascensor');
      case 'market':
        return isDay
          ? L(
              `E · ${CASHIER_NAME}, il cassiere dello ${MARKET_NAME}: fai la spesa`,
              `E · ${CASHIER_NAME}, the ${MARKET_NAME} cashier: do some shopping`,
              `E · ${CASHIER_NAME}, el cajero del ${MARKET_NAME}: haz la compra`,
            )
          : L('Lo Sputnik è chiuso', 'The Sputnik is shut', 'El Sputnik está cerrado');
      case 'clothes':
        return isDay
          ? L(
              `E · ${CLERK_NAME}, il commesso: compra i vestiti`,
              `E · ${CLERK_NAME}, the shop assistant: buy clothes`,
              `E · ${CLERK_NAME}, el dependiente: compra ropa`,
            )
          : L(
              'Il negozio di vestiti è chiuso',
              'The clothes shop is shut',
              'La tienda de ropa está cerrada',
            );
      case 'arms':
        return isDay
          ? L(
              `E · ${DEALER_NAME}: compra le armi`,
              `E · ${DEALER_NAME}: buy weapons`,
              `E · ${DEALER_NAME}: compra armas`,
            )
          : L(
              `${DEALER_NAME} di notte non vende`,
              `${DEALER_NAME} doesn’t sell at night`,
              `${DEALER_NAME} no vende de noche`,
            );
      case 'heistBoard':
        return isDay
          ? L(
              'E · la lavagna del colpo in banca',
              'E · the bank heist board',
              'E · la pizarra del golpe al banco',
            )
          : L(
              'La lavagna del colpo: se ne parla di giorno',
              'The heist board: talk about it by day',
              'La pizarra del golpe: se habla de eso de día',
            );
      case 'trophies':
        return isDay
          ? L(
              'E · la bacheca dei trofei della banda',
              'E · the gang’s trophy board',
              'E · el tablón de trofeos de la banda',
            )
          : L('La bacheca dei trofei', 'The trophy board', 'El tablón de trofeos');
      case 'wardrobe':
        return L(
          'E · armadio: vestiti, borse, attrezzi, armi',
          'E · wardrobe: clothes, bags, tools, weapons',
          'E · armario: ropa, bolsas, herramientas, armas',
        );
      case 'secret': {
        const x = SECRETS[focus.kind];
        if (focus.kind === 'cassaforte' && knowsCombo(focus.apt))
          return L(
            `TIENI E · componi ${COMBO}`,
            `HOLD E · dial ${COMBO}`,
            `MANTÉN E · marca ${COMBO}`,
          );
        return canOpen(role, gear, focus.kind)
          ? L(`TIENI E · ${x.verb}`, `HOLD E · ${x.verb}`, `MANTÉN E · ${x.verb}`)
          : L(
              `${x.name}: serve ${TOOLS[x.tool].name.toLowerCase()} (o ${ROLE_INFO[x.role].name})`,
              `${x.name}: needs ${TOOLS[x.tool].name.toLowerCase()} (or ${x.role === 'fred' ? '' : 'the '}${ROLE_INFO[x.role].name})`,
              `${x.name}: hace falta ${TOOLS[x.tool].name.toLowerCase()} (o ${x.role === 'fred' ? '' : 'el '}${ROLE_INFO[x.role].name})`,
            );
      }
      case 'drawer':
        return L(
          `TIENI E · fruga ${DRAWER_NAME[focus.kind]()}`,
          `HOLD E · search ${DRAWER_NAME[focus.kind]()}`,
          `MANTÉN E · registra ${DRAWER_NAME[focus.kind]()}`,
        );
      case 'ko':
        return L(
          'E · stendilo da dietro',
          'E · knock them out from behind',
          'E · túmbalo por la espalda',
        );
      case 'tie':
        return L(
          'TIENI E · legalo con lo scotch',
          'HOLD E · tie them up with tape',
          'MANTÉN E · átalo con cinta de embalar',
        );
      case 'phone':
        return L(
          'TIENI E · spacca il telefono',
          'HOLD E · smash the phone',
          'MANTÉN E · destroza el teléfono',
        );
      case 'tank':
        return L(
          'TIENI E · spacca l’acquario',
          'HOLD E · smash the aquarium',
          'MANTÉN E · rompe el acuario',
        );
      case 'disarm': {
        const need = DISARM[focus.kind]!;
        const name = TRAP_NAME[focus.kind];
        if (canDisarm(role, gear, focus.kind))
          return focus.kind === 'cane'
            ? L('TIENI E · fattelo amico', 'HOLD E · make friends', 'MANTÉN E · hazte su amigo')
            : L(
                `TIENI E · disarma: ${name}`,
                `HOLD E · disarm: ${name}`,
                `MANTÉN E · desarma: ${name}`,
              );
        return L(
          `Attento: ${name}. ${need === 'mani' ? '' : `Serve: ${TOOLS[need].name.toLowerCase()}`}`,
          `Careful: ${name}. ${need === 'mani' ? '' : `Needs: ${TOOLS[need].name.toLowerCase()}`}`,
          `Cuidado: ${name}. ${need === 'mani' ? '' : `Hace falta: ${TOOLS[need].name.toLowerCase()}`}`,
        );
      }
      case 'board':
        if (isDay)
          return L(
            'E · lavagna: chi fa cosa stanotte, mappa e soffiate',
            'E · blackboard: who does what tonight, map and tips',
            'E · pizarra: quién hace qué esta noche, mapa y chivatazos',
          );
        return canClose()
          ? L(
              'E · chiudi la notte (tutti alla base)',
              'E · end the night (everyone at the base)',
              'E · cierra la noche (todos en la base)',
            )
          : L(
              'Lavagna: il capo chiude la notte da qui',
              'Blackboard: the boss ends the night from here',
              'Pizarra: el jefe cierra la noche desde aquí',
            );
    }
  };
}
