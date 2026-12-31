import * as THREE from 'three';
import {
  COMBO,
  L,
  OFFICE_APT,
  OFFICE_DOOR,
  REUSABLE_TRAPS,
  type Vec3,
  aptOfKey,
  placeOfKeeper,
  tl,
  trapKey,
} from '@game/shared';
import { sfx } from '../../../audio/sfx';
import { TRAP_NAME } from '../../../items/traps';
import { toast } from '../../../ui/screens';
import type { Body } from '../body';
import { pickLine } from '../lines';
import type { NightParts } from '../parts';
import type { Handlers } from './types';

const RESIDENT_LINES: Record<string, string[]> = tl(
  {
    nonna: ['La nonna si è svegliata: «Ladri! Chiamate la milizia!»'],
    nonno: ['Il nonno si alza con la scopa in mano. Scappa!'],
    ubriaco: ['L’ubriaco si sveglia: «Chi è? Ti spacco la faccia!»'],
    operaio: ['L’operaio è in piedi: «Chi c’è? Fuori da casa mia!»'],
    figlio: ['Il figlio grida: «Mamma! Papà! C’è gente in casa!»'],
    moglie: ['La moglie ha sentito: «C’è qualcuno in casa! Aiuto!»'],
    padre: ['Il padre salta giù dal letto: «Chi c’è in casa?!»'],
    madre: ['La madre si sveglia: «Ion! Ion, svegliati, ci sono i ladri!»'],
  },
  {
    nonna: ['Granny woke up: “Thieves! Call the police!”'],
    nonno: ['Grandpa gets up, broom in hand. Run!'],
    ubriaco: ['The drunk wakes up: “Who’s that? I’ll smash your face in!”'],
    operaio: ['The worker is on his feet: “Who’s there? Out of my house!”'],
    figlio: ['The son shouts: “Mum! Dad! There’s someone in the house!”'],
    moglie: ['The wife heard you: “There’s someone in the house! Help!”'],
    padre: ['The father jumps out of bed: “Who’s in the house?!”'],
    madre: ['The mother wakes up: “Ion! Ion, wake up, there are thieves!”'],
  },
  {
    nonna: ['La abuela se ha despertado: «¡Ladrones! ¡Llamad a la milicia!»'],
    nonno: ['El abuelo se levanta con la escoba en la mano. ¡Corre!'],
    ubriaco: ['El borracho se despierta: «¿Quién es? ¡Te parto la cara!»'],
    operaio: ['El obrero está en pie: «¿Quién va? ¡Fuera de mi casa!»'],
    figlio: ['El hijo grita: «¡Mamá! ¡Papá! ¡Hay gente en casa!»'],
    moglie: ['La mujer os ha oído: «¡Hay alguien en casa! ¡Socorro!»'],
    padre: ['El padre salta de la cama: «¡¿Quién hay en casa?!»'],
    madre: ['La madre se despierta: «¡Ion! ¡Ion, despierta, hay ladrones!»'],
  },
);

/** Le case: chi si sveglia, trappole, casseforti, cassetti, telefoni, porte e cancelli. */
export function homeMessages(n: NightParts, body: Body) {
  const {
    d,
    st,
    net,
    loot,
    city,
    makeNoise,
    feetPos,
    gunfx,
    residents,
    traps,
    secrets,
    drawers,
    aquariums,
    phones,
    villas,
    buckets,
    partyApt,
    party,
    porters,
    places,
    annexes,
    guards,
    barricades,
    villaGates,
    role,
    player,
  } = n;
  return {
    resident(msg) {
      residents.set(msg.apt, msg.level);
      // msg.apt è chi si è svegliato: nelle villette anche «casa~posto» (residentKey)
      const s = loot.apartments().find((a) => a.id === aptOfKey(msg.apt));
      const kind = residents.kindOf(msg.apt);
      if (!s || !kind) return;
      const p = player.feet;
      const near =
        s.bounds.distanceToPoint(p) < 4 &&
        (Math.abs(p.y - s.bounds.min.y) < 2 || (!!s.levels && p.y < s.bounds.max.y));
      // chi è in braccio, steso o morto non dice niente
      if (!near || ['in-braccio', 'a-terra', 'morto'].includes(residents.modeOf(msg.apt) ?? ''))
        return;
      const awake = residents.awakeIn(msg.apt);
      if (msg.level === 1)
        toast(
          awake
            ? L(
                'I passi si fermano. Ha sentito qualcosa…',
                'The footsteps stop. They heard something…',
                'Los pasos se detienen. Ha oído algo…',
              )
            : L(
                'Qualcuno si gira nel letto. Si accende una luce…',
                'Someone turns over in bed. A light comes on…',
                'Alguien se da la vuelta en la cama. Se enciende una luz…',
              ),
        );
      else if (msg.level === 2) toast(pickLine(RESIDENT_LINES[kind]!));
      else
        toast(
          awake
            ? L(
                'Ricomincia a girare per casa.',
                'They start wandering around the flat again.',
                'Vuelve a dar vueltas por la casa.',
              )
            : L('Si è riaddormentato.', 'They fell back asleep.', 'Se ha vuelto a dormir.'),
        );
    },
    rmode(msg) {
      residents.setMode(msg.apt, msg.state);
      if (msg.by === net.selfId && msg.state?.mode === 'legato')
        toast(
          L(
            'Legato come un salame. Questo non chiama nessuno.',
            'Trussed up like a salami. This one won’t call anybody.',
            'Atado como un salchichón. Este no llama a nadie.',
          ),
        );
    },
    disarmed(msg) {
      traps.disarm(msg.apt, msg.n);
      if (msg.by === net.selfId) {
        sfx.pickup();
        toast(
          msg.trap === 'cane'
            ? L(
                'Scodinzola. Siete amici per la vita.',
                'It wags its tail. Friends for life.',
                'Mueve la cola. Amigos para siempre.',
              )
            : msg.trap === 'pappagallo'
              ? L(
                  'Per lui è notte. Buona notte.',
                  'It’s night-time for him now. Sweet dreams.',
                  'Para él ya es de noche. Buenas noches.',
                )
              : L(
                  `Disarmata: ${TRAP_NAME[msg.trap]}.`,
                  `Disarmed: ${TRAP_NAME[msg.trap]}.`,
                  `Desarmada: ${TRAP_NAME[msg.trap]}.`,
                ),
        );
      }
    },
    trap(msg) {
      // scattata mentre la linea era giù (net/missed.ts): è già successo, niente botto né voli
      if (!msg.by) {
        traps.apply([trapKey(msg.apt, msg.n)]);
        return;
      }
      const who = st.others.find((p) => p.id === msg.by);
      traps.spring(msg.apt, msg.n, msg.by === net.selfId ? feetPos() : who?.pos);
      if (msg.trap === 'mina') {
        body.blast(traps.posOf(msg.apt, msg.n), msg.by);
        return;
      }
      if (REUSABLE_TRAPS.includes(msg.trap)) {
        if (msg.by === net.selfId)
          toast(
            msg.trap === 'vetri'
              ? L(
                  'CRIC CROC. Vetri per terra: i vicini hanno sentito.',
                  'CRUNCH. Glass on the floor: the neighbours heard.',
                  'CRIC CRAC. Cristales en el suelo: los vecinos lo han oído.',
                )
              : L('L’asse scricchiola.', 'The floorboard creaks.', 'La tabla cruje.'),
          );
        return;
      }
      if (msg.trap === 'secchio') buckets.on(msg.by);
      // queste lo dicono già da sole quando ci si mette il piede (game/night/neighbours.ts)
      const said = ['topi', 'corrente', 'tagliola', 'secchio', 'colla', 'biglie'];
      if (msg.by === net.selfId && msg.trap === 'pappagallo')
        toast(
          L(
            '«AL LADRO! AL LADRO!» Il pappagallo ti ha visto.',
            '“THIEF! THIEF!” The parrot saw you.',
            '«¡AL LADRÓN! ¡AL LADRÓN!» El loro te ha visto.',
          ),
        );
      else if (msg.by === net.selfId && msg.trap === 'campanello')
        toast(
          L(
            'DRIIIN! C’era un campanello sotto lo zerbino. Staccagli il filo!',
            'RIIING! There was a bell under the doormat. Pull its wire!',
            '¡RIIING! Había un timbre bajo el felpudo. ¡Arráncale el cable!',
          ),
        );
      else if (msg.by === net.selfId && !said.includes(msg.trap))
        toast(
          L(
            `Hai fatto scattare ${TRAP_NAME[msg.trap]}! L’ha sentito tutto il palazzo.`,
            `You set off ${TRAP_NAME[msg.trap]}! The whole block heard it.`,
            `¡Has hecho saltar ${TRAP_NAME[msg.trap]}! Lo ha oído todo el bloque.`,
          ),
        );
    },
    phone(msg) {
      phones.smash(msg.apt);
      if (msg.by === net.selfId)
        toast(
          L(
            'Il telefono è in mille pezzi. Da qui non chiama più nessuno.',
            'The phone is in a thousand pieces. Nobody’s calling from here any more.',
            'El teléfono está hecho añicos. Desde aquí ya no llama nadie.',
          ),
        );
    },
    opened(msg) {
      if (msg.secret === 'combinazione') {
        sfx.secret(msg.by === net.selfId ? undefined : villas.of(msg.apt)?.calendar?.toArray());
        toast(
          L(
            `Dietro il calendario c’è scritto a matita: ${COMBO}. È la combinazione della cassaforte.`,
            `Pencilled behind the calendar: ${COMBO}. It’s the combination of the safe.`,
            `Detrás del calendario pone a lápiz: ${COMBO}. Es la combinación de la caja fuerte.`,
          ),
        );
        return;
      }
      const at = secrets.open(msg.apt, msg.secret) ?? places.onSafe(msg.apt);
      loot.onOpened(msg.apt);
      if (at) sfx.secret(msg.by === net.selfId ? undefined : [at.x, at.y, at.z]);
    },
    rummaged(msg) {
      const at = drawers.open(msg.apt, msg.n);
      loot.onOpened(msg.apt);
      if (at) sfx.drawer(msg.by === net.selfId ? undefined : [at.x, at.y, at.z]);
    },
    tank(msg) {
      const tank = aquariums.smash(msg.apt);
      if (tank) gunfx.water(tank);
      if (msg.by === net.selfId) {
        // vetri e acqua: più di una bottiglia, meno di uno sparo
        makeNoise(12, 'acquario');
        toast(
          L(
            'L’acquario è andato. Acqua dappertutto, e i pesci che saltano sul pavimento.',
            'The aquarium’s gone. Water everywhere, fish flapping on the floor.',
            'Adiós al acuario. Agua por todas partes y los peces dando saltos en el suelo.',
          ),
        );
      }
    },
    cry(msg) {
      d.cribs.cry(msg.key, msg.secs);
      const at = d.cribs.where(msg.key);
      // secs 0: ha smesso (piombini)
      if (msg.secs > 0 && at && at.distanceTo(player.feet) < 12)
        toast(
          L(
            'Un bambino si mette a piangere. Forte.',
            'A baby starts crying. Loudly.',
            'Un niño se pone a llorar. Muy fuerte.',
          ),
        );
    },
    door(msg) {
      loot.onDoor(msg.door);
      // entrato in una villetta dalla finestrella: nessuna porta si è aperta
      if (msg.quiet) return;
      const apt = loot.apartments().find((a) => a.id === msg.door);
      const place = places.onDoor(msg.door) ?? annexes.onDoor(msg.door);
      if (place) sfx.doorOpen(msg.by === net.selfId ? undefined : (place.toArray() as Vec3));
      if (msg.door === OFFICE_APT)
        sfx.doorOpen(
          msg.by === net.selfId
            ? undefined
            : [OFFICE_DOOR.x, city.heightAt(OFFICE_DOOR.x, OFFICE_DOOR.z) + 1, OFFICE_DOOR.z],
        );
      // le blindate il Forte le butta giù; tutte le altre si aprono
      const by = msg.by === net.selfId ? role : st.others.find((p) => p.id === msg.by)?.role;
      if (apt)
        sfx[apt.lock === 2 && by === 'forte' ? 'doorKick' : 'doorOpen'](
          msg.by === net.selfId
            ? undefined
            : [apt.doorCenter.x, apt.doorCenter.y, apt.doorCenter.z],
        );
      if (msg.by === net.selfId) {
        d.glitch(0.35);
        if (net.world.unlocked?.includes(msg.door)) makeNoise(1.5, 'porta');
        else makeNoise(apt && apt.lock === 2 && role === 'forte' ? 14 : 5, 'porta');
      }
    },
    shut(msg) {
      loot.onShut(msg.door);
      const apt = loot.apartments().find((a) => a.id === msg.door);
      const c = apt?.doorCenter;
      if (c) sfx.place([c.x, c.y, c.z]);
      if (msg.by === net.selfId) makeNoise(0.5, 'porta');
    },
    unlocked(msg) {
      const c = loot.apartments().find((a) => a.id === msg.door)?.doorCenter;
      if (!c) return;
      sfx.place([c.x, c.y, c.z]);
      if (d.camera.getWorldPosition(new THREE.Vector3()).distanceTo(c) < 25)
        toast(
          L(
            'La porta sbatte, ma la chiave non gira: non ha chiuso.',
            'The door slams, but no key turns: he didn’t lock it.',
            'La puerta se cierra de golpe, pero la llave no gira: no ha cerrado.',
          ),
        );
    },
    gate(msg) {
      villaGates.sync(net.world.gates, partyApt);
      const at = villaGates.lockOf(msg.apt);
      if (at) sfx.chain([at.x, at.y, at.z]);
      if (msg.by === net.selfId)
        toast(
          L(
            'La catena cade. Il cancello è aperto: si entra anche in macchina.',
            'The chain drops. The gate is open: the car can get in too.',
            'La cadena cae. La verja está abierta: también se entra en coche.',
          ),
        );
    },
    barricade(msg) {
      // la barricata della scala crollata viene giù: la vedono tutti sfondata, e la milizia ora sale
      barricades.sync(net.world.barricades);
      d.nav.setGate(msg.bi, true);
      const at = barricades.at(msg.bi);
      if (at) sfx.barricade([at.x, at.y + 1, at.z]);
      if (msg.by === net.selfId)
        toast(
          L(
            'La barricata viene giù. Su per le macerie, a mani vuote.',
            'The barricade comes down. Up the rubble, empty-handed.',
            'La barricada se viene abajo. Escombros arriba, con las manos vacías.',
          ),
        );
      else if (at && at.distanceTo(player.feet) < 30)
        toast(
          L(
            'Da qualche parte sulle scale viene giù una barricata.',
            'Somewhere up the stairs a barricade comes crashing down.',
            'En algún punto de la escalera se viene abajo una barricada.',
          ),
        );
    },
    porter(msg) {
      // la portinaia alza la cornetta: lo vedono tutti, e fra poco arriva la chiamata (room.porter)
      if (!porters) return;
      porters.calling(msg.bi);
      // il prete non telefona: suona la campana, e la sente mezza Navi
      if (placeOfKeeper(msg.bi) === 'chiesa') sfx.bell(places.bell().toArray() as Vec3);
      if (msg.by === net.selfId) toast(porters.lines.seen(msg.bi));
      else
        toast(
          porters.lines.other(
            st.others.find((p) => p.id === msg.by)?.name ?? L('qualcuno', 'someone', 'alguien'),
            msg.bi,
          ),
        );
    },
    guard(msg) {
      guards?.wake(msg.apt, msg.aim);
      if (msg.aim === net.selfId) toast(guards!.warning());
      else if (msg.by === net.selfId)
        toast(
          L(
            'Nel capanno dormiva il nonno: ora grida «Hoţii!» e la casa si sveglia.',
            'Grandpa was sleeping in the shed: now he yells “Thieves!” and the house wakes up.',
            'En el cobertizo dormía el abuelo: ahora grita «¡Hoţii!» y la casa se despierta.',
          ),
        );
    },
    partyCaos(msg) {
      sfx.scream(msg.at);
      if (!party) return;
      toast(
        msg.panic
          ? L(
              'Spari alla festa! Scappano tutti: il miliziano invitato corre a un telefono.',
              'Shots at the wedding! Everyone runs: the off-duty militiaman heads for a phone.',
              '¡Tiros en la boda! Huyen todos: el miliciano invitado corre a un teléfono.',
            )
          : msg.by === net.selfId
            ? L(
                'Ti hanno visto! In tre ti inseguono: corri, o nasconditi finché non si calmano.',
                'They saw you! Three of them are after you: run, or hide until they calm down.',
                '¡Te han visto! Te persiguen tres: corre, o escóndete hasta que se calmen.',
              )
            : L(
                'Rissa alla festa di nozze! La musica tace.',
                'A brawl at the wedding! The music stops.',
                '¡Pelea en la boda! La música se calla.',
              ),
      );
    },
    partyCalm() {
      if (party)
        toast(
          L(
            'Gli invitati si calmano e la musica riprende. Chi hanno visto, però, lo riconoscono.',
            'The guests calm down and the music starts again. But they’ll recognise whoever they saw.',
            'Los invitados se calman y vuelve la música. Pero a quien vieron lo reconocen.',
          ),
        );
    },
    partyCheck(msg) {
      if (!party) return;
      const at = new THREE.Vector3(...msg.at);
      party.check(at, msg.by);
      if (!msg.by && at.distanceTo(player.feet) < 12)
        toast(
          L(
            'Troppo baccano: uno degli invitati viene a vedere in casa. Nasconditi, o fatti trovare a mani vuote.',
            'Too much racket: one of the guests is coming to look in the house. Hide, or be empty-handed.',
            'Demasiado jaleo: un invitado viene a mirar en la casa. Escóndete, o que te pille con las manos vacías.',
          ),
        );
    },
  } satisfies Handlers;
}
