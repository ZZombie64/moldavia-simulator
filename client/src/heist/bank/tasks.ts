import * as THREE from 'three';
import {
  BANK_OUT,
  type BankGate,
  DRILL_DOORS,
  type DoorId,
  heistHp,
  type HeistMan,
  type HeistPhoto,
  L,
  MOTO_LOADS,
  PAGER,
  PHOTO_NAME,
  SHUT_DOORS,
  type Vec3,
  bankLocal,
  bankSees,
  bankWorld,
  doorOf,
  doorsOf,
  heistTime,
  inBank,
  loadsOf,
  pick,
  seenThrough,
  wrapAngle,
} from '@game/shared';
import { sfx } from '../../audio/sfx';
import type { Guards } from './guards';
import { type BankDeps, type BankJob, V, yawOf } from './kit';
import type { Stage } from './stage';

/** Quello che si può fare, guardandolo e premendo o tenendo premuto E: un pezzo per posto. */
export function createTasks(d: BankDeps, stage: Stage, guards: Guards) {
  const { st, build, mine, sacks, floorY, bodies, day, men, to } = stage;
  const { lies } = guards;

  let taught = false;

  const goIn = (g: BankGate) => {
    if (!st.h) return;
    build();
    const p = st.inside!.plan;
    const o = doorOf(p, g);
    const r = p.rooms.find((x) => x.id === o.a)!;
    const nx = o.axis === 'z' ? Math.sign((r.x0 + r.x1) / 2 - o.x) : 0,
      nz = o.axis === 'x' ? Math.sign((r.z0 + r.z1) / 2 - o.z) : 0;
    const w = bankWorld({ x: o.x + nx * 1.3, z: o.z + nz * 1.3 });
    sfx.doorOpen();
    d.glitch(0.45);
    d.teleport(w[0], w[1] + 0.02, w[2], yawOf(nx, nz));
    if (d.isDay && !taught) {
      taught = true;
      d.toast(
        L(
          'La banca, da clienti. Guarda quello che serve e tieni premuto E per fotografarlo; dietro gli sportelli non si può stare.',
          'The bank, as customers. Look at what you need and hold E to photograph it; you can’t be behind the counters.',
          'El banco, como clientes. Mira lo que haga falta y mantén E para fotografiarlo; detrás de las ventanillas no se puede estar.',
        ),
      );
    }
  };

  const goOut = (g: BankGate) => {
    const o = BANK_OUT[g];
    const z = o.z + o.nz * 1.6;
    sfx.doorOpen();
    d.glitch(0.45);
    // davanti si esce sul piano del portico, dietro sulla soglia (blender/banca-navi)
    const step = g === 'strada' ? 0.5 : 0.2;
    d.teleport(o.x, d.heightAt(o.x, z) + step, z, yawOf(0, o.nz));
  };

  type Add = (j: Omit<BankJob, 'reach'> & { reach?: number }) => void;

  const best = (role: string) => {
    const m = mine();
    return m && m.role === role ? ' ★' : '';
  };

  /** una porta chiusa: con le chiavi, scassinata, o a spallate (il Forte, o tutti quando non c'è più da stare zitti) */
  function lock(add: Add, id: DoorId, at: THREE.Vector3, reach: number, n = 0) {
    const role = mine()?.role;
    const card = id === 'cancello';
    const how = (card ? st.h!.card : st.h!.keys)
      ? 'chiave'
      : role === 'scassinatore'
        ? 'scasso'
        : role === 'forte' || st.h!.loud
          ? 'forza'
          : 'scasso';
    const name =
      id === 'banco'
        ? L('la porta di servizio', 'the staff door', 'la puerta de servicio')
        : card
          ? L('il cancello', 'the gate', 'la reja')
          : L('la porta', 'the door', 'la puerta');
    add({
      key: `porta:${id}:${n}:${how}`,
      at,
      reach,
      time: heistTime(how, role),
      text:
        how === 'chiave'
          ? card
            ? L(
                `TIENI E · apri ${name} con la tessera`,
                `HOLD E · open ${name} with the card`,
                `MANTÉN E · abre ${name} con la tarjeta`,
              )
            : L(
                `TIENI E · apri ${name} con le chiavi`,
                `HOLD E · open ${name} with the keys`,
                `MANTÉN E · abre ${name} con las llaves`,
              )
          : how === 'scasso'
            ? L(
                `TIENI E · scassina ${name}`,
                `HOLD E · pick ${name}`,
                `MANTÉN E · fuerza la cerradura de ${name}`,
              ) + best('scassinatore')
            : L(
                `TIENI E · sfonda ${name} (fa rumore)`,
                `HOLD E · break ${name} (noisy)`,
                `MANTÉN E · revienta ${name} (hace ruido)`,
              ) + best('forte'),
      sound: how === 'forza' ? () => sfx.thud(at.toArray() as Vec3, 0.5) : undefined,
      done: () => d.send({ a: 'open', d: id, how }),
    });
  }

  /** dentro e fuori: rialzare un compagno, raccogliere l'oro caduto */
  function common(add: Add) {
    const m = mine();
    if (!st.h || !m) return;
    for (const o of d.others()) {
      if (o.id === st.me!.id || !st.h.men[o.id]?.down) continue;
      add({
        key: `rialza:${o.id}`,
        at: V(o.pos).setY(o.pos[1] + 0.4),
        reach: 2.8,
        sharp: 0.5,
        time: heistTime('revive', m.role),
        text: L(
          `TIENI E · rialza ${o.name}`,
          `HOLD E · get ${o.name} back up`,
          `MANTÉN E · levanta a ${o.name}`,
        ),
        sound: () => sfx.tape(),
        done: () => d.send({ a: 'revive', id: o.id }),
      });
    }
    // il cercapersone prima di tutto il resto
    for (const [k, t] of Object.entries(st.h.pagers)) {
      const at = lies(k);
      if (!at || t - d.now() > PAGER.ms) continue;
      add({
        key: `cerca:${k}`,
        at: at.setY(at.y + 0.1),
        reach: 2.8,
        sharp: 0.6,
        time: heistTime('pager', m.role),
        text:
          L(
            'TIENI E · rispondi al cercapersone',
            'HOLD E · answer the pager',
            'MANTÉN E · contesta al busca',
          ) +
          ` (${Math.min(st.h.answered + 1, PAGER.max + 1)}/${PAGER.max})` +
          best('hacker'),
        done: () => d.send({ a: 'pager', k, at: lies(k)?.toArray() as Vec3 }),
      });
    }
    if (!st.h.loud && !m.body && !m.tool)
      for (const [k, o] of sacks) {
        const f = st.h.fallen[k];
        if (!f || f.by || f.hid !== undefined || st.h.pagers[k]) continue;
        add({
          key: `spalla:${k}`,
          at: o.position.clone().setY(floorY + 0.25),
          reach: 2.6,
          time: 0.9,
          text:
            L(
              'TIENI E · carica il sacco in spalla',
              'HOLD E · carry the bag',
              'MANTÉN E · échate la bolsa al hombro',
            ) + best('forte'),
          sound: () => sfx.heave(),
          done: () => d.send({ a: 'carry', k }),
        });
      }
    // con l'allarme partito non serve più nasconderli
    if (m.sacks > 0 && !st.h.loud)
      for (const [k, b] of bodies)
        if (!st.h.pagers[k])
          add({
            key: `sacco:${k}`,
            at: b.torso.clone(),
            reach: 2.6,
            time: heistTime('sack', m.role),
            text:
              L(
                'TIENI E · chiudilo in un sacco',
                'HOLD E · put them in a body bag',
                'MANTÉN E · mételo en una bolsa',
              ) + ` (${m.sacks})`,
            sound: () => sfx.tape(),
            done: () => d.send({ a: 'sack', k, at: lies(k)?.toArray() as Vec3 }),
          });
    st.h.drops.forEach((x, i) =>
      add({
        key: `terra:${i}`,
        at: V(x.pos).setY(x.pos[1] + 0.3),
        reach: 2.6,
        time: 0,
        text: x.tool
          ? L('E · raccogli il trapano', 'E · pick up the drill', 'E · recoge el taladro')
          : L(
              'E · raccogli il bottino caduto',
              'E · pick up the dropped loot',
              'E · recoge el botín caído',
            ),
        done: () => {
          sfx.pickup();
          d.send({ a: 'drop', i });
        },
      }),
    );
  }

  /** di giorno: la foto per la lavagna */
  function photo(add: Add, what: HeistPhoto, at: THREE.Vector3, seen?: { x: number; z: number }) {
    const p = d.prep();
    if (!p || p.photos.includes(what) || !st.me) return;
    if (inBank(at.toArray())) {
      if (!st.inside || !st.h) return;
      const [ax, , az] = bankLocal(st.me.feet.toArray()),
        [bx, , bz] = bankLocal(at.toArray());
      if (
        !bankSees(
          st.inside.plan,
          seenThrough(st.h),
          { x: ax, z: az },
          seen ?? { x: bx, z: bz },
          1.6,
        )
      )
        return;
    }
    add({
      key: `foto:${what}`,
      at,
      reach: 12,
      // le guardie camminano: basta tenerle più o meno in mezzo
      sharp: what === 'guardie' ? 0.95 : 0.985,
      time: 1.4,
      text: L(
        `TIENI E · fotografa ${pick(PHOTO_NAME[what])}`,
        `HOLD E · photograph ${pick(PHOTO_NAME[what])}`,
        `MANTÉN E · fotografía ${pick(PHOTO_NAME[what])}`,
      ),
      done: () => {
        d.glitch(0.3);
        sfx.camera();
        d.send({ a: 'photo', what });
      },
    });
  }

  /** un punto della banca, nel mondo */
  const inBankAt = (s: { x: number; y?: number; z: number }, dy = 0) =>
    V(bankWorld(s)).setY(-30 + (s.y ?? 0) + dy);

  /** da fuori: le due porte della banca */
  function outside(add: Add) {
    if (!st.me) return;
    for (const g of ['strada', 'retro'] as const) {
      const o = BANK_OUT[g];
      const at = new THREE.Vector3(o.x, d.heightAt(o.x, o.z) + 1.3, o.z);
      // l'uscita sul retro si fotografa anche da qualche metro
      if (st.me.feet.distanceTo(at) > (d.isDay && g === 'retro' ? 10 : 4)) continue;
      const key = `banca:${g}`;
      if (d.isDay) {
        if (g === 'strada' && (st.h ?? day()))
          add({
            key,
            at,
            reach: 2.8,
            time: 0,
            text: L('E · entra in banca', 'E · go into the bank', 'E · entra en el banco'),
            done: () => goIn(g),
          });
        // solo da dietro: di fianco c'è lo spigolo della banca
        else if (g === 'retro' && st.me.feet.z < o.z) photo(add, 'retro', at);
        continue;
      }
      if (!st.h) {
        add({
          key,
          at,
          reach: 2.8,
          time: 0,
          text: L(
            'La banca di notte è chiusa: per il colpo c’è la lavagna in garage',
            'The bank is closed at night: for the heist there’s the board in the garage',
            'El banco cierra de noche: para el golpe está la pizarra del garaje',
          ),
          done: () => {},
        });
        continue;
      }
      if (st.h.open.includes(g))
        add({
          key,
          at,
          reach: 2.8,
          time: 0,
          text: L('E · entra', 'E · go in', 'E · entra'),
          done: () => goIn(g),
        });
      else lock(add, g, at, 2.8);
    }
  }

  /** fuori, nel colpo: il baule dell'auto, il sidecar, la garitta del ponte */
  function atTheCar(add: Add) {
    if (!st.h || !st.me) return;
    const m = mine();
    const { at: boot, open: up, ground } = d.trunk();
    if (!m) return;
    // con le mani piene (il samovar) E lo lascia cadere nel baule: qui niente altro
    const open = up && !st.me.heavy && st.me.feet.distanceTo(boot) < 3.2;
    const side = new THREE.Vector3(0, 0, 1).transformDirection(ground.matrixWorld);
    const spot = (z: number, y = 0) =>
      boot
        .clone()
        .addScaledVector(side, z)
        .setY(boot.y + y - 0.25);
    // si chiude dallo sportello alzato: sul fondo ci sono già la roba da prendere e il bottino da caricare
    if (open)
      add({
        key: 'baule:chiudi',
        at: ground.localToWorld(new THREE.Vector3(-1.9, 1.85, 0)),
        reach: 3,
        sharp: 0.8,
        time: 0,
        text: L('E · chiudi il baule', 'E · close the boot', 'E · cierra el maletero'),
        done: () => d.trunk().turn(),
      });
    if (open && st.h.tool === 'auto')
      add({
        key: 'attrezzo',
        at: spot(0.1),
        reach: 3,
        sharp: 0.75,
        time: 0.8,
        text:
          L(
            'TIENI E · prendi il trapano',
            'HOLD E · take the drill',
            'MANTÉN E · coge el taladro',
          ) + best('forte'),
        done: () => {
          sfx.heave();
          d.send({ a: 'tool' });
        },
      });
    if (open && st.h.stock.ammo)
      add({
        key: 'baule:colpi',
        at: spot(-0.55),
        reach: 3,
        sharp: 0.8,
        time: 0,
        text: L(
          `E · munizioni (${st.h.stock.ammo})`,
          `E · ammo (${st.h.stock.ammo})`,
          `E · munición (${st.h.stock.ammo})`,
        ),
        done: () => {
          d.send({ a: 'stock', what: 'ammo' });
          d.refill();
        },
      });
    if (open && st.h.stock.medkits && m.hp < heistHp(m))
      add({
        key: 'baule:cura',
        at: spot(0.6),
        reach: 3,
        sharp: 0.8,
        time: heistTime('medkit', m.role),
        text: L(
          `TIENI E · medicati (${st.h.stock.medkits})`,
          `HOLD E · patch yourself up (${st.h.stock.medkits})`,
          `MANTÉN E · cúrate (${st.h.stock.medkits})`,
        ),
        sound: () => sfx.tape(),
        done: () => d.send({ a: 'stock', what: 'medkits' }),
      });
    if (m.bag && open)
      add({
        key: 'carica',
        at: spot(0, 0.1),
        reach: 3,
        sharp: 0.75,
        time: 1,
        text: L(
          'TIENI E · carica il bottino in auto',
          'HOLD E · load the loot into the car',
          'MANTÉN E · carga el botín en el coche',
        ),
        done: () => {
          d.send({ a: 'load' });
          sfx.stash();
        },
      });
    const moto = m.bag && st.h.moto !== undefined && !st.me.heavy ? d.moto() : null;
    if (moto?.still)
      add({
        key: 'moto',
        at: moto.at,
        reach: 2.6,
        sharp: 0.7,
        time: st.h.moto! < MOTO_LOADS ? 1 : 0,
        text:
          st.h.moto! < MOTO_LOADS
            ? L(
                `TIENI E · carica il bottino nel sidecar (${st.h.moto} di ${MOTO_LOADS})`,
                `HOLD E · load the loot into the sidecar (${st.h.moto} of ${MOTO_LOADS})`,
                `MANTÉN E · carga el botín en el sidecar (${st.h.moto} de ${MOTO_LOADS})`,
              )
            : L('Il sidecar è pieno', 'The sidecar is full', 'El sidecar está lleno'),
        done: () => {
          if (st.h!.moto! >= MOTO_LOADS) return;
          d.send({ a: 'load', on: 'moto' });
          sfx.stash();
        },
      });
    if (st.h.bridge)
      add({
        key: 'ponte',
        at: d.hut,
        reach: 3.5,
        sharp: 0.3,
        time: heistTime('bridge', m?.role),
        text: L(
          'TIENI E · riabbassa il ponte',
          'HOLD E · lower the bridge again',
          'MANTÉN E · vuelve a bajar el puente',
        ),
        sound: () => sfx.crank(),
        done: () => d.send({ a: 'bridge' }),
      });
  }

  /** le due uscite, da dentro */
  function exits(add: Add) {
    if (!st.h || !st.inside || !st.me) return;
    const p = st.inside.plan;
    for (const g of ['strada', 'retro'] as const) {
      const o = doorOf(p, g);
      const pt = inBankAt(o, 1.2);
      if (st.h.open.includes(g) || d.isDay)
        add({
          key: `esci:${g}`,
          at: pt,
          time: 0,
          text: L('E · esci', 'E · go out', 'E · sal'),
          done: () => goOut(g),
        });
      else
        add({
          key: `esci:${g}`,
          at: pt,
          time: 1.6,
          text: L(
            'TIENI E · tira i catenacci da dentro',
            'HOLD E · draw the bolts from inside',
            'MANTÉN E · descorre los cerrojos desde dentro',
          ),
          done: () => d.send({ a: 'open', d: g, how: 'scasso' }),
        });
    }
  }

  /** di giorno: quello che si può fotografare */
  function photos(add: Add) {
    if (!st.h || !st.inside || !st.me) return;
    const p = st.inside.plan;
    // quello che sta sul muro si guarda da un palmo più avanti: dal di qua del muro giusto
    const fore = (s: { x: number; z: number; yaw: number }) => ({
      x: s.x + Math.cos(s.yaw) * 0.4,
      z: s.z - Math.sin(s.yaw) * 0.4,
    });
    p.telecamere.forEach((s) => photo(add, 'telecamere', inBankAt(s), fore(s)));
    for (const m of men.values()) photo(add, 'guardie', m.pos.clone().setY(m.pos.y + 1.3));
    photo(add, 'quadro', inBankAt(p.quadro), fore(p.quadro));
    const c = doorOf(p, 'caveau');
    photo(
      add,
      'caveau',
      inBankAt({ x: c.x + Math.cos(c.yaw) * 0.6, z: c.z - Math.sin(c.yaw) * 0.6 }, 1.4),
    );
    const r = doorOf(p, 'retro');
    photo(
      add,
      'retro',
      inBankAt({ x: r.x + Math.cos(r.yaw) * 0.4, z: r.z - Math.sin(r.yaw) * 0.4 }, 1.6),
    );
  }

  /** le porte dentro: aprirle, e accostarle per non farle vedere aperte */
  function doors(add: Add) {
    if (!st.h || !st.inside || !st.me) return;
    const p = st.inside.plan;
    for (const id of ['banco', 'cancello'] as const)
      if (!st.h.open.includes(id))
        doorsOf(p, id).forEach((o, i) => lock(add, id, inBankAt(o, 1.2), 2.2, i));
    if (!st.h.loud)
      for (const id of SHUT_DOORS) {
        if (!st.h.open.includes(id)) continue;
        const o = doorOf(p, id);
        const shut = st.h.shut.includes(id);
        // aperta, l'anta sta di lato: si guarda lo stipite
        const side = shut ? 0 : -o.w / 2;
        add({
          key: `accosta:${id}:${shut}`,
          at: inBankAt(o.axis === 'x' ? { x: o.x + side, z: o.z } : { x: o.x, z: o.z + side }, 1.2),
          sharp: 0.9,
          time: id === 'blindata' ? 0.8 : 0,
          text: shut
            ? L('E · riapri la porta', 'E · open the door again', 'E · vuelve a abrir la puerta')
            : L(
                'E · accosta la porta, così non la vedono',
                'E · pull the door to, so they don’t see it',
                'E · entorna la puerta, así no la ven',
              ),
          done: () => {
            sfx.doorOpen(bankWorld({ x: o.x, y: 1.2, z: o.z }));
            d.send({ a: 'shut', d: id });
          },
        });
      }
  }

  /** sportelli e uffici: tessera, telefono, leve dei raggi, cassette */
  function offices(add: Add, role: HeistMan['role']) {
    if (!st.h || !st.inside || !st.me) return;
    const p = st.inside.plan;
    if (!st.h.card && !st.h.open.includes('cancello'))
      add({
        key: 'tessera',
        at: inBankAt(p.tessera),
        time: 0,
        text: L(
          'E · prendi la tessera del cancello',
          'E · take the gate card',
          'E · coge la tarjeta de la reja',
        ),
        done: () => {
          sfx.pickup();
          d.send({ a: 'card' });
        },
      });
    if (st.h.event?.what === 'telefono')
      add({
        key: 'telefono',
        at: inBankAt(p.telefono, 0.1),
        time: 1.5,
        text: L(
          'TIENI E · rispondi al telefono',
          'HOLD E · answer the phone',
          'MANTÉN E · contesta al teléfono',
        ),
        done: () => d.send({ a: 'phone' }),
      });
    if (!st.h.beamsOff)
      p.leve.forEach((s, i) => {
        if (!st.h!.levers[i])
          add({
            key: `leva:${i}`,
            at: inBankAt(s),
            time: heistTime('lever', role),
            text: L(
              'TIENI E · tira giù la leva dei raggi',
              'HOLD E · pull the beam lever down',
              'MANTÉN E · baja la palanca de los rayos',
            ),
            done: () => d.send({ a: 'lever', i }),
          });
      });
    p.cassette.forEach((s, i) => {
      if (!st.h!.boxes.includes(i))
        add({
          key: `cassetta:${i}`,
          at: inBankAt(s),
          sharp: 0.92,
          time: heistTime('box', role),
          text:
            L(
              'TIENI E · forza la cassetta',
              'HOLD E · force the deposit box',
              'MANTÉN E · fuerza la caja de seguridad',
            ) + best('scassinatore'),
          sound: () => sfx.crank(),
          done: () => d.send({ a: 'box', i }),
        });
    });
  }

  /** con un sacco in spalla: i cassoni, o per terra */
  function body(add: Add, m: HeistMan) {
    if (!st.h || !st.inside || !st.me) return;
    const p = st.inside.plan;
    if (m.body) {
      p.cassoni.forEach((s, i) => {
        const full = Object.values(st.h!.fallen).some((f) => f.hid === i);
        add({
          key: `cassone:${i}`,
          at: inBankAt(s, 0.7),
          reach: 2.6,
          time: full ? 0 : 1.4,
          text: full
            ? L(
                'Questo cassone è già pieno',
                'This chest is already full',
                'Este arcón ya está lleno',
              )
            : L(
                'TIENI E · chiudi il sacco nel cassone',
                'HOLD E · hide the bag in the chest',
                'MANTÉN E · mete la bolsa en el arcón',
              ),
          done: () => {
            if (full) return;
            sfx.stash();
            d.send({ a: 'lay', i });
          },
        });
      });
      // posarlo: guardando per terra, dove si è
      add({
        key: 'posa',
        at: st.me.feet.clone().add(new THREE.Vector3(st.me.look.x, 0, st.me.look.z).setLength(1.2)),
        reach: 3,
        sharp: 0.35,
        time: 0,
        text: L('E · posa il sacco', 'E · put the bag down', 'E · deja la bolsa'),
        done: () => d.send({ a: 'lay' }),
      });
    }
  }

  /** telecamere, allarme, chiavi, i due mezzi biglietti col codice */
  function controls(add: Add, role: HeistMan['role']) {
    if (!st.h || !st.inside || !st.me) return;
    const p = st.inside.plan;
    if (!st.h.camsOff && !st.h.loud)
      add({
        key: 'cams',
        at: inBankAt(p.monitor, 0.3),
        reach: 2.4,
        time: heistTime('cams', role),
        text:
          L(
            'TIENI E · spegni le telecamere',
            'HOLD E · switch off the cameras',
            'MANTÉN E · apaga las cámaras',
          ) + best('hacker'),
        sound: () => sfx.ui(),
        done: () => d.send({ a: 'cams' }),
      });
    if (!st.h.alarmOff && !st.h.loud)
      add({
        key: 'allarme',
        at: inBankAt(p.quadro),
        time: heistTime('alarm', role),
        text:
          L(
            'TIENI E · stacca l’allarme',
            'HOLD E · disconnect the alarm',
            'MANTÉN E · desconecta la alarma',
          ) +
          (role === 'hacker'
            ? ''
            : L(
                ' (piano: puoi sbagliare filo)',
                ' (slow: you might cut the wrong wire)',
                ' (con calma: puedes cortar el cable que no es)',
              )) +
          best('hacker'),
        done: () => d.send({ a: 'alarm' }),
      });
    if (!st.h.keys)
      add({
        key: 'chiavi',
        at: inBankAt(p.chiavi),
        time: 0,
        text: L('E · prendi le chiavi', 'E · take the keys', 'E · coge las llaves'),
        done: () => {
          sfx.pickup();
          d.send({ a: 'keys' });
        },
      });
    if (!st.h.code)
      p.note.forEach((s, i) => {
        if (!st.h!.notes.includes(i))
          add({
            key: `nota:${i}`,
            at: inBankAt(s),
            time: 0,
            text: L(
              'E · prendi il mezzo biglietto col codice',
              'E · take the half note with the code',
              'E · coge la media nota con el código',
            ),
            done: () => {
              sfx.map(true);
              d.send({ a: 'code' });
            },
          });
      });
  }

  /** il trapano: si monta sulla porta corazzata, poi si smonta e si porta al caveau; e il tastierino */
  function drill(add: Add, m: HeistMan, next: (typeof DRILL_DOORS)[number] | undefined) {
    if (!st.h || !st.inside || !st.me) return;
    const p = st.inside.plan;
    const role = m.role;
    if (next) {
      const pt = inBankAt(p.trapani[next], 1.1);
      if (st.h.drill?.jam || (!st.h.drill && m.tool))
        add({
          key: 'trapano',
          at: pt,
          reach: 2.5,
          time: heistTime('drill', role),
          text:
            (st.h.drill
              ? L(
                  'TIENI E · sblocca il trapano',
                  'HOLD E · unjam the drill',
                  'MANTÉN E · desatasca el taladro',
                )
              : L(
                  'TIENI E · monta il trapano',
                  'HOLD E · set up the drill',
                  'MANTÉN E · monta el taladro',
                )) + best('scassinatore'),
          sound: () => sfx.crank(),
          done: () => d.send({ a: 'drill' }),
        });
      else if (!st.h.drill && (st.h.tool === 'auto' || st.h.tool === 'preso'))
        add({
          key: 'trapano:manca',
          at: inBankAt(doorOf(p, next), 1.3),
          time: 0,
          text:
            st.h.tool === 'auto'
              ? L(
                  'Qui ci vuole il trapano: è nel baule dell’auto',
                  'You need the drill here: it’s in the boot of the car',
                  'Aquí hace falta el taladro: está en el maletero del coche',
                )
              : L(
                  'Qui ci vuole il trapano: ce l’ha un compagno',
                  'You need the drill here: a friend has it',
                  'Aquí hace falta el taladro: lo lleva alguien de la banda',
                ),
          done: () => {},
        });
      if (!st.h.drill && (st.h.tool === 'blindata' || st.h.tool === 'caveau'))
        add({
          key: 'smonta',
          at: inBankAt(p.trapani[st.h.tool], 1),
          reach: 2.5,
          time: 2,
          text:
            L(
              'TIENI E · smonta il trapano e prendilo',
              'HOLD E · take the drill down and carry it',
              'MANTÉN E · desmonta el taladro y cógelo',
            ) + best('forte'),
          sound: () => sfx.crank(),
          done: () => d.send({ a: 'tool' }),
        });
    }
    if (next && st.h.open.includes('blindata')) {
      if (!st.h.loud && !st.h.bolts)
        add(
          st.h.code
            ? {
                key: 'codice',
                at: inBankAt(p.tastierino),
                time: heistTime('codice', role),
                text: L(
                  'TIENI E · batti il codice (rientra metà dei perni)',
                  'HOLD E · type in the code (half the bolts slide back)',
                  'MANTÉN E · teclea el código (entran la mitad de los pernos)',
                ),
                sound: () => sfx.ui(),
                done: () => d.send({ a: 'open', d: 'caveau', how: 'codice' }),
              }
            : {
                key: 'hack',
                at: inBankAt(p.tastierino),
                time: heistTime('hack', role),
                text:
                  L(
                    'TIENI E · ricava il codice dal tastierino',
                    'HOLD E · work out the code from the keypad',
                    'MANTÉN E · saca el código del teclado',
                  ) + best('hacker'),
                sound: () => sfx.ui(),
                done: () => d.send({ a: 'code' }),
              },
        );
    }
  }

  /** nel caveau aperto: l'oro e il samovar */
  function vault(add: Add, m: HeistMan) {
    if (!st.h || !st.inside || !st.me) return;
    const p = st.inside.plan;
    const role = m.role;
    const room = loadsOf(role) - m.bag;
    st.h.piles.forEach((n, i) => {
      if (n)
        add({
          key: `oro:${i}`,
          at: inBankAt(p.piles[i]!, 0.7),
          time: room > 0 ? heistTime('gold', role) : 0,
          text:
            room > 0
              ? L(
                  `TIENI E · riempi il borsone (${m.bag}/${loadsOf(role)})`,
                  `HOLD E · fill your bag (${m.bag}/${loadsOf(role)})`,
                  `MANTÉN E · llena la bolsa (${m.bag}/${loadsOf(role)})`,
                )
              : L(
                  'Il borsone è pieno: portalo in auto',
                  'Your bag is full: take it to the car',
                  'La bolsa está llena: llévala al coche',
                ),
          sound: () => sfx.clunk(null, 0.5),
          done: () => {
            if (room > 0) d.send({ a: 'gold', i });
          },
        });
    });
    if (!st.h.glass)
      add({
        key: 'teca',
        at: inBankAt(p.teca, 1.3),
        time: heistTime('glass', role),
        text:
          L(
            'TIENI E · rompi la teca del samovar',
            'HOLD E · smash the samovar case',
            'MANTÉN E · rompe la vitrina del samovar',
          ) +
          (st.h.alarmOff || st.h.loud
            ? ''
            : L(' (ha l’allarme!)', ' (it’s alarmed!)', ' (¡tiene alarma!)')),
        done: () => {
          sfx.shatter(bankWorld({ ...p.teca, y: 1.3 }), 1);
          d.send({ a: 'glass' });
        },
      });
  }

  /** medicazioni e munizioni */
  function supplies(add: Add, m: HeistMan) {
    if (!st.h || !st.inside || !st.me) return;
    const p = st.inside.plan;
    const role = m.role;
    const full = heistHp(m);
    p.medicazioni.forEach((s, i) => {
      const uses = st.h!.medkits.filter((k) => k === i).length;
      if (uses && m.hp < full)
        add({
          key: `cura:${i}`,
          at: inBankAt(s),
          time: heistTime('medkit', role),
          text: L(
            `TIENI E · medicati (${uses})`,
            `HOLD E · patch yourself up (${uses})`,
            `MANTÉN E · cúrate (${uses})`,
          ),
          sound: () => sfx.tape(),
          done: () => d.send({ a: 'medkit', i }),
        });
    });
    add({
      key: 'munizioni',
      at: inBankAt(p.munizioni),
      time: 0,
      text: L('E · prendi le munizioni', 'E · take the ammo', 'E · coge la munición'),
      done: () => d.refill(),
    });
  }

  /** le guardie: solo da dietro (puntate, non si arrendono: chiamano) */
  function sleepers(add: Add, role: HeistMan['role']) {
    if (!st.h || !st.inside || !st.me) return;
    if (!st.h.loud)
      for (const g of men.values()) {
        const dx = st.me.feet.x - g.pos.x,
          dz = st.me.feet.z - g.pos.z;
        if (Math.hypot(dx, dz) > 1.9) continue;
        const behind = Math.cos(wrapAngle(yawOf(dx, dz) - g.yaw)) < 0.2;
        if (g.net.mode !== 'preso' && !behind) continue;
        add({
          key: `ko:${g.net.k}`,
          at: g.pos.clone().setY(g.pos.y + 1.2),
          time: heistTime('ko', role),
          text: L(
            'TIENI E · mettila a dormire',
            'HOLD E · put them to sleep',
            'MANTÉN E · déjalo dormido',
          ),
          done: () => {
            sfx.thud(g.pos.toArray() as Vec3, 0.5);
            d.send({ a: 'ko', k: g.net.k });
          },
        });
      }
  }

  /** quello che si può fare adesso, qui intorno */
  function jobs(): BankJob[] {
    const out: BankJob[] = [];
    if (!st.me || st.me.riding || st.me.out) return out;
    const add: Add = (j) => out.push({ reach: 2.2, ...j });
    if (!inBank(st.me.feet.toArray())) {
      outside(add);
      if (st.h && !d.isDay && mine()) {
        atTheCar(add);
        common(add);
      }
      return out;
    }
    if (!st.h || !st.inside) return out;
    exits(add);
    if (d.isDay) {
      photos(add);
      return out;
    }
    const m = mine();
    if (!m) return out;
    const next = DRILL_DOORS.find((x) => !st.h!.open.includes(x));
    doors(add);
    offices(add, m.role);
    body(add, m);
    controls(add, m.role);
    drill(add, m, next);
    if (!next) vault(add, m);
    supplies(add, m);
    sleepers(add, m.role);
    common(add);
    return out;
  }

  const choose = () => {
    let score = 0;
    st.job = null;
    if (!st.me) return;
    for (const j of jobs()) {
      to.copy(j.at).sub(st.me.eye);
      const far = to.length();
      if (far > j.reach + 0.9 || (j.reach < 5 && st.me.feet.distanceTo(j.at) > j.reach + 1.2))
        continue;
      const c = to.divideScalar(Math.max(0.01, far)).dot(st.me.look);
      if (c < (j.sharp ?? 0.86)) continue;
      // la foto prima di «esci»: sul retro stanno nello stesso punto
      const s = c + 0.15 / (1 + far) + (j.key.startsWith('foto:') ? 0.25 : 0);
      if (s <= score) continue;
      score = s;
      st.job = j;
    }
  };

  return { goOut, choose, goIn };
}

export type Tasks = ReturnType<typeof createTasks>;
