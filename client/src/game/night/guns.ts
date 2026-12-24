import * as THREE from 'three';
import {
  L,
  WEAPONS,
  bodyKey,
  gearOf,
  gunLoud,
  gunPace,
  inBank,
  type NoiseCause,
  type PlayerState,
  type ShotHit,
  type Vec3,
  type Weapon,
} from '@game/shared';
import { sfx } from '../../audio/sfx';
import type { Player } from '../../characters/player';
import type { createRemotePlayers } from '../../characters/remotePlayers';
import type { createViewmodel } from '../../characters/viewmodel';
import { createGunFx } from '../../combat/gunfx';
import {
  CROUCHED,
  DOG_UP,
  STANDING,
  pickHits,
  placed,
  shotPush,
  type ShotTarget,
} from '../../combat/shooting';
import type { createBank } from '../../heist/bank';
import type { Aquariums } from '../../items/aquariums';
import type { createLift } from '../../items/lift';
import type { createTraps } from '../../items/traps';
import type { createMilitia } from '../../npc/militia';
import type { createOffice } from '../../npc/office';
import type { createResidents } from '../../npc/residents';
import { toast } from '../../ui/screens';
import type { NightDeps } from '../night';
import type { createParty } from '../party';
import type { createPorters } from '../porters';
import { SHOT_LINES } from './lines';

/** Le armi: munizioni, ricarica, chi si può prendere, lo sparo mio e quello degli altri. I colpi li conta anche il server. */
export function createGuns(n: {
  d: NightDeps;
  player: Player;
  view: ReturnType<typeof createViewmodel>;
  remotes: ReturnType<typeof createRemotePlayers>;
  militia: ReturnType<typeof createMilitia>;
  residents: ReturnType<typeof createResidents>;
  traps: ReturnType<typeof createTraps>;
  party: ReturnType<typeof createParty> | null;
  porters: ReturnType<typeof createPorters> | null;
  office: ReturnType<typeof createOffice>;
  aquariums: Aquariums;
  lift: ReturnType<typeof createLift>;
  heist: boolean;
  signal: AbortSignal;
  /** la banca nasce dopo le armi (le servono lampi e munizioni) */
  bank(): ReturnType<typeof createBank>;
  others(): PlayerState[];
  isHost(): boolean;
  makeNoise(amount: number, why: NoiseCause): void;
  fallMe(push: THREE.Vector3): void;
}) {
  const {
    d,
    player,
    view,
    remotes,
    militia,
    residents,
    traps,
    party,
    porters,
    office,
    aquariums,
    lift,
    heist,
    isHost,
    makeNoise,
    fallMe,
  } = n;
  const { net, city, camera, car } = d;
  const ammo: Record<Weapon, number> = {
    pistola: WEAPONS.pistola.ammo,
    fucile: WEAPONS.fucile.ammo,
    piombini: WEAPONS.piombini.ammo,
    pistola9: WEAPONS.pistola9.ammo,
    mitra9: WEAPONS.mitra9.ammo,
  };
  /** le 9mm del colpo: quanti colpi restano nel caricatore */
  const magazine = { pistola9: WEAPONS.pistola9.clip, mitra9: WEAPONS.mitra9.clip };
  const reload9 = () => {
    const w = view.weapon;
    if (w !== 'pistola9' && w !== 'mitra9') return;
    const left = Math.min(WEAPONS[w].clip, ammo[w]);
    if (magazine[w] >= left || performance.now() < readyAt) return;
    readyAt = performance.now() + WEAPONS[w].reload * 1000;
    magazine[w] = left;
    view.reload(WEAPONS[w].reload);
    sfx.reload();
  };
  /** il grilletto della mitraglietta tenuto giù */
  let trigger = false;
  addEventListener('mouseup', () => (trigger = false), { signal: n.signal });
  /** cartucce in canna alla doppietta, e quando l'arma è di nuovo pronta */
  let barrels = WEAPONS.fucile.clip;
  let readyAt = 0;
  /** la doppietta è aperta: readyAt è la fine della ricarica */
  let reloading = false;
  const gunDir = new THREE.Vector3();
  const gunfx = createGunFx(d.scene, d.phys);
  /** quando cadono i bossoli della doppietta che si apre */
  let shellsIn = 0;
  /** le casse di munizioni della banca */
  const refill = () => {
    const full = ammo.pistola9 >= WEAPONS.pistola9.ammo && ammo.mitra9 >= WEAPONS.mitra9.ammo;
    if (full) return toast(L('Hai già tutte le munizioni.', 'You’re already fully stocked.'));
    ammo.pistola9 = WEAPONS.pistola9.ammo;
    ammo.mitra9 = WEAPONS.mitra9.ammo;
    sfx.reload();
    toast(L('Munizioni piene.', 'Ammo refilled.'));
  };
  const ammoText = (w: Weapon) =>
    w === 'fucile'
      ? L(
          `${barrels} in canna, ${ammo.fucile - barrels} in tasca`,
          `${barrels} loaded, ${ammo.fucile - barrels} in your pocket`,
        )
      : w === 'piombini'
        ? L(`${ammo.piombini} piombini`, `${ammo.piombini} BBs`)
        : L(`${ammo[w]} colpi`, `${ammo[w]} rounds`);
  /** tutti quelli che potrei prendere: agenti, abitanti, cani, passanti, compagni */
  const shotTargets = (bb = false): ShotTarget[] => [
    ...militia.shotTargets(),
    ...residents.shotTargets().map((r) => ({
      hit: { who: 'resident' as const, apt: r.apt },
      parts: r.parts,
      slack: residents.rag(r.apt) ? 0.25 : undefined,
    })),
    ...traps.dogsUp().map((g) => ({
      hit: { who: 'dog' as const, apt: g.apt },
      parts: placed(DOG_UP, g.pos, g.yaw),
    })),
    ...traps
      .dogsDown()
      .filter((g) => !net.world.bodies[bodyKey('cane', g.apt)]?.dead)
      .map((g) => ({
        hit: { who: 'dog' as const, apt: g.apt },
        parts: g.rag.capsules(),
        slack: 0.25,
      })),
    ...d.street.targets((key) => !!net.world.bodies[key]?.dead),
    ...(party?.targets((key) => !!net.world.bodies[key]?.dead) ?? []),
    ...(porters?.targets((key) => !!net.world.bodies[key]?.dead) ?? []),
    ...office.targets(),
    ...n.bank().targets(),
    ...d.cribs.targets(bb),
    ...n
      .others()
      .filter(
        (p) =>
          p.id !== net.selfId &&
          !p.arrested &&
          !p.down &&
          !p.hidden &&
          p.pos[1] > -50 &&
          car.seatOf(p.id) < 0,
      )
      .map((p) => ({
        hit: { who: 'player' as const, id: p.id },
        parts: placed(p.crouch ? CROUCHED : STANDING, new THREE.Vector3(...p.pos), p.yaw),
      })),
  ];
  /** chi è morto ha già la sua pozza */
  const pools = new Set<string>();
  const bleedOut = (key: string, pos?: Vec3, quick = false) => {
    if (!pos || pools.has(key)) return;
    pools.add(key);
    gunfx.pool(new THREE.Vector3(...pos), quick);
  };
  /** ho ancora colpi silenziati, e serve ancora stare zitti */
  const silent = () => !!n.bank().me?.quiet && !n.bank().state?.loud;
  function fire() {
    const w = view.weapon;
    const now = performance.now();
    if (!w || now < readyAt) return;
    if (ammo[w] <= 0) {
      sfx.dry();
      toast(
        w === 'fucile'
          ? L('Cartucce finite.', 'Out of shells.')
          : w === 'piombini'
            ? L('Piombini finiti.', 'Out of BBs.')
            : L('Caricatore vuoto.', 'Magazine empty.'),
      );
      return;
    }
    if (w === 'pistola9' || w === 'mitra9') {
      // caricatore vuoto: si cambia da solo
      if (magazine[w] <= 0) return reload9();
      magazine[w]--;
    }
    ammo[w]--;
    reloading = false;
    // col grilletto limato di Prigozhin, metà tempo fra un colpo e l'altro e per ricaricare (Phil, 16 dicembre)
    const pace = gunPace(gearOf(net.lobby.gang, net.selfId));
    readyAt = now + (w === 'fucile' ? 350 : w === 'mitra9' ? 85 : 220) * pace;
    if (w === 'fucile' && --barrels <= 0) {
      // due canne, poi si apre la bascula e si ricarica
      barrels = Math.min(WEAPONS.fucile.clip, ammo.fucile);
      if (barrels) {
        readyAt = now + WEAPONS.fucile.reload * 1000 * pace;
        reloading = true;
        sfx.reload();
        view.reload(WEAPONS.fucile.reload * pace);
        shellsIn = 0.22;
      }
    }
    const from = camera.getWorldPosition(new THREE.Vector3());
    camera.getWorldDirection(gunDir);
    const dist = d.phys.ray(from, gunDir, WEAPONS[w].range, player.collider);
    const to = from.clone().addScaledVector(gunDir, dist);
    const shotgun = w === 'fucile';
    view.recoil();
    const bb = w === 'piombini';
    const smg = w === 'mitra9';
    player.recoil(
      shotgun ? 0.19 : bb ? 0.02 : smg ? 0.022 : 0.065,
      shotgun ? 0.05 : bb ? 0.004 : smg ? 0.006 : 0.014,
    );
    const hits = pickHits(w, from, to, shotTargets(bb), (a, b, margin) =>
      d.phys.blocked(a, b, margin, player.collider),
    );
    net.send({
      t: 'shot',
      weapon: w,
      from: from.toArray() as Vec3,
      to: to.toArray() as Vec3,
      hits,
      // a piombini: chi mi vede sparare capisce che è finta
      saw: bb ? residents.witnesses(player.feet, player.crouching) : undefined,
      // il silenziatore resta avvitato finché non vi scoprono
      quiet: heist && w === 'pistola9' && silent() ? true : undefined,
    });
    n.bank().struck(from, to);
  }
  /** lampo e botto per tutti; chi è preso vola (stessa spinta su ogni schermo), gli agenti li stende il capo */
  function onShot(
    weapon: Weapon,
    from: THREE.Vector3,
    to: THREE.Vector3,
    hits: ShotHit[],
    by: string,
    quiet = false,
  ) {
    const mine = by === net.selfId;
    const at = mine ? undefined : (from.toArray() as Vec3);
    const shotgun = weapon === 'fucile';
    const indoor = city.inBuilding(from.x, from.z) || inBank([from.x, from.y, from.z]);
    const bb = weapon === 'piombini';
    if (quiet) sfx.silenced(at);
    else if (bb) sfx.bb(at);
    else if (shotgun) sfx.shotgun(at, indoor);
    else sfx.gunshot(at, indoor);
    if (mine) {
      // i piombini: il 30% di prima (Davide, 16 dicembre)
      makeNoise(
        (shotgun ? 45 : bb ? 1.2 : 30) * gunLoud(gearOf(net.lobby.gang, net.selfId)),
        'sparo',
      );
      // il colpo è passato per un acquario: lo dice al server chi ha sparato
      const tank = aquariums.struck(from, to);
      if (tank) net.send({ t: 'tank', apt: tank });
    }
    const near = from.distanceTo(camera.position);
    if (mine) d.glitch(shotgun ? 0.9 : bb || quiet || weapon === 'mitra9' ? 0.08 : 0.4);
    else if (!bb && near < (shotgun ? 15 : 6)) {
      d.glitch(shotgun ? 0.4 : 0.2);
      player.recoil(0, (shotgun ? 0.03 : 0.012) * (1 - near / 16));
    }
    const muzzle = () => (mine ? view.muzzle() : remotes.muzzle(by));
    gunfx.shot(
      weapon,
      from,
      to,
      muzzle,
      mine ? view.window() : muzzle(),
      mine ? player.collider : undefined,
      quiet,
    );
    const push = (p: THREE.Vector3) => shotPush(weapon, from, to, p);
    // il sangue esce dove il colpo è entrato: va guardato prima che il colpo li faccia volare
    const dir = to.clone().sub(from).normalize();
    const all = shotTargets(bb);
    for (const h of hits) {
      const same = JSON.stringify(h);
      const body = all
        .find((x) => JSON.stringify(x.hit) === same)
        ?.parts.reduce((a, b) => (b.r > a.r ? b : a));
      const mid = body
        ? body.a.clone().lerp(body.b, 0.5)
        : h.who === 'player' && h.id === net.selfId
          ? player.feet.clone().setY(player.feet.y + 1)
          : null;
      if (bb) {
        // a piombini: i cani vanno giù e restano giù; le persone urlano e basta; i bambini tornano a dormire
        if (h.who === 'dog' || h.who === 'stray') {
          if (mid) gunfx.blood(mid, dir, 0.5);
          lift.shot(
            h.who === 'dog' ? bodyKey('cane', h.apt) : bodyKey('randagio', (h as { i: number }).i),
            push,
            mine,
          );
        } else if (h.who === 'lyingKid')
          // il bambino va giù e si riaddormenta: niente sangue (il pianto lo ferma il server, con cry)
          lift.shot(h.key, push, mine);
        else if (h.who === 'player' && h.id === net.selfId)
          toast(L('Ahia! Un piombino nel sedere.', 'Ouch! A BB in the backside.'));
        else if (mid && h.who !== 'kid') sfx.scream(mid.toArray() as Vec3);
        continue;
      }
      // i bambini spariscono e basta: niente sangue (regola di Phil)
      if (mid && h.who !== 'kid' && h.who !== 'lyingKid') {
        const at = from.clone().addScaledVector(dir, mid.clone().sub(from).dot(dir));
        gunfx.blood(mid.add(at.sub(mid).clampLength(0, 0.3)), dir, shotgun ? 1.5 : 1);
      }
      if (h.who === 'player') {
        if (h.id !== net.selfId) continue;
        toast(L('Ti hanno impallinato. Fuoco amico.', 'You got peppered. Friendly fire.'));
        fallMe(push(player.feet));
      } else if (h.who === 'cop') {
        if (isHost()) militia.shoot(h.id, weapon, push);
      } else if (h.who === 'kid') {
        // i bambini non si fanno male: spariscono nel fumo rosso
        d.street.vanishKid(h.i);
      } else if (h.who === 'lyingKid') {
        // anche quelli a terra: lo fa il messaggio body del server (gone), uguale per chi arriva dopo
      } else if (h.who === 'banca') {
        // va a terra quando lo dice il server: qui si tiene da parte la spinta
        n.bank().push(h, push, mine);
      } else if (h.who === 'office') {
        office.drop(h.k, push);
      } else {
        const key =
          h.who === 'resident'
            ? bodyKey('casa', h.apt)
            : h.who === 'dog'
              ? bodyKey('cane', h.apt)
              : h.who === 'guest'
                ? bodyKey('invitato', h.i)
                : h.who === 'porter'
                  ? bodyKey('portinaia', h.bi)
                  : bodyKey(h.who === 'walker' ? 'passante' : 'randagio', (h as { i: number }).i);
        lift.shot(key, push, mine);
      }
    }
    // alla festa uno sparo vicino (vero, non a piombini) fa scoppiare la rissa: lo dice chi ha sparato
    if (mine && party && !bb && !net.world.partyCaos && party.near(from))
      net.send({ t: 'partyCaos', at: from.toArray() as Vec3 });
    if (mine && hits.length && bb) {
      const dog = hits.some((h) => h.who === 'dog' || h.who === 'stray');
      const person = hits.some((h) =>
        ['resident', 'walker', 'cop', 'guest', 'porter', 'office'].includes(h.who),
      );
      if (hits.some((h) => h.who === 'lyingKid'))
        toast(
          L(
            'Ninna nanna: il bambino è tornato a dormire.',
            'Lullaby: the baby’s gone back to sleep.',
          ),
        );
      else if (dog)
        toast(
          L(
            'Un piombino in testa: il cane non si rialza.',
            'A BB to the head: the dog stays down.',
          ),
        );
      else if (person)
        toast(
          L('Urla come un matto, ma non si è fatto niente.', 'Screams like mad, but no harm done.'),
        );
    } else if (mine && hits.length && !heist)
      toast(SHOT_LINES[hits.length > 1 ? 'tanti' : hits[0]!.who]);
  }
  function updateShots(dt: number) {
    gunfx.update(dt);
    if (shellsIn > 0 && (shellsIn -= dt) <= 0) {
      const at = view.window();
      if (at) gunfx.shells(at, gunDir);
    }
  }
  return {
    gunfx,
    fire,
    onShot,
    bleedOut,
    silent,
    refill,
    targets: shotTargets,
    text: ammoText,
    reload: reload9,
    update: updateShots,
    /** il grilletto della mitraglietta: tenuto giù, spara da sola */
    get trigger() {
      return trigger;
    },
    set trigger(on: boolean) {
      trigger = on;
    },
    /** secondi che mancano alla fine della ricarica della doppietta (0: è pronta) */
    get reloadLeft() {
      return reloading ? Math.max(0, readyAt - performance.now()) / 1000 : 0;
    },
    /** colpi in canna (o nel caricatore), e quanti ne restano in tasca */
    loaded: (w: Weapon) =>
      w === 'fucile' ? barrels : w === 'pistola9' || w === 'mitra9' ? magazine[w] : ammo[w],
    spare: (w: Weapon) =>
      w === 'fucile'
        ? ammo.fucile - barrels
        : w === 'pistola9' || w === 'mitra9'
          ? ammo[w] - magazine[w]
          : 0,
  };
}
