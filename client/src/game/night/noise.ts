import * as THREE from 'three';
import {
  type NoiseCause,
  type Vec3,
  inBank,
  PLACES,
  inBase,
  placeAt,
  soleNoise,
} from '@game/shared';
import { sfx } from '../../audio/sfx';
import type { City } from '../../world/city/city';
import { FLOOR_H } from '../../world/context';
import { createNoiseCauses } from '../blame';
import { OTHER_FLOOR, STAIR_CREAK, VILLA_CELLAR_HEARING } from '../villas';
import { onWoodStairs } from '../../world/city/building';
import type { NightParts } from './parts';

/** Quanto rumore ho fatto nell'ultimo mezzo secondo, e di cosa è fatto (per dire di chi è la colpa: game/blame.ts). */
export class NoiseMeter {
  private amount = 0;
  private sendIn = 0.5;
  private readonly causes = createNoiseCauses();
  /** quello dell'ultimo mezzo secondo intero (per la barra a schermo) */
  loud = 0;

  readonly make = (amount: number, why: NoiseCause) => {
    this.amount += amount;
    this.causes.add(why, amount);
  };

  /** ogni mezzo secondo il conto, e si riparte da zero */
  take(dt: number) {
    this.sendIn -= dt;
    if (this.sendIn > 0) return null;
    this.sendIn = 0.5;
    const amount = this.amount;
    this.loud = amount;
    this.amount = 0;
    return { amount, why: this.causes.take() };
  }
}

/** al chiuso: nei palazzi, o nella banca sotto la mappa */
export function indoorsAt(city: City, f: THREE.Vector3) {
  if (f.y < -20) return inBank([f.x, f.y, f.z]);
  const place = placeAt(f.x, f.z);
  return (
    place === 'municipio' ||
    place === 'chiesa' ||
    place === 'torre' ||
    city.villas.some((v) => v.annex?.inside(f)) ||
    city.inBuilding(f.x, f.z)
  );
}

/** Il rumore che faccio camminando, e chi lo sente: i vicini, chi dorme, i bambini nelle culle. */
export function createHearing(n: NightParts, wakeStep: (feet: THREE.Vector3) => void) {
  const {
    d,
    st,
    net,
    city,
    camera,
    noise,
    makeNoise,
    feetPos,
    residents,
    villas,
    party,
    porters,
    gear,
    isDay,
    player,
    torchOn,
  } = n;
  let stairWalk = 0;
  let walked = 0;
  const lastFeet = new THREE.Vector3().copy(city.spawns[0]!);
  let torchGlare = new Map<string, number>();
  /** quanto mi trovo vicino a un appartamento: 1 stessa stanza, 0.5 di là da un muro, 0.25 sul pianerottolo */
  const hearing = (s: ReturnType<typeof residents.sleepers>[number], p: THREE.Vector3) => {
    // le villette: dalla cantina si sente poco, e il televisore acceso copre il rumore (game/villas.ts)
    const vil = villas.of(s.apt.id);
    if (vil?.inCellar(p)) return VILLA_CELLAR_HEARING;
    if (s.inside(p)) {
      const same = s.apt.roomAt(p.x, p.z, p.y) === s.apt.roomAt(s.head.x, s.head.z, s.head.y - 0.9);
      const level = s.apt.levels;
      const apart =
        level &&
        !level.onStairs(p) &&
        Math.abs(level.floorAt(p.x, p.z, p.y) - level.floorAt(s.head.x, s.head.z, s.head.y)) > 1;
      return (same ? 1 : apart ? OTHER_FLOOR : 0.5) * (vil ? villas.tvMask(vil, p) : 1);
    }
    const b = s.apt.bounds;
    // la scala col pozzo rimbomba: dalle scale ti sentono anche dal piano di sopra e da quello di sotto
    const echo = city.stairwells.some(
      (w) =>
        w.shaft &&
        Math.abs(p.x - w.x) < 1.4 &&
        p.z > w.z &&
        p.z < w.z + w.fz &&
        Math.abs(b.min.x - w.x) < 9,
    )
      ? FLOOR_H
      : 0;
    if (p.y < b.min.y - 0.5 - echo || p.y > b.max.y + echo) return 0;
    const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x);
    const dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z);
    return Math.hypot(dx, dz) < 3 ? 0.25 : 0;
  };

  return {
    /** la torcia puntata in faccia a chi dorme lo sveglia piano piano */
    glare(dt: number) {
      const look = camera.getWorldDirection(new THREE.Vector3());
      for (const s of residents.sleepers()) {
        if (s.up || !torchOn() || !s.inside(player.feet)) continue;
        const to = s.head.clone().sub(camera.position);
        const dist = to.length();
        if (dist < 6 && to.normalize().dot(look) > 0.93)
          torchGlare.set(s.key, (torchGlare.get(s.key) ?? 0) + dt * 1.5);
      }
    },
    /** un passo ogni tanto di strada percorsa, più secco al chiuso */
    steps() {
      const f = player.feet;
      walked += Math.hypot(f.x - lastFeet.x, f.z - lastFeet.z);
      lastFeet.copy(f);
      if (walked > (player.running ? 1.75 : 1.2)) {
        walked = 0;
        if (!player.riding && !player.crouching) {
          sfx.step(indoorsAt(city, f), undefined, player.running);
          if (player.running) wakeStep(f);
        }
      }
    },
    /** rumore dei passi: al chiuso si sente, correndo molto di più (le scarpe buone aiutano) */
    walk(dt: number) {
      const f = player.feet;
      if (player.moving) {
        // la lamiera delle navi rimbomba come il pavimento di una casa
        const ship = PLACES[placeAt(f.x, f.z) ?? 'mercato'].y !== undefined;
        const indoor = ship || city.inBuilding(f.x, f.z);
        const running = player.running;
        const shoes = soleNoise(gear.suole);
        const sneak = player.crouching ? 0.15 : 1;
        makeNoise(
          dt * shoes * sneak * (indoor ? (running ? 4.5 : 0.5) : running ? 0.4 : 0),
          'passi',
        );
        // la scala di legno delle villette e quella dei portuali scricchiolano, piano se si sale accucciati
        if (
          !isDay &&
          (city.villas.some((v) => v.onStairs(player.feet)) ||
            city.stairwells.some((w) => onWoodStairs(w, player.feet)))
        ) {
          makeNoise(
            dt * shoes * (player.crouching ? STAIR_CREAK.crouching : STAIR_CREAK.standing),
            'passi',
          );
          stairWalk += dt;
          if (stairWalk > (player.crouching ? 1.8 : 0.9)) {
            stairWalk = 0;
            sfx.creak(feetPos());
          }
        }
      }
    },
    /** ogni mezzo secondo: al server, e a chi è qui vicino */
    send(dt: number) {
      const heard = noise.take(dt);
      if (!heard) return;
      const { amount: loud, why } = heard;
      // alla festa la musica copre tutto, finché non scoppia la rissa; in casa, se il baccano è grosso, viene uno a vedere
      const masked = !isDay && !!party?.covers(player.feet);
      if (masked && party!.racket(player.feet, loud)) net.send({ t: 'partyCheck', at: feetPos() });
      if (loud > 0.05 && !isDay && !inBase(feetPos()) && !masked)
        net.send({ t: 'noise', pos: feetPos(), amount: loud, why });
      // chi fa il giro sulle navi del porto si ferma e guarda da questa parte (shared/src/harbour.ts)
      if (!isDay && !st.arrested) {
        const bi = porters?.hear(player.feet, loud) ?? null;
        if (bi !== null) net.send({ t: 'heard', bi });
      }
      // i bambini delle culle qui vicino: col troppo rumore piangono (lo dice al server chi fa rumore)
      if (!isDay && !st.arrested)
        d.cribs.hear(player.feet, loud, (key, pos) =>
          net.send({ t: 'cry', key, pos: pos.toArray() as Vec3 }),
        );
      // quanto di questo rumore (più la torcia in faccia) arriva a chi dorme qui vicino
      if (!isDay && !st.arrested)
        for (const s of residents.sleepers()) {
          const amount = loud * hearing(s, player.feet) + (torchGlare.get(s.key) ?? 0);
          if (amount > 0.02) net.send({ t: 'disturb', apt: s.key, amount });
        }
      torchGlare = new Map();
    },
  };
}
