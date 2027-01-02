import {
  type TrapKind,
  COMBO,
  DISARM,
  ITEMS,
  depotItem,
  itemValue,
  filippPays,
  type ItemKind,
  L,
  RADIATOR,
  ROLE_INFO,
  SECRETS,
  TOOLS,
  wantsTool,
  borrowed,
  canDisarm,
  canOpen,
  canUnbolt,
  mechanicHome,
  picker,
  weddingLack,
} from '@game/shared';
import { sfx } from '../../../audio/sfx';
import { DRAWER_NAME } from '../../../items/drawers';
import { isHeavy } from '../../../items/grab';
import { TRAP_NAME } from '../../../items/traps';
import { perks } from '../../../market/perks';
import { toast } from '../../../ui/screens';
import type { VillaInfo } from '../../../world/apartments/villa';
import { COMBO_TIME } from '../../annexes';
import { ROOF_NOISE, type VillaAct, isClimb, isSneak } from '../../villas';
import { DAY_DOORS, lockTime, pickLine, usesNote, worth } from '../lines';
import type { NightParts } from '../parts';
import type { Hide } from './hide';
import type { Actions } from './types';

/** quelle che si tolgono di mezzo con le mani: cosa si fa */
const BY_HAND: Partial<Record<TrapKind, () => string>> = {
  secchio: () => L('tira giù il secchio', 'take the bucket down', 'baja el cubo'),
  biglie: () => L('raccogli le biglie', 'pick up the marbles', 'recoge las canicas'),
  campanello: () =>
    L('stacca il filo del campanello', 'pull the bell wire', 'arranca el cable del timbre'),
  pappagallo: () => L('copri la gabbia', 'cover the cage', 'tapa la jaula'),
};
/** quanto ci vuole, se non 2,5 secondi (il cane col salame: buff dello Sputnik, Phil 16 dicembre; prima 1,5) */
const DISARM_TIME: Partial<Record<TrapKind, number>> = {
  mina: 5,
  cane: 0.8,
  pappagallo: 1.2,
  campanello: 1.6,
};

/** Nelle case: porte, roba, casseforti, cassetti, trappole, chi ci abita, armadi, villette. */
export function homeActions(n: NightParts, hide: Hide) {
  const {
    d,
    st,
    net,
    loot,
    makeNoise,
    lift,
    grab,
    reaching,
    bolted,
    knowsCombo,
    sealed,
    away,
    traps,
    villas,
    role,
    gear,
    lv,
    isDay,
    player,
    view,
    sendPlace,
  } = n;
  /** quello che ho addosso, coi vestiti già presi in prestito */
  const mine = () =>
    st.others.find((p) => p.id === net.selfId)?.outfit ?? net.lobby.gang.outfits?.[net.selfId];
  /** le villette: si striscia dalla finestrella, si scende e si sale dalla botola, si tira il chiavistello */
  const villaAct = (v: VillaInfo, what: VillaAct) => {
    if (what === 'calendario') return net.send({ t: 'place', place: v.apt, act: 'combinazione' });
    if (what === 'chiavistello') {
      // il rumore della porta lo fa chi riceve il messaggio door (come per le altre porte)
      net.send({ t: 'open', door: v.apt });
      return toast(
        L(
          'Il chiavistello stride. La porta cigola.',
          'The bolt screeches. The door creaks.',
          'El cerrojo chirría. La puerta rechina.',
        ),
      );
    }
    const busy = !!grab.held || !!lift.held;
    if (isSneak(what) && (busy || (!isClimb(what) && !player.crouching)))
      return toast(villas.prompt(what, player.crouching, busy, v));
    const to = villas.landing(v, what);
    if (!to) return;
    const yaw = Math.atan2(-(to.face.x - to.at.x), -(to.face.z - to.at.z));
    player.teleport(to.at.x, to.at.y + 0.05, to.at.z, yaw, 0);
    // la roba pesante in mano (la damigiana) sale e scende con me, davanti all'altezza del petto
    if (grab.held && (what === 'su' || what === 'giu')) {
      const ahead = to.face.clone().sub(to.at).setY(0);
      if (ahead.lengthSq() > 1e-6) ahead.setLength(0.45);
      grab.carryTo(
        to.at
          .clone()
          .add(ahead)
          .setY(to.at.y + 1.0),
      );
    }
    d.glitch(0.25);
    // dentro dalla finestrella o dall'abbaino: la casa è aperta per tutti, ma la porta resta chiusa
    if ((what === 'dentro' || what === 'tetto') && !loot.isOpen(v.apt))
      net.send({ t: 'open', door: v.apt, quiet: true });
    // la botola cigola un po', la lamiera del tetto anche, strisciare no
    makeNoise(
      what === 'giu' || what === 'su' ? 2 : isClimb(what) ? ROOF_NOISE : 0.5,
      what === 'giu' || what === 'su' ? 'porta' : 'passi',
    );
  };
  /** la porta è solo accostata: si apre con la mano */
  const pushed = (apt: string) => !!net.world.unlocked?.includes(apt);
  return {
    shut: {
      prompt: () => L('E · accosta la porta', 'E · pull the door to', 'E · entorna la puerta'),
      press(f) {
        // se sono sulla soglia mi resterebbe addosso
        const { x, z } = f.apt.doorCenter;
        if (Math.hypot(player.feet.x - x, player.feet.z - z) < 0.6)
          return toast(
            L(
              'Sei sulla soglia: fai un passo.',
              'You’re in the doorway: take a step.',
              'Estás en el umbral: da un paso.',
            ),
          );
        net.send({ t: 'close', door: f.apt.id });
      },
    },
    door: {
      prompt(f) {
        if (isDay)
          return L(
            'Di giorno c’è gente in casa: si torna stanotte',
            'People are home during the day: come back tonight',
            'De día hay gente en casa: volved esta noche',
          );
        const left = sealed[f.apt.id];
        if (left)
          return L(
            `Sigilli della milizia: qui è morto qualcuno. ${left === 1 ? 'Ancora stanotte' : `Ancora ${left} notti`}`,
            `Police seals: someone died here. ${left === 1 ? 'Tonight too' : `${left} more nights`}`,
            `Precintos de la milicia: aquí ha muerto alguien. ${left === 1 ? 'Esta noche aún' : `Quedan ${left} noches`}`,
          );
        if (mechanicHome(f.apt.id))
          return L(
            'Qui abita Ponchutov: da lui non si ruba',
            'Ponchutov lives here: nobody steals from him',
            'Aquí vive Ponchutov: a él no se le roba',
          );
        if (away(f.apt.id))
          return L(
            'Stanotte la famiglia è via: è tutto sbarrato',
            'The family is away tonight: everything is boarded up',
            'Esta noche la familia está fuera: todo está atrancado',
          );
        if (pushed(f.apt.id))
          return L(
            'E · apri (non è a chiave)',
            'E · open (it isn’t locked)',
            'E · abre (no está con llave)',
          );
        const lock = f.apt.lock;
        const what =
          lock === 0
            ? L('socchiusa', 'ajar', 'entreabierta')
            : lock === 2
              ? L('blindata', 'armoured', 'blindada')
              : L('chiusa', 'locked', 'cerrada');
        return (
          L(
            `TIENI E · scassina (porta ${what})`,
            `HOLD E · pick the lock (${what} door)`,
            `MANTÉN E · fuerza la cerradura (puerta ${what})`,
          ) + (lock === 2 ? usesNote(gear, 'piede') : '')
        );
      },
      press(f) {
        if (isDay) toast(pickLine(DAY_DOORS));
        else if (pushed(f.apt.id)) net.send({ t: 'open', door: f.apt.id });
      },
      hold(f) {
        if (sealed[f.apt.id] || away(f.apt.id) || pushed(f.apt.id)) return null;
        return {
          key: f.apt.id,
          time() {
            if (role === 'fred' && f.apt.lock === 1 && Math.random() < 0.12) {
              toast(
                L(
                  'Fred spinge la porta. Era aperta.',
                  'Fred pushes the door. It was open.',
                  'Fred empuja la puerta. Estaba abierta.',
                ),
              );
              return 0.3;
            }
            return lockTime(
              f.apt.lock,
              role,
              lv('grimaldelli'),
              gear.equip.includes('piede'),
              gear,
            );
          },
          noise:
            role === 'scassinatore'
              ? picker(gear).noise
              : role === 'forte' && f.apt.lock === 2
                ? 9
                : 3.5,
          why: 'porta',
          done: () => net.send({ t: 'open', door: f.apt.id }),
        };
      },
    },
    item: {
      prompt(f) {
        // quello del biglietto di Filipp (shared/src/wish.ts)
        const wished = (k: ItemKind) =>
          net.lobby.gang.wish?.kind === k
            ? L(' · lo cerca Filipp', ' · Filipp wants it', ' · lo busca Filipp')
            : '';
        // sullo scaffale della stash: la notte ci resta
        if (depotItem(f.id) && !isDay)
          return L(
            `${ITEMS[f.kind].name}: è nella stash, si porta allo Sputnik di giorno`,
            `${ITEMS[f.kind].name}: it’s in the stash, take it to the Sputnik by day`,
            `${ITEMS[f.kind].name}: está en el alijo, se lleva al Sputnik de día`,
          );
        if (depotItem(f.id))
          return L(
            `E · prendi ${ITEMS[f.kind].name} (allo Sputnik ${filippPays(f.id, net.lobby.gang)} lei)`,
            `E · take ${ITEMS[f.kind].name} (${filippPays(f.id, net.lobby.gang)} lei at the Sputnik)`,
            `E · coge ${ITEMS[f.kind].name} (${filippPays(f.id, net.lobby.gang)} lei en el Sputnik)`,
          );
        if (f.tool) {
          const { name } = TOOLS[f.tool];
          return wantsTool(gear, f.tool)
            ? L(
                `E · prendi ${name}: è tuo`,
                `E · take ${name}: yours to keep`,
                `E · coge ${name}: es para ti`,
              )
            : L(`${name}: ce l’hai già`, `${name}: you already have one`, `${name}: ya lo tienes`);
        }
        if (bolted(f))
          return canUnbolt(role, gear)
            ? L(
                `TIENI E · stacca il termosifone (${itemValue(f.id, f.kind)} lei)`,
                `HOLD E · unbolt the radiator (${itemValue(f.id, f.kind)} lei)`,
                `MANTÉN E · desmonta el radiador (${itemValue(f.id, f.kind)} lei)`,
              ) + usesNote(gear, RADIATOR.tool)
            : L(
                `${ITEMS[f.kind].name}: serve ${TOOLS[RADIATOR.tool].name.toLowerCase()} (o ${ROLE_INFO[RADIATOR.role].name})`,
                `${ITEMS[f.kind].name}: needs ${TOOLS[RADIATOR.tool].name.toLowerCase()} (or the ${ROLE_INFO[RADIATOR.role].name})`,
                `${ITEMS[f.kind].name}: hace falta ${TOOLS[RADIATOR.tool].name.toLowerCase()} (o el ${ROLE_INFO[RADIATOR.role].name})`,
              );
        return (
          L(
            `E · prendi ${ITEMS[f.kind].name}${worth(f.id, f.kind)}`,
            `E · take ${ITEMS[f.kind].name}${worth(f.id, f.kind)}`,
            `E · coge ${ITEMS[f.kind].name}${worth(f.id, f.kind)}`,
          ) + wished(f.kind)
        );
      },
      press(f) {
        if (depotItem(f.id) && !isDay) return;
        if (f.tool && !wantsTool(gear, f.tool)) return;
        if (grab.held && isHeavy(f.kind))
          return toast(
            L(
              'Hai già le mani occupate',
              'Your hands are already full',
              'Ya tienes las manos ocupadas',
            ),
          );
        // rovistando, una trappola per topi può prenderti le dita
        const apt = f.id.split(':')[0]!;
        if (!net.world.items[f.id] && !isDay && traps.snapOnPick(apt, f.point)) {
          toast(
            L(
              'Una trappola per topi! Ahia, le dita.',
              'A mousetrap! Ouch, your fingers.',
              '¡Una ratonera! Ay, los dedos.',
            ),
          );
          d.glitch(0.4);
          return;
        }
        // il termosifone attaccato al muro si stacca tenendo E (holdJob), con la chiave a tubo
        if (bolted(f)) {
          if (!canUnbolt(role, gear))
            toast(
              L(
                `Serve ${TOOLS[RADIATOR.tool].name.toLowerCase()} (o ${ROLE_INFO[RADIATOR.role].name})`,
                `Needs ${TOOLS[RADIATOR.tool].name.toLowerCase()} (or the ${ROLE_INFO[RADIATOR.role].name})`,
                `Hace falta ${TOOLS[RADIATOR.tool].name.toLowerCase()} (o el ${ROLE_INFO[RADIATOR.role].name})`,
              ),
            );
          return;
        }
        // dalla stash si prende solo stando in garage: il server guarda dove sono
        if (isDay) sendPlace();
        reaching.set(f.id, f.point.clone());
        net.send({ t: 'pick', item: f.id });
        st.strangeT = 2.5;
        st.strangeId = f.id;
      },
      hold(f) {
        if (!bolted(f) || !canUnbolt(role, gear)) return null;
        const both = role === RADIATOR.role && gear.equip.includes(RADIATOR.tool);
        return {
          key: f.id,
          time: () => RADIATOR.time * (both ? 0.6 : 1),
          noise: RADIATOR.noise,
          why: 'termosifone',
          done() {
            reaching.set(f.id, f.point.clone());
            net.send({ t: 'pick', item: f.id });
          },
        };
      },
    },
    secret: {
      prompt(f) {
        const x = SECRETS[f.kind];
        if (f.kind === 'cassaforte' && knowsCombo(f.apt))
          return L(
            `TIENI E · componi ${COMBO}`,
            `HOLD E · dial ${COMBO}`,
            `MANTÉN E · marca ${COMBO}`,
          );
        return canOpen(role, gear, f.kind)
          ? L(`TIENI E · ${x.verb}`, `HOLD E · ${x.verb}`, `MANTÉN E · ${x.verb}`) +
              usesNote(gear, x.tool)
          : L(
              `${x.name}: serve ${TOOLS[x.tool].name.toLowerCase()} (o ${ROLE_INFO[x.role].name})`,
              `${x.name}: needs ${TOOLS[x.tool].name.toLowerCase()} (or ${x.role === 'fred' ? '' : 'the '}${ROLE_INFO[x.role].name})`,
              `${x.name}: hace falta ${TOOLS[x.tool].name.toLowerCase()} (o ${x.role === 'fred' ? '' : 'el '}${ROLE_INFO[x.role].name})`,
            );
      },
      hold(f) {
        if (f.kind === 'cassaforte' && knowsCombo(f.apt))
          return {
            key: `${f.apt}:${f.kind}`,
            time: () => COMBO_TIME,
            noise: 0.3,
            why: 'scasso',
            done: () => net.send({ t: 'unlock', apt: f.apt, secret: f.kind }),
          };
        if (!canOpen(role, gear, f.kind)) return null;
        const x = SECRETS[f.kind];
        // chi ha sia l'abilità sia l'attrezzo fa prima
        const both = role === x.role && gear.equip.includes(x.tool);
        return {
          key: `${f.apt}:${f.kind}`,
          time: () => x.time * (both ? 0.6 : 1),
          noise: x.noise,
          why: 'scasso',
          done: () => net.send({ t: 'unlock', apt: f.apt, secret: f.kind }),
        };
      },
    },
    drawer: {
      prompt(f) {
        return L(
          `TIENI E · fruga ${DRAWER_NAME[f.kind]()}`,
          `HOLD E · search ${DRAWER_NAME[f.kind]()}`,
          `MANTÉN E · registra ${DRAWER_NAME[f.kind]()}`,
        );
      },
      hold(f) {
        return {
          key: `${f.apt}:m${f.n}`,
          time: () => (role === 'scassinatore' ? picker(gear).drawer : 1.4),
          noise: 0.7,
          why: 'cassetti',
          done: () => net.send({ t: 'rummage', apt: f.apt, n: f.n }),
        };
      },
    },
    disarm: {
      prompt(f) {
        const need = DISARM[f.kind]!;
        const name = TRAP_NAME[f.kind];
        const how = BY_HAND[f.kind];
        if (how) return `${L('TIENI E', 'HOLD E', 'MANTÉN E')} · ${how()}`;
        if (canDisarm(role, gear, f.kind))
          return f.kind === 'cane'
            ? L('TIENI E · fattelo amico', 'HOLD E · make friends', 'MANTÉN E · hazte su amigo') +
                (role === 'fred' ? '' : usesNote(gear, 'salame'))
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
      },
      hold(f) {
        if (!canDisarm(role, gear, f.kind)) return null;
        const slow = DISARM_TIME[f.kind] ?? 2.5;
        return {
          // col cane la mano tiene il salame (characters/gestures.ts)
          key: `${f.kind === 'cane' ? 'cane:' : ''}${f.apt}:${f.n}`,
          // coi biscotti dello Sputnik si fa prima
          time: () => (slow * (role === 'scassinatore' ? picker(gear).disarm : 1)) / perks.disarm,
          noise: 0.3,
          why: 'disarmo',
          done: () => net.send({ t: 'disarm', apt: f.apt, n: f.n }),
        };
      },
    },
    ko: {
      prompt() {
        return L(
          'E · stendilo da dietro',
          'E · knock them out from behind',
          'E · túmbalo por la espalda',
        );
      },
      press(f) {
        // una botta in testa: senza rumore, perché il compagno davanti lo tiene fermo
        net.send({ t: 'ko', apt: f.apt });
        view.recoil();
        sfx.drop();
        return toast(
          L(
            'Una botta in testa. Dorme.',
            'A knock on the head. Out cold.',
            'Un golpe en la cabeza. Duerme.',
          ),
        );
      },
    },
    tie: {
      prompt() {
        return (
          L('TIENI E · legalo', 'HOLD E · tie them up', 'MANTÉN E · átalo') +
          usesNote(gear, 'scotch')
        );
      },
      hold(f) {
        return {
          key: `scotch:${f.apt}`,
          time: () => 2.6,
          noise: 0.4,
          why: 'scotch',
          sound: () => sfx.tape(),
          done: () => net.send({ t: 'tie', apt: f.apt }),
        };
      },
    },
    phone: {
      prompt() {
        return L(
          'TIENI E · spacca il telefono',
          'HOLD E · smash the phone',
          'MANTÉN E · destroza el teléfono',
        );
      },
      hold(f) {
        return {
          key: `telefono:${f.apt}`,
          time: () => 1,
          noise: 3,
          why: 'telefono',
          done: () => net.send({ t: 'smash', apt: f.apt }),
        };
      },
    },
    rack: {
      prompt() {
        return weddingLack(mine()).length
          ? L(
              'TIENI E · prendi in prestito giacca e scarpe da festa (fino all’alba)',
              'HOLD E · borrow a party jacket and shoes (until dawn)',
              'MANTÉN E · coge prestados chaqueta y zapatos de fiesta (hasta el alba)',
            )
          : L(
              'Sei già vestito da festa',
              'You’re already dressed for the party',
              'Ya vas vestido de fiesta',
            );
      },
      hold() {
        if (!weddingLack(mine()).length) return null;
        return {
          key: 'stender',
          time: () => 1.6,
          noise: 0,
          why: 'roba',
          done() {
            net.send({ t: 'partyDress' });
            view.restyle(borrowed(mine()));
            sfx.pickup();
            toast(
              L(
                'Adesso sembri un cugino di secondo grado. A mani vuote puoi girare fra i tavoli.',
                'Now you look like a second cousin. Empty-handed, you can wander among the tables.',
                'Ahora pareces un primo segundo. Con las manos vacías puedes pasear entre las mesas.',
              ),
            );
          },
        };
      },
    },
    tank: {
      prompt() {
        return L(
          'TIENI E · spacca l’acquario',
          'HOLD E · smash the aquarium',
          'MANTÉN E · rompe el acuario',
        );
      },
      hold(f) {
        return {
          key: `acquario:${f.apt}`,
          time: () => 0.6,
          noise: 1,
          why: 'acquario',
          done: () => net.send({ t: 'tank', apt: f.apt }),
        };
      },
    },
    hide: {
      prompt() {
        return L(
          'E · nasconditi nell’armadio',
          'E · hide in the wardrobe',
          'E · escóndete en el armario',
        );
      },
      press(f) {
        hide.enter(f.apt);
      },
    },
    villa: {
      prompt(f) {
        return villas.prompt(f.what, player.crouching, !!grab.held || !!lift.held, f.villa);
      },
      early(f) {
        // con qualcosa di pesante in mano si sale e si scende dalla botola e si tira il chiavistello
        if (!grab.held || isSneak(f.what)) return false;
        villaAct(f.villa, f.what);
        return true;
      },
      press(f) {
        villaAct(f.villa, f.what);
      },
    },
  } satisfies Partial<Actions>;
}
