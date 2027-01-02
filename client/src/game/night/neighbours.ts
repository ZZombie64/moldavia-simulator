import * as THREE from 'three';
import { L, isVilla, itemOf, type Vec3, weddingLack } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { BUCKET_SECS, TRAP_NAME } from '../../items/traps';
import { toast } from '../../ui/screens';
import type { Body } from './body';
import type { NightParts } from './parts';

/** Di notte, ogni fotogramma: chi abita le case, trappole, cani, il nonno del capanno, le portinaie e la festa. */
export function createNeighbours(n: NightParts, body: Body, hearing: { glare(dt: number): void }) {
  const {
    d,
    st,
    net,
    loot,
    camera,
    makeNoise,
    lift,
    feetPos,
    inv,
    grab,
    car,
    clock,
    residents,
    signs,
    wakers,
    villaTvs,
    villaGates,
    traps,
    party,
    porters,
    guards,
    barricades,
    role,
    isDay,
    player,
    torchOn,
    view,
  } = n;
  /** appartamenti in cui lo Scassinatore ha già fiutato le trappole */
  const sniffed = new Set<string>();
  type People = { id: string; pos: THREE.Vector3 }[];
  /** quello che ho addosso adesso, coi vestiti presi in prestito alla festa */
  const myOutfit = () =>
    st.others.find((p) => p.id === net.selfId)?.outfit ?? net.lobby.gang.outfits?.[net.selfId];
  const mates = (): People =>
    st.others
      .filter((p) => p.id !== net.selfId && !p.arrested && !p.hidden)
      .map((p) => ({ id: p.id, pos: new THREE.Vector3(...p.pos) }));

  /** fra quanto ricomincia a cantare chi torna dal bar (s) */
  let singIn = 0;
  /** gli abitanti in piedi: chi mi vede, chi mi colpisce, chi spara */
  function residentsStep(dt: number, t: number, people: People, away = false) {
    const eyePos = camera.getWorldPosition(new THREE.Vector3());
    const ev = residents.update(
      dt,
      t,
      clock.seconds,
      people,
      st.down || away
        ? null
        : {
            id: net.selfId,
            feet: player.feet,
            eye: eyePos,
            look: camera.getWorldDirection(new THREE.Vector3()),
            crouching: player.crouching,
            torch: torchOn(),
            moving: player.moving,
            running: player.running,
            hidden: !!st.hideout,
            gun: !!view.weapon && !st.hideout,
            shady:
              !!view.weapon ||
              !!grab.held ||
              !!lift.held ||
              player.crouching ||
              player.running ||
              (st.holdE && st.focus?.type === 'door'),
          },
    );
    for (const apt of ev.spotted) net.send({ t: 'spot', apt, at: feetPos() });
    for (const apt of ev.suspected) net.send({ t: 'suspect', apt, at: feetPos() });
    for (const apt of ev.aimed) net.send({ t: 'aim', apt });
    if (ev.shot) net.send({ t: 'resShot', apt: ev.shot.apt, hit: ev.shot.hit });
    for (const l of ev.lines) toast(l);
    // chi ci abita passa dalla porta; se torna a casa lo dico al server, che guarda se l'avete lasciata aperta
    for (const a of ev.doors) {
      loot.swing(a.id);
      sfx.doorOpen(a.doorCenter.toArray() as Vec3);
    }
    for (const b of ev.back) net.send({ t: 'rientro', apt: b.key, at: b.at.toArray() as Vec3 });
    villaGates.ajar(ev.gates);
    // canta a strofe: una ogni tanto, da dov'è
    singIn -= dt;
    if (ev.singing.length && singIn <= 0) {
      singIn = 7;
      sfx.sing(ev.singing[0]!.toArray() as Vec3);
    }
    for (const c of ev.coming) {
      // il figlio che torna dal bar: lo sente anche chi è fuori, lì attorno
      if (c.what === 'canto') {
        if (!st.down && (c.at.distanceTo(eyePos) < 45 || c.apt.bounds.containsPoint(eyePos)))
          toast(
            L(
              'Una voce stonata per strada: il figlio torna dal bar.',
              'Someone singing off key in the road: the son is coming back from the bar.',
              'Una voz desafinada en la calle: el hijo vuelve del bar.',
            ),
          );
        continue;
      }
      if (st.down || !c.apt.bounds.containsPoint(eyePos)) continue;
      const shut = net.world.shut?.includes(c.apt.id) || !loot.isOpen(c.apt.id);
      if (c.what === 'bici') {
        toast(
          L(
            'Una bicicletta frena, giù in strada.',
            'A bicycle brakes, down in the street.',
            'Una bicicleta frena, abajo en la calle.',
          ),
        );
        continue;
      }
      if (c.what === 'portone' && isVilla(c.apt.id)) {
        toast(
          L(
            'Il cancello cigola. È in cortile.',
            'The gate creaks. He’s in the yard.',
            'La verja chirría. Está en el patio.',
          ),
        );
        continue;
      }
      toast(
        c.what === 'portone'
          ? shut
            ? L(
                'Il portone, giù. Passi per le scale: qualcuno torna a casa.',
                'The front door, downstairs. Footsteps on the stairs: someone’s coming home.',
                'El portal, abajo. Pasos en la escalera: alguien vuelve a casa.',
              )
            : L(
                'Il portone, giù. Qualcuno torna a casa, e la porta è aperta!',
                'The front door, downstairs. Someone’s coming home, and the door is open!',
                'El portal, abajo. Alguien vuelve a casa, ¡y la puerta está abierta!',
              )
          : L(
              'La chiave nella toppa. È qui.',
              'A key in the lock. He’s here.',
              'La llave en la cerradura. Ya está aquí.',
            ),
      );
    }
    signs.update();
    wakers.update(dt, st.blocks, player.feet, performance.now() < st.calledUntil);
    if (villaTvs.update(eyePos))
      toast(
        L(
          'Le trasmissioni sono finite: resta il fruscio, e copre meno i passi.',
          'Broadcasting is over: only static now, and it hides your steps less.',
          'Se acabó la emisión: solo queda la nieve, y tapa menos los pasos.',
        ),
      );
    if (ev.hit) {
      if (ev.hit.kind === 'nonno')
        toast(
          L(
            'Il nonno ti ha preso a scopate!',
            'Grandpa whacked you with his broom!',
            '¡El abuelo te ha dado de escobazos!',
          ),
        );
      else if (ev.hit.kind === 'operaio')
        toast(
          L(
            'L’operaio ti ha steso con un pugno.',
            'The worker knocked you down.',
            'El obrero te ha tumbado de un puñetazo.',
          ),
        );
      else if (ev.hit.kind === 'figlio')
        toast(
          L(
            'Il figlio ti ha preso a sberle.',
            'The son slapped you silly.',
            'El hijo te ha dado de bofetadas.',
          ),
        );
      else if (ev.hit.kind === 'padre')
        toast(
          L(
            'Il padre ti ha steso con un pugno.',
            'The father knocked you down.',
            'El padre te ha tumbado de un puñetazo.',
          ),
        );
      else
        toast(
          ev.hit.fall
            ? L(
                'L’ubriaco ti ha steso.',
                'The drunk knocked you down.',
                'El borracho te ha tumbado.',
              )
            : L(
                'L’ubriaco ti ha centrato. Barcolli.',
                'The drunk landed one. You stagger.',
                'El borracho te ha dado. Te tambaleas.',
              ),
        );
      if (ev.hit.fall) body.fall(ev.hit.push);
      makeNoise(8, 'botte');
    }
  }
  /** trappole sotto i miei piedi, e i cani */
  function trapsStep(dt: number, people: People) {
    const tr = traps.update(
      dt,
      st.down || st.hideout
        ? null
        : {
            pos: player.feet,
            crouching: player.crouching,
            running: player.running,
            moving: player.moving,
            torch: torchOn(),
            look: camera.getWorldDirection(new THREE.Vector3()),
          },
      people.map((p) => (p.id === net.selfId ? player.feet : p.pos)),
    );
    if (tr.tripped) {
      body.trap();
      body.fall(
        new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw))
          .multiplyScalar(4)
          .setY(1.5),
      );
    }
    if (tr.shocked) {
      sfx.zap(feetPos());
      d.glitch(0.9);
      toast(
        L(
          'LA SCOSSA! Un filo scoperto nella pozzanghera.',
          'ZAP! A bare wire in the puddle.',
          '¡CALAMBRAZO! Un cable pelado en el charco.',
        ),
      );
      body.fall(
        new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw)).multiplyScalar(3).setY(2),
      );
    }
    if (tr.snared) {
      st.snared = true;
      d.glitch(0.9);
      toast(
        L(
          'SNAP! Una tagliola per orsi. Tieni E per aprirla.',
          'SNAP! A bear trap. Hold E to open it.',
          '¡ZAS! Un cepo para osos. Mantén E para abrirlo.',
        ),
      );
      makeNoise(7, 'tagliola');
    }
    if (tr.pinched) {
      st.limp = Math.max(st.limp, 6);
      d.glitch(0.5);
      toast(
        L(
          'SNAP! Una trappola per topi. Zoppichi, e ti hanno sentito.',
          'SNAP! A mousetrap. You’re limping, and they heard you.',
          '¡ZAS! Una ratonera. Cojeas, y te han oído.',
        ),
      );
    }
    if (tr.doused) {
      st.bucket = BUCKET_SECS;
      d.glitch(0.8);
      toast(
        L(
          'SBLAM! Un secchio d’acqua in testa. Non vedi niente: E per levartelo.',
          'CLANG! A bucket of water on your head. You can’t see a thing: E to take it off.',
          '¡CLONC! Un cubo de agua en la cabeza. No ves nada: E para quitártelo.',
        ),
      );
    }
    if (tr.stuck) {
      st.glued = 6;
      toast(
        L(
          'CIAC. Colla da topi: le scarpe non vengono via.',
          'SQUELCH. Rat glue: your shoes won’t come off the floor.',
          'CHOF. Cola para ratas: los zapatos no se despegan.',
        ),
      );
    }
    if (tr.slipped) {
      toast(
        L(
          'Biglie! Le gambe vanno per conto loro.',
          'Marbles! Your legs go their own way.',
          '¡Canicas! Las piernas van por su cuenta.',
        ),
      );
      body.trap();
      body.fall(
        new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw))
          .multiplyScalar(2.5)
          .setY(2.2),
      );
    }
    if (tr.peeked)
      toast(
        L(
          'Il pappagallo ha aperto un occhio: torcia giù e chinati, o copri la gabbia.',
          'The parrot opened one eye: torch down and crouch, or cover the cage.',
          'El loro ha abierto un ojo: baja la linterna y agáchate, o tapa la jaula.',
        ),
      );
    if (tr.growled)
      toast(
        L(
          'Il cane ti ha sentito e ringhia: allontanati, o si scatena.',
          'The dog heard you and growls: back off, or it goes wild.',
          'El perro te ha oído y gruñe: aléjate o se lanza.',
        ),
      );
    if (tr.bitten) {
      toast(
        L(
          'Il cane ti azzanna i pantaloni!',
          'The dog sinks its teeth into your trousers!',
          '¡El perro te muerde los pantalones!',
        ),
      );
      if (inv.spill(1.4))
        toast(
          L('E ti è caduta della roba.', 'And you dropped some stuff.', 'Y se te han caído cosas.'),
        );
      makeNoise(6, 'cane');
    }
  }
  /** il nonno del capanno: chi gli gira attorno lo sveglia, e col fucile mira */
  function guardsStep(dt: number) {
    if (guards) {
      const gv = guards.update(
        dt,
        {
          id: net.selfId,
          feet: player.feet,
          crouching: player.crouching,
          out: !!st.down || !!st.hideout || st.arrested,
        },
        { pos: car.position, speed: car.speed },
        (id) =>
          id === net.selfId
            ? player.feet
            : (() => {
                const o = st.others.find((p) => p.id === id);
                return o ? new THREE.Vector3(...o.pos) : null;
              })(),
      );
      if (gv.woke) net.send({ t: 'guard', apt: gv.woke });
      if (gv.fire) net.send({ t: 'guardShot', apt: gv.fire.apt, hit: gv.fire.hit });
    }
  }
  /** la portinaia sveglia che mi vede dal vetro */
  function portersStep() {
    if (porters) {
      const bi = porters.update(
        player.feet,
        player.crouching,
        !!st.down || !!st.hideout || st.arrested,
      );
      if (bi !== null) net.send({ t: 'porter', bi });
    }
  }
  /** la festa di nozze: chi mi vede, la hora, la rissa */
  function partyStep(dt: number, people: People) {
    if (party) {
      const { world } = net;
      const mood = world.partyPanic ? 'panico' : world.partyCaos ? 'rissa' : 'festa';
      const held = grab.held && itemOf(world.lootSeed, grab.held.id);
      const taken = st.strangeT > 0 ? itemOf(world.lootSeed, st.strangeId) : null;
      const pv = party.update(
        dt,
        {
          feet: player.feet,
          lack: weddingLack(myOutfit()),
          armed: !!view.weapon,
          taking: !taken
            ? null
            : !taken.party
              ? 'roba'
              : taken.kind === 'regalo'
                ? 'buste'
                : 'festa',
          carry: lift.held ? 'corpo' : !grab.held ? null : held?.party ? 'festa' : 'roba',
          gone: !!st.down || !!st.hideout || st.arrested,
        },
        [
          {
            id: net.selfId,
            pos: player.feet,
            armed: !!view.weapon,
            down: !!st.down,
            hidden: !!st.hideout || st.arrested,
          },
          ...st.others
            .filter((p) => p.id !== net.selfId)
            .map((p) => ({
              id: p.id,
              pos: people.find((q) => q.id === p.id)?.pos ?? new THREE.Vector3(...p.pos),
              armed: !!p.weapon,
              down: !!p.down,
              hidden: !!p.hidden || p.arrested,
            })),
        ],
        mood,
        world.partyWanted ?? [],
      );
      for (const l of pv.lines) toast(l);
      if (pv.caught) net.send({ t: 'partyCaos', at: pv.caught.toArray() as Vec3 });
      if (pv.seen) net.send({ t: 'partySeen' });
      if (pv.escort) net.send({ t: 'partyCheck', at: player.feet.toArray() as Vec3, me: true });
      if (pv.hit) {
        toast(
          L(
            'Un pugno! Scappa: se non ti vedono più si calmano.',
            'A punch! Run: once they lose sight of you they calm down.',
            '¡Un puñetazo! Huye: si te pierden de vista se calman.',
          ),
        );
        body.fall(pv.hit);
      }
      if (pv.out) {
        toast(
          L(
            '«Fuori! Questa è una festa di famiglia.» Ti spinge via.',
            '“Out! This is a family party.” He shoves you away.',
            '«¡Fuera! Esto es una fiesta familiar.» Te empuja.',
          ),
        );
        body.fall(pv.out);
      }
      if (pv.danceTo) {
        const f = player.feet;
        player.shift(pv.danceTo.x - f.x, 0, pv.danceTo.z - f.z);
      }
    }
  }
  /** lo Scassinatore fiuta le trappole appena entra */
  function sniff() {
    if (role === 'scassinatore')
      for (const a of loot.apartments()) {
        if (
          sniffed.has(a.id) ||
          !a.bounds.containsPoint(player.feet.clone().setY(player.feet.y + 0.5))
        )
          continue;
        sniffed.add(a.id);
        const found = traps.inApt(a.id);
        if (found.length)
          toast(
            L(
              `Occhio, trappole: ${found.map((k) => TRAP_NAME[k]).join(', ')}.`,
              `Watch out, traps: ${found.map((k) => TRAP_NAME[k]).join(', ')}.`,
              `Ojo, trampas: ${found.map((k) => TRAP_NAME[k]).join(', ')}.`,
            ),
          );
      }
  }
  return {
    update(dt: number, t: number) {
      const people = [
        ...mates(),
        ...(st.down || st.hideout ? [] : [{ id: net.selfId, pos: player.feet.clone() }]),
      ];
      residentsStep(dt, t, people);
      trapsStep(dt, people);
      // le macerie della scala crollata non si scavalcano con le mani piene
      barricades.update(!!grab.held || !!lift.held);
      guardsStep(dt);
      portersStep();
      partyStep(dt, people);
      st.strangeT = Math.max(0, st.strangeT - dt);
      hearing.glare(dt);
      sniff();
    },
    /** quando non mi vedono e non ne faccio scattare: a terra, preso, in macchina */
    idle(dt: number, t: number) {
      if (isDay) return;
      const people = st.others
        .filter((p) => p.id !== net.selfId && !p.arrested && !p.hidden)
        .map((p) => ({ id: p.id, pos: new THREE.Vector3(...p.pos) }));
      residentsStep(dt, t, people, true);
      traps.update(
        dt,
        null,
        people.map((p) => p.pos),
      );
    },
  };
}
