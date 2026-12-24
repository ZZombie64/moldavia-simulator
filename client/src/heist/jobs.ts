import * as THREE from 'three';
import {
  AUTO_TIME,
  BAGS_ITEM,
  BAGS_SPOT,
  BANK,
  SAMOVAR_ITEM,
  bankPlan,
  bankWorld,
  BRIDGE_RANK,
  DRILL_ITEM,
  HEIST_NEEDS,
  JOB_APT,
  JOB_DROP,
  L,
  SETUP_CARD,
  TURNER,
  autoSpot,
  drillSpot,
  pick,
  rankOf,
  silencersReady,
  vanTonight,
  vanZone,
  type ClientMessage,
  type GangState,
  type HeistSetup,
  type JobRide,
  type PlayerState,
  type Role,
  type ServerMessage,
  type SidecarState,
} from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { makeSeatedPuppet, puppetLook } from '../characters/puppet';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import type { Loot } from '../items/loot';
import { createSidecar, type Sidecar } from '../vehicles/sidecar';
import type { Physics } from '../world/physics';
import type { HintView, Mark } from './hud';

// I setup del colpo nelle notti normali, dal lato di chi gioca (docs/colpo-banca.md, shared/src/heistJobs.ts): il furgone
// delle armi che gira col suo autista, l'auto della fuga, il trapano nel cantiere, il tornitore di Navi, e il
// promemoria a schermo di quello che si è scelto di seguire sulla lavagna del colpo.

/** il setup seguito: lo sceglie la lavagna del colpo (ui/heistBoard.ts) e resta fra una notte e l'altra */
export const tracking: { what: HeistSetup | null } = { what: null };

export interface JobsDeps {
  scene: THREE.Scene;
  phys: Physics;
  loot: Loot;
  isDay: boolean;
  heist: boolean;
  seed: number;
  gang(): GangState;
  selfId: string;
  role: Role | null;
  heightAt(x: number, z: number): number;
  send(m: ClientMessage): void;
  /** il mezzo su cui sto ancora seduto: non si toglie da sotto */
  ridden(): Sidecar | null;
}

/** quanto dura l'antifurto (s) */
const WAIL = 22;

export function createJobs(d: JobsDeps) {
  const night = !d.isDay && !d.heist;
  const open = () => night && rankOf(d.gang()) >= BRIDGE_RANK;
  const done = (s: HeistSetup) => !!d.gang().heist?.done.includes(s);

  // ---- il trapano: roba pesante come le altre, ma sta in un cantiere
  const drill = drillSpot(d.seed);
  const drillOn = open() && !done('trapano');
  const bagsOn = open() && !done('sacchi');
  const teca = bankPlan(d.gang().heist?.seed ?? 1).teca;
  d.loot.setExtra(JOB_APT, () => [
    ...(drillOn
      ? [
          {
            id: DRILL_ITEM,
            kind: 'trapanoCaveau' as const,
            pos: new THREE.Vector3(drill.at[0], d.heightAt(...drill.at) + 0.05, drill.at[1]),
            yaw: drill.yaw,
            yard: true,
          },
        ]
      : []),
    ...(bagsOn
      ? [
          {
            id: BAGS_ITEM,
            kind: 'sacchiCadaveri' as const,
            pos: new THREE.Vector3(
              BAGS_SPOT.at[0],
              d.heightAt(...BAGS_SPOT.at) + 0.05,
              BAGS_SPOT.at[1],
            ),
            yaw: BAGS_SPOT.yaw,
            yard: true,
          },
        ]
      : []),
    // nel colpo: il samovar d'oro, nella sua teca; si trascina come tutta la roba pesante
    ...(d.heist
      ? [
          {
            id: SAMOVAR_ITEM,
            kind: 'samovarOro' as const,
            pos: new THREE.Vector3(...bankWorld({ ...teca, y: 1 })),
            yaw: teca.yaw,
            yard: true,
          },
        ]
      : []),
  ]);

  // ---- il furgone e l'auto
  const rides = new Map<JobRide, Sidecar>();
  const taken = new Set<JobRide>();
  let driver: THREE.Object3D | null = null;
  let thrown: { rag: Ragdoll; t: number } | null = null;
  let wail = 0;
  let nextHonk = 0;
  const make = (id: JobRide, s: SidecarState) => {
    const [x, , z] = s.pos!;
    const r = createSidecar(
      d.scene,
      d.phys,
      d.heightAt,
      { pos: new THREE.Vector3(x, 0, z), yaw: s.yaw ?? 0 },
      id,
      id,
    );
    r.attach(d.selfId, (m) => d.send(m));
    rides.set(id, r);
    if (id === 'van' && !s.rider && !taken.has('van')) {
      driver = makeSeatedPuppet(null).group;
      r.board(driver);
    }
    return r;
  };
  /** l'autista tirato giù: vola fuori dalla portiera e resta lì a dormire */
  const throwDriver = (r: Sidecar) => {
    if (!driver) return;
    driver.removeFromParent();
    driver = null;
    const left = new THREE.Vector3(-Math.sin(r.yaw), 0, -Math.cos(r.yaw));
    const at = r.position.clone().addScaledVector(left, 1.6);
    at.y = d.heightAt(at.x, at.z) + 0.15;
    const push = left.multiplyScalar(2.6).setY(1.6);
    thrown = { rag: createRagdoll(d.phys, d.scene, at, r.yaw, puppetLook(null), push), t: 0 };
    sfx.carDoor([at.x, at.y + 1, at.z]);
    sfx.drop([at.x, at.y, at.z]);
  };

  function snapshot(list: SidecarState[] | undefined, players: PlayerState[], now: number) {
    if (!night) return;
    const seen = new Set<JobRide>();
    for (const s of list ?? []) {
      const id = s.apt as JobRide;
      seen.add(id);
      const r = rides.get(id) ?? make(id, s);
      if (s.rider && !taken.has(id)) {
        taken.add(id);
        if (id === 'van') throwDriver(r);
        else wail = WAIL;
      }
      r.apply(s, players, now);
    }
    // consegnati: li hanno già messi sotto un telo
    for (const [id, r] of rides) {
      if (seen.has(id)) continue;
      // chi guidava scende (game/night.ts), poi il mezzo sparisce
      if (r.mine)
        r.apply(
          {
            apt: id,
            rider: null,
            pos: r.position.toArray(),
            yaw: r.yaw,
            speed: 0,
            throttle: 0,
            steer: 0,
          },
          players,
          now,
        );
      else if (id !== held()) {
        r.dispose();
        rides.delete(id);
      }
    }
  }

  // ---- il tornitore
  const turner = open() && !done('silenziatori') ? assetMesh('tornitore').group : null;
  const turnerAt = new THREE.Vector3(TURNER.pos[0], d.heightAt(...TURNER.pos), TURNER.pos[1]);
  if (turner) {
    turner.position.copy(turnerAt);
    // le persone guardano −z
    turner.rotation.y = TURNER.yaw - Math.PI / 2;
    d.scene.add(turner);
  }
  const turnerPoint = turnerAt.clone().setY(turnerAt.y + 1.2);

  /** tenendo premuto E: tirare giù l'autista, forzare l'auto */
  function theft(id: JobRide) {
    if (taken.has(id)) return null;
    return {
      time: () =>
        id === 'van'
          ? 1.4
          : d.role === 'scassinatore'
            ? AUTO_TIME.scassinatore
            : AUTO_TIME.chiunque,
      noise: id === 'van' ? 1 : 2.5,
      done: () => d.send({ t: 'sidecarRide', on: true, which: id }),
    };
  }
  function ridePrompt(id: JobRide, r: Sidecar) {
    if (r.rider) return '';
    if (id === 'van' && Math.abs(r.speed) > 1.2 && !taken.has('van'))
      return L('Mettiti davanti: si deve fermare', 'Stand in front of it: it has to stop');
    if (!taken.has(id))
      return id === 'van'
        ? L('TIENI E · tira giù l’autista', 'HOLD E · pull the driver out')
        : L('TIENI E · forza l’auto della fuga', 'HOLD E · break into the getaway car');
    return L('E · guida', 'E · drive');
  }

  /** cosa si può fare col tornitore, con quello che si ha in mano */
  function turnerJob(held: { id: string; kind: string } | null) {
    const p = d.gang().heist;
    if (!turner || !p) return null;
    if (silencersReady(p, d.gang().nights))
      return {
        text: L('E · ritira i silenziatori', 'E · pick up the silencers'),
        act: () => d.send({ t: 'heist', act: { a: 'pickup' } }),
      };
    if (p.done.includes('silenziatori') || p.parts !== undefined)
      return {
        text: L('Il tornitore: «Torna un’altra notte»', 'The turner: “Come back another night”'),
      };
    if (held?.kind === 'termosifone')
      return {
        text: L('E · dagli il termosifone', 'E · give him the radiator'),
        act: () => d.send({ t: 'heist', act: { a: 'parts', item: held.id } }),
      };
    return {
      text: L(
        'Il tornitore: «Mi serve ghisa buona. Portami un termosifone»',
        'The turner: “I need good cast iron. Bring me a radiator”',
      ),
    };
  }

  /** un setup è fatto: cosa si legge */
  function message(m: Extract<ServerMessage, { t: 'heistSetup' }>, who: string) {
    sfx.markPurchase();
    if (m.what === 'pezzi')
      return L(
        `${who} ha dato il termosifone al tornitore: i silenziatori sono pronti un’altra notte.`,
        `${who} gave the radiator to the turner: the silencers will be ready another night.`,
      );
    if (tracking.what === m.what) tracking.what = null;
    const left = HEIST_NEEDS.filter((s) => !done(s) && s !== m.what).length;
    return (
      L(
        `SETUP FATTO: ${pick(SETUP_CARD[m.what].name)}. `,
        `SETUP DONE: ${pick(SETUP_CARD[m.what].name)}. `,
      ) +
      (left
        ? L(`Per il colpo ne mancano ${left}.`, `${left} to go before the heist.`)
        : L(
            'C’è tutto: di giorno, dalla lavagna del colpo, si parte.',
            'You have it all: by day, start from the heist board.',
          ))
    );
  }

  const held = () => [...rides].find(([, r]) => r === d.ridden())?.[0];
  let vanMark = new THREE.Vector3();
  let vanSeen = 0;
  /** il promemoria: cosa seguire adesso, col segnale di dove andare */
  function hint(now: number): HintView | null {
    const g = d.gang();
    if (!g.heist || rankOf(g) < BRIDGE_RANK || d.heist) return null;
    const card = (what: HeistSetup, text: string, mark?: Mark) => ({
      title: pick(SETUP_CARD[what].name),
      text,
      marks: mark ? [mark] : [],
    });
    const at = (x: number, z: number, up = 2): Mark => ({
      pos: new THREE.Vector3(x, d.heightAt(x, z) + up, z),
      cls: '',
    });
    // chi guida un mezzo rubato sa sempre dove portarlo
    for (const [id, r] of rides)
      if (r.mine)
        return card(
          id,
          L('Portalo davanti al garage e fermati', 'Drive it to the front of the garage and stop'),
          at(JOB_DROP.x, JOB_DROP.z),
        );
    const what = tracking.what;
    if (!what || done(what)) return null;
    if (what === 'recon')
      return card(
        what,
        d.isDay
          ? L(
              'Entrate nella banca di Navi e fotografate la lista',
              'Enter the Navi bank and photograph the list',
            )
          : L('Si fa di giorno', 'Do it by day'),
        d.isDay ? at(BANK.x, BANK.z + BANK.d / 2, 3) : undefined,
      );
    if (d.isDay) return card(what, L('Si fa di notte', 'Do it at night'));
    if (what === 'van') {
      const r = rides.get('van');
      if (!r)
        return card(
          what,
          vanTonight(d.seed)
            ? L('Il furgone è in giro', 'The van is around')
            : L(
                'Stanotte il furgone non gira: riprovate domani',
                'No van tonight: try again tomorrow',
              ),
        );
      // segnalato: ogni tanto, non in diretta
      if (now > vanSeen) {
        vanSeen = now + 6000;
        vanMark = r.position.clone().setY(r.position.y + 2.6);
      }
      return card(what, L('Fermatelo: ', 'Stop it: ') + pick(vanZone(vanMark.x, vanMark.z)), {
        pos: vanMark,
        cls: '',
      });
    }
    if (what === 'auto') {
      const r = rides.get('auto');
      const s = autoSpot(d.seed);
      return card(
        what,
        L('È ', 'It’s ') + pick(s.name),
        r ? at(r.position.x, r.position.z) : at(...s.at),
      );
    }
    if (what === 'trapano') return card(what, L('È ', 'It’s ') + pick(drill.name), at(...drill.at));
    if (what === 'sacchi')
      return card(what, L('Dietro la farmacia', 'Behind the pharmacy'), at(...BAGS_SPOT.at));
    const parts = g.heist.parts;
    return card(
      what,
      silencersReady(g.heist, g.nights)
        ? L(
            'Sono pronti: ritirateli dal tornitore, a Navi',
            'They’re ready: pick them up from the turner in Navi',
          )
        : parts !== undefined
          ? L(
              'Il tornitore ci lavora: pronti un’altra notte',
              'The turner is on it: ready another night',
            )
          : L(
              'Portate un termosifone al tornitore, a Navi',
              'Take a radiator to the turner in Navi',
            ),
      parts === undefined || silencersReady(g.heist, g.nights) ? at(...TURNER.pos, 2.2) : undefined,
    );
  }

  return {
    rides,
    tracking,
    turnerPoint: turner ? turnerPoint : null,
    turnerJob,
    theft,
    ridePrompt,
    snapshot,
    message,
    hint,
    /** per il traffico: cosa c'è in strada */
    get onRoad() {
      return [...rides.values()].map((r) => ({ pos: r.position, yaw: r.yaw, speed: r.speed }));
    },
    preStep(dt: number) {
      for (const r of rides.values()) r.preStep(dt);
    },
    update(dt: number) {
      for (const r of rides.values()) r.update();
      if (thrown) {
        thrown.rag.update(dt);
        thrown.t += dt;
        if (thrown.t > 45) {
          thrown.rag.dispose();
          thrown = null;
        }
      }
      // l'antifurto: il clacson a singhiozzo
      if (wail > 0) {
        wail -= dt;
        nextHonk -= dt;
        const r = rides.get('auto');
        if (r && nextHonk <= 0) {
          nextHonk = 0.75;
          sfx.honk([r.position.x, r.position.y + 0.8, r.position.z]);
        }
      }
    },
    dispose() {
      for (const r of rides.values()) r.dispose();
      rides.clear();
      thrown?.rag.dispose();
      turner?.removeFromParent();
    },
  };
}
export type Jobs = ReturnType<typeof createJobs>;
