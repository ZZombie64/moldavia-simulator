import * as THREE from 'three';
import {
  L,
  WEAPONS,
  bodyKey,
  bodyOfHit,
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
import { groundKind } from '../../world/city/ground';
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
import { fromPad } from '../../base/gamepad';
import { toast } from '../../ui/screens';
import { settings } from '../../base/settings';
import type { NightDeps } from '../night';
import type { createParty } from '../party';
import type { createPorters } from '../porters';
import { SHOT_LINES } from './lines';
import { RELOAD9, type Nine } from '../../characters/reload9';

/** quanto ci vuole a tirare fuori le armi del colpo (ms) */
const DRAW_MS = 320;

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
  /** pannelli, macchina, a terra, mani occupate: niente mira */
  busy(): boolean;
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
    const now = performance.now();
    if (magazine[w] >= left || changing || now < readyAt) return;
    // l'Armato è il più svelto; con un colpo ancora in canna non serve tirare il carrello
    const empty = magazine[w] <= 0;
    const secs =
      WEAPONS[w].reload * (empty ? 1 : 0.8) * (n.bank().me?.role === 'armato' ? 0.75 : 1);
    readyAt = now + secs * 1000;
    changing = { w, from: now, ms: secs * 1000, step: 0, empty };
    queued = false;
    view.reload(secs, empty);
  };
  /** il cambio del caricatore: conta quando il pieno è entrato; se si mette via l'arma a metà, va rifatto */
  let changing: { w: Nine; from: number; ms: number; step: number; empty: boolean } | null = null;
  const change = (now: number) => {
    if (!changing) return;
    const p = (now - changing.from) / changing.ms;
    const { w, empty } = changing;
    const at = RELOAD9[w];
    if (changing.step === 0 && p > at.free) {
      changing.step = 1;
      sfx.mag(false);
    }
    if (changing.step === 1 && p > at.out) {
      changing.step = 2;
      // quello vecchio cade per terra e ci resta; quello della mitraglietta lo butta via la mano
      const old = view.dropClip();
      const away = new THREE.Vector3(w === 'mitra9' ? -1.6 : 0, w === 'mitra9' ? -0.8 : -1.8, 0);
      if (old)
        gunfx.toss(old, away.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw), (p) =>
          sfx.casing(p, false),
        );
    }
    if (changing.step === 2 && p > at.in) {
      changing.step = 3;
      sfx.mag(true);
      magazine[w] = Math.min(WEAPONS[w].clip, ammo[w]);
    }
    if (changing.step === 3 && p > at.grab) {
      changing.step = 4;
      if (empty) sfx.cock(false);
    }
    if (p >= 1) changing = null;
  };
  /** il grilletto della mitraglietta tenuto giù; il clic destro tenuto */
  let trigger = false;
  let aimHeld = false;
  /** un clic arrivato appena prima che l'arma sia pronta: parte da solo */
  let queued = false;
  /** 0–1: quanto si è già in mira; e quanto la raffica ha aperto i colpi (rad) */
  let aimK = 0;
  let heat = 0;
  let held: Weapon | null = null;
  addEventListener(
    'mousedown',
    (e) => {
      if (heist && e.button === 2 && (document.pointerLockElement === d.canvas || fromPad(e)))
        aimHeld = true;
    },
    { signal: n.signal },
  );
  addEventListener(
    'mouseup',
    (e) => {
      if (e.button === 0) trigger = false;
      if (e.button === 2) aimHeld = false;
    },
    { signal: n.signal },
  );
  addEventListener('blur', () => (trigger = aimHeld = false), { signal: n.signal });
  addEventListener('contextmenu', (e) => heist && e.preventDefault(), { signal: n.signal });
  const nine = (w = view.weapon): w is Nine => heist && (w === 'pistola9' || w === 'mitra9');
  const aiming = () => aimHeld && nine() && !changing && !n.busy();
  /** di quanto si aprono i colpi adesso (rad): lo stesso numero apre le tacche del mirino */
  const spread = () => {
    const smg = view.weapon === 'mitra9';
    const pace = player.running ? 0.045 : player.moving ? 0.014 : 0;
    const hip = (smg ? 0.024 : 0.015) + pace + heat;
    const sight = (smg ? 0.004 : 0.0015) + pace * 0.3 + heat * 0.45;
    return THREE.MathUtils.lerp(hip, sight, aimK) * (player.crouching ? 0.7 : 1);
  };
  const cross = document.getElementById('crosshair')!;
  /** mira, rinculo che si calma, cambio d'arma: ogni fotogramma, in tutti gli stati */
  const steady = (dt: number) => {
    if (!heist) return;
    const now = performance.now();
    if (view.weapon !== held) {
      held = view.weapon;
      changing = null;
      queued = false;
      heat = 0;
      readyAt = held ? now + DRAW_MS : 0;
      view.empty = nine(held) && magazine[held] <= 0;
    }
    change(now);
    if (queued && now >= readyAt) {
      queued = false;
      if (!n.busy()) fire();
    }
    heat *= Math.exp(-(now - firedAt > 160 ? 7 : 1.5) * dt);
    const on = aiming();
    aimK += ((on ? 1 : 0) - aimK) * (1 - Math.exp(-(on ? 14 : 18) * dt));
    if (aimK < 0.002) aimK = 0;
    else if (aimK > 0.998) aimK = 1;
    player.mods.look = 1 + (0.6 * settings.aimSensitivity - 1) * aimK;
    const fov = settings.fov * (1 - (optics() ? 0.32 : 0.24) * aimK);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const show = nine() && !n.busy();
    cross.classList.toggle('gun', show);
    cross.classList.toggle('lens', show && optics() && aimK > 0.7);
    if (!show) return;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const gap = (Math.tan(spread()) / half) * (innerHeight / 2);
    cross.style.setProperty('--gap', `${(4 + gap).toFixed(1)}px`);
    cross.style.setProperty(
      '--see',
      changing ? '0.25' : (1 - aimK * (optics() ? 1 : 0.85)).toFixed(2),
    );
  };
  /** cartucce in canna alla doppietta, e quando l'arma è di nuovo pronta */
  let barrels = WEAPONS.fucile.clip;
  let readyAt = 0;
  let firedAt = 0;
  /** la doppietta è aperta: readyAt è la fine della ricarica */
  let reloading = false;
  const gunDir = new THREE.Vector3();
  const side = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const gunfx = createGunFx(
    d.scene,
    d.phys,
    d.smoke,
    (at) =>
      at.y < d.city.heightAt(at.x, at.z) + 0.3 &&
      groundKind(at.x, at.z, d.city.inBuilding) === 'terra',
  );
  /** quando cadono i bossoli della doppietta che si apre */
  let shellsIn = 0;
  /** le casse di munizioni della banca */
  const refill = () => {
    const full = ammo.pistola9 >= WEAPONS.pistola9.ammo && ammo.mitra9 >= WEAPONS.mitra9.ammo;
    if (full)
      return toast(
        L(
          'Hai già tutte le munizioni.',
          'You’re already fully stocked.',
          'Ya tienes toda la munición.',
        ),
      );
    ammo.pistola9 = WEAPONS.pistola9.ammo;
    ammo.mitra9 = WEAPONS.mitra9.ammo;
    sfx.reload();
    toast(L('Munizioni piene.', 'Ammo refilled.', 'Munición a tope.'));
  };
  const ammoText = (w: Weapon) =>
    w === 'fucile'
      ? L(
          `${barrels} in canna, ${ammo.fucile - barrels} in tasca`,
          `${barrels} loaded, ${ammo.fucile - barrels} in your pocket`,
          `${barrels} en el cañón, ${ammo.fucile - barrels} en el bolsillo`,
        )
      : w === 'piombini'
        ? L(`${ammo.piombini} piombini`, `${ammo.piombini} BBs`, `${ammo.piombini} perdigones`)
        : L(`${ammo[w]} colpi`, `${ammo[w]} rounds`, `${ammo[w]} balas`);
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
  /** la banda ha montato i mirini */
  const optics = () => heist && !!n.bank().state?.optics;
  function fire() {
    const w = view.weapon;
    const now = performance.now();
    if (!w) return;
    if (now < readyAt) {
      if (w === 'pistola9' && !changing && readyAt - now < 140) queued = true;
      return;
    }
    if (ammo[w] <= 0) {
      if (nine(w)) {
        readyAt = now + 400;
        view.click();
      }
      sfx.dry();
      toast(
        w === 'fucile'
          ? L('Cartucce finite.', 'Out of shells.', 'Sin cartuchos.')
          : w === 'piombini'
            ? L('Piombini finiti.', 'Out of BBs.', 'Sin perdigones.')
            : L('Caricatore vuoto.', 'Magazine empty.', 'Cargador vacío.'),
      );
      return;
    }
    if (w === 'pistola9' || w === 'mitra9') {
      // caricatore vuoto: si cambia da solo
      if (magazine[w] <= 0) {
        sfx.dry();
        view.click();
        return reload9();
      }
      magazine[w]--;
      // gli ultimi colpi si sentono: lo scatto suona sempre più vuoto
      const last = Math.ceil(WEAPONS[w].clip * 0.25);
      if (magazine[w] < last) sfx.hollow(1 - magazine[w] / last);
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
    if (nine(w)) {
      // un punto a caso nel cerchio del mirino
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * Math.tan(spread());
      gunDir
        .add(
          side
            .set(Math.cos(a) * r, Math.sin(a) * r, 0)
            .applyQuaternion(camera.getWorldQuaternion(turn)),
        )
        .normalize();
      heat = Math.min(0.05, heat + (w === 'mitra9' ? 0.0065 : 0.013));
      firedAt = now;
      view.empty = magazine[w] <= 0;
    }
    const dist = d.phys.ray(from, gunDir, WEAPONS[w].range, player.collider);
    const to = from.clone().addScaledVector(gunDir, dist);
    const shotgun = w === 'fucile';
    view.recoil();
    const bb = w === 'piombini';
    const smg = w === 'mitra9';
    // la raffica spinge sempre più in su; mirando, accovacciati, si tiene meglio
    const hold = nine(w) ? (1 - 0.4 * aimK) * (player.crouching ? 0.8 : 1) * (0.8 + heat * 10) : 1;
    player.recoil(
      (shotgun ? 0.19 : bb ? 0.02 : smg ? 0.022 : 0.065) * hold,
      (shotgun ? 0.05 : bb ? 0.004 : smg ? 0.006 : 0.014) * hold,
      nine(w),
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
    else if (weapon === 'pistola9' || weapon === 'mitra9')
      sfx.nine(weapon === 'mitra9' ? 'mitra' : 'pistola', at, indoor);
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
    if (!mine) remotes.shot(by);
    if (mine) d.glitch(shotgun ? 0.9 : bb || quiet || heist ? 0.08 : 0.4);
    else if (!bb && near < (shotgun ? 15 : 6)) {
      d.glitch(shotgun ? 0.4 : 0.2);
      player.recoil(0, (shotgun ? 0.03 : 0.012) * (1 - near / 16));
    }
    const muzzle = () => (mine ? view.muzzle() : (remotes.muzzle(by) ?? d.car.muzzle(by)));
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
      const head = h.who === 'banca' && h.head;
      const same = JSON.stringify(head ? { ...h, head: undefined } : h);
      const parts = all.find((x) => JSON.stringify(x.hit) === same)?.parts;
      const body = head ? parts?.[0] : parts?.reduce((a, b) => (b.r > a.r ? b : a));
      const mid = body
        ? body.a.clone().lerp(body.b, 0.5)
        : h.who === 'player' && h.id === net.selfId
          ? player.feet.clone().setY(player.feet.y + 1)
          : null;
      if (bb) {
        // a piombini: i cani vanno giù e restano giù; le persone urlano e basta; i bambini tornano a dormire
        if (h.who === 'dog' || h.who === 'stray') {
          if (mid) gunfx.blood(mid, dir, 0.5);
          lift.shot(bodyOfHit(h)!, push, mine);
        } else if (h.who === 'lyingKid')
          // il bambino va giù e si riaddormenta: niente sangue (il pianto lo ferma il server, con cry)
          lift.shot(h.key, push, mine);
        else if (h.who === 'player' && h.id === net.selfId)
          toast(
            L(
              'Ahia! Un piombino nel sedere.',
              'Ouch! A BB in the backside.',
              '¡Ay! Un perdigón en el culo.',
            ),
          );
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
        toast(
          L(
            'Ti hanno impallinato. Fuoco amico.',
            'You got peppered. Friendly fire.',
            'Te han acribillado. Fuego amigo.',
          ),
        );
        fallMe(push(player.feet));
      } else if (h.who === 'cop') {
        militia.flinch(h.id, dir);
        if (isHost()) militia.shoot(h.id, weapon, push);
      } else if (h.who === 'kid') {
        // i bambini non si fanno male: spariscono nel fumo rosso
        d.street.vanishKid(h.i);
      } else if (h.who === 'lyingKid') {
        // anche quelli a terra: lo fa il messaggio body del server (gone), uguale per chi arriva dopo
      } else if (h.who === 'banca') {
        // va a terra quando lo dice il server: qui si tiene da parte la spinta
        n.bank().push(h, push, mine, { dir, at: mid });
      } else if (h.who === 'office') {
        office.drop(h.k, push);
      } else {
        const key = bodyOfHit(h);
        if (key) lift.shot(key, push, mine);
      }
    }
    // alla festa uno sparo vicino (vero, non a piombini né col silenziatore) fa scappare tutti: lo dice chi ha sparato
    if (mine && party && !bb && !quiet && !net.world.partyPanic && party.near(from))
      net.send({ t: 'partyCaos', at: from.toArray() as Vec3, panic: true });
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
            'Nana, nanita: el bebé ha vuelto a dormirse.',
          ),
        );
      else if (dog)
        toast(
          L(
            'Un piombino in testa: il cane non si rialza.',
            'A BB to the head: the dog stays down.',
            'Un perdigón en la cabeza: el perro no se levanta.',
          ),
        );
      else if (person)
        toast(
          L(
            'Urla come un matto, ma non si è fatto niente.',
            'Screams like mad, but no harm done.',
            'Grita como loco, pero no se ha hecho nada.',
          ),
        );
    } else if (mine && hits.length && !heist)
      toast(SHOT_LINES[hits.length > 1 ? 'tanti' : hits[0]!.who]);
  }
  function updateShots(dt: number) {
    gunfx.update(dt);
    steady(dt);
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
    /** 0–1: quanto si sta mirando (rallenta il passo) */
    get aim() {
      return aimK;
    },
    optics,
    get aiming() {
      return aiming();
    },
    get changing() {
      return !!changing;
    },
    /** la notte finisce: la visuale torna com'era */
    dispose() {
      cross.classList.remove('gun', 'lens');
      camera.fov = settings.fov;
      camera.updateProjectionMatrix();
    },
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
