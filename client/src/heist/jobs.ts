import * as THREE from 'three';
import {
  AUTO_TIME,
  SAMOVAR_ITEM,
  bankPlan,
  bankWorld,
  BRIDGE_RANK,
  heistNeeds,
  MOTO_TIME,
  JOB_APT,
  JOB_DROP,
  JOB_ITEMS,
  PLACES,
  BANK,
  HEIST_PHOTOS,
  PHOTO_NAME,
  PHOTO_TIP,
  PLANS_ITEM,
  TURNER_PRICE,
  jobItemsTonight,
  setupRumor,
  L,
  SETUP_CARD,
  TURNER,
  pick,
  rankOf,
  gunWork,
  turnerBusy,
  workReady,
  vanZone,
  type ClientMessage,
  type GangState,
  type HeistSetup,
  type JobRide,
  type PlayerState,
  type Role,
  type ServerMessage,
  type SidecarState,
  type Vec3,
} from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { makePuppetRig, puppetLook } from '../characters/puppet';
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
/** da quanto vicino una cosa si riconosce (m) */
const SEEN = 20;
/** quello che si è già visto: «seme della notte:cosa»; il tornitore sta sempre lì */
const found = new Set<string>();

export interface JobsDeps {
  scene: THREE.Scene;
  phys: Physics;
  loot: Loot;
  isDay: boolean;
  heist: boolean;
  seed: number;
  gang(): GangState;
  /** quanti siete */
  crew(): number;
  selfId: string;
  role: Role | null;
  heightAt(x: number, z: number): number;
  send(m: ClientMessage): void;
  toast(text: string): void;
  feet(): THREE.Vector3;
  /** dov'è finito un oggetto: niente se nessuno l'ha toccato stanotte */
  item(id: string): { at: string; pos?: Vec3 } | undefined;
  /** ho addosso le pinze */
  pliers(): boolean;
  /** il mezzo su cui sto ancora seduto: non si toglie da sotto */
  ridden(): Sidecar | null;
}

/** quanto dura l'antifurto (s) */
const WAIL = 22;

export function createJobs(d: JobsDeps) {
  const night = !d.isDay && !d.heist;
  const open = () => night && rankOf(d.gang()) >= BRIDGE_RANK;
  const done = (s: HeistSetup) => !!d.gang().heist?.done.includes(s);

  // ---- la roba da portare alla base: i trapani, la cassa di pistole, i sacchi, le piante del municipio
  const tonight = open()
    ? jobItemsTonight(d.seed)
        .filter((x) => !done(JOB_ITEMS[x.id]!.what))
        .map((x) => ({
          ...x,
          ...JOB_ITEMS[x.id]!,
          pos: new THREE.Vector3(
            x.at[0],
            // le piante stanno su un tavolo: conta il pavimento del municipio, non il terreno lì sotto
            (x.id === PLANS_ITEM
              ? d.heightAt(PLACES.municipio.x, PLACES.municipio.z)
              : d.heightAt(...x.at)) + x.y,
            x.at[1],
          ),
        }))
    : [];
  const teca = bankPlan(d.gang().heist?.seed ?? 1).teca;
  d.loot.setExtra(JOB_APT, () => [
    ...tonight.map((x) => ({ id: x.id, kind: x.kind, pos: x.pos, yaw: x.yaw, yard: true })),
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
      id === 'moto' ? 'sidecar' : id,
    );
    r.attach(d.selfId, (m) => d.send(m));
    rides.set(id, r);
    if (id === 'van' && !s.rider && !taken.has('van')) {
      const rig = makePuppetRig(null);
      driver = rig.group;
      r.board(rig);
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
        else if (id === 'auto' && !s.hush) wail = WAIL;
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
  /** cosa gli si è chiesto sulla lavagna: silenziatori o mirini */
  const work = () => gunWork(d.gang().heist!);
  const workName = () => pick(SETUP_CARD[work()].name).toLowerCase();
  const turner = open() && !done(work()) ? assetMesh('tornitore').group : null;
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
          : id === 'moto'
            ? MOTO_TIME[d.role === 'scassinatore' ? 'scassinatore' : 'chiunque']
            : (d.role === 'scassinatore' ? AUTO_TIME.scassinatore : AUTO_TIME.chiunque) +
              (d.pliers() ? AUTO_TIME.fili : 0),
      noise: id !== 'auto' || d.pliers() ? 1 : 2.5,
      done: () => d.send({ t: 'sidecarRide', on: true, which: id }),
    };
  }
  function ridePrompt(id: JobRide, r: Sidecar) {
    if (r.rider) return '';
    if (id === 'van' && Math.abs(r.speed) > 1.2 && !taken.has('van'))
      return L(
        'Mettiti davanti: si deve fermare',
        'Stand in front of it: it has to stop',
        'Ponte delante: tiene que parar',
      );
    if (!taken.has(id))
      return id === 'van'
        ? L(
            'TIENI E · tira giù l’autista',
            'HOLD E · pull the driver out',
            'MANTÉN E · saca al conductor',
          )
        : id === 'moto'
          ? L(
              'TIENI E · collega i fili della moto',
              'HOLD E · hot-wire the bike',
              'MANTÉN E · haz el puente a la moto',
            )
          : d.pliers()
            ? L(
                'TIENI E · taglia i fili dell’antifurto e forzala',
                'HOLD E · cut the alarm wires and break in',
                'MANTÉN E · corta los cables de la alarma y fuérzalo',
              )
            : L(
                'TIENI E · forzala (ha l’antifurto)',
                'HOLD E · break in (it has an alarm)',
                'MANTÉN E · fuérzalo (tiene alarma)',
              );
    return L('E · guida', 'E · drive', 'E · conduce');
  }

  /** cosa si può fare col tornitore, con quello che si ha in mano */
  function turnerJob(held: { id: string; kind: string } | null) {
    const p = d.gang().heist;
    if (!turner || !p) return null;
    if (workReady(p, d.gang().nights))
      return {
        text: L(
          `E · ritira ${workName()}`,
          `E · pick up ${workName()}`,
          `E · recoge ${workName()}`,
        ),
        act: () => d.send({ t: 'heist', act: { a: 'pickup' } }),
      };
    if (done(work()) || turnerBusy(p))
      return {
        text: L(
          'Il tornitore: «Torna un’altra notte»',
          'The turner: “Come back another night”',
          'El tornero: «Vuelve otra noche»',
        ),
      };
    if (held?.kind === 'termosifone')
      return {
        text: L('E · dagli il termosifone', 'E · give him the radiator', 'E · dale el radiador'),
        act: () => d.send({ t: 'heist', act: { a: 'parts', item: held.id } }),
      };
    return {
      text: L(
        `Il tornitore: «Per ${workName()} un termosifone di ghisa, e torni un’altra notte. O ${TURNER_PRICE} lei, adesso» · TIENI E, paga`,
        `The turner: “For ${workName()}, a cast-iron radiator, and come back another night. Or ${TURNER_PRICE} lei, right now” · HOLD E, pay`,
        `El tornero: «Para ${workName()}, un radiador de hierro fundido y vuelve otra noche. O ${TURNER_PRICE} lei, ahora mismo» · MANTÉN E, paga`,
      ),
    };
  }
  /** tenendo premuto E dal tornitore, a mani vuote: si paga e si hanno subito */
  function turnerPay() {
    const g = d.gang();
    const p = g.heist;
    if (!turner || !p || turnerBusy(p) || done(work())) return null;
    if (g.money < TURNER_PRICE) return null;
    return {
      time: () => 1.5,
      noise: 0,
      done: () => d.send({ t: 'heist', act: { a: 'pay' } }),
    };
  }

  /** un setup è fatto: cosa si legge */
  function message(m: Extract<ServerMessage, { t: 'heistSetup' }>, who: string) {
    sfx.markPurchase();
    if (m.what === 'pezzi')
      return L(
        `${who} ha dato il termosifone al tornitore: per ${workName()} si torna un’altra notte.`,
        `${who} gave the radiator to the turner: come back another night for ${workName()}.`,
        `${who} le ha dado el radiador al tornero: hay que volver otra noche a por ${workName()}.`,
      );
    if (tracking.what === m.what) tracking.what = null;
    const left = heistNeeds(d.crew()).filter((s) => !done(s) && s !== m.what).length;
    return (
      L(
        `SETUP FATTO: ${pick(SETUP_CARD[m.what].name)}. `,
        `SETUP DONE: ${pick(SETUP_CARD[m.what].name)}. `,
        `PREPARATIVO HECHO: ${pick(SETUP_CARD[m.what].name)}. `,
      ) +
      (left
        ? L(
            `Per il colpo ne mancano ${left}.`,
            `${left} to go before the heist.`,
            `Para el golpe faltan ${left}.`,
          )
        : L(
            'C’è tutto: di giorno, dalla lavagna del colpo, si parte.',
            'You have it all: by day, start from the heist board.',
            'Está todo: de día, desde la pizarra del golpe, se sale.',
          ))
    );
  }

  const held = () => [...rides].find(([, r]) => r === d.ridden())?.[0];

  // ---- quello che si è già visto coi propri occhi: solo da lì in poi c'è il segnale
  let lookAt = 0;
  function look(now: number) {
    if (!open() || now < lookAt) return;
    lookAt = now + 400;
    const me = d.feet();
    const near = (key: string, p: THREE.Vector3, r: number, what?: HeistSetup) => {
      if (found.has(key) || me.distanceTo(p) > r) return;
      found.add(key);
      if (what)
        d.toast(
          L(
            `Trovato qualcosa per il colpo: ${pick(SETUP_CARD[what].name).toLowerCase()}.`,
            `Found something for the heist: ${pick(SETUP_CARD[what].name).toLowerCase()}.`,
            `Encontrado algo para el golpe: ${pick(SETUP_CARD[what].name).toLowerCase()}.`,
          ),
        );
    };
    for (const x of tonight)
      if (!done(x.what) && !d.item(x.id))
        // le piante si vedono solo da dentro la sala
        near(`${d.seed}:${x.id}`, x.pos, x.id === PLANS_ITEM ? 6 : SEEN, x.what);
    const auto = rides.get('auto');
    if (auto && !taken.has('auto')) near(`${d.seed}:auto`, auto.position, SEEN, 'auto');
    const moto = rides.get('moto');
    // in meno di cinque non serve: non se ne parla
    if (moto && !taken.has('moto'))
      near(`${d.seed}:moto`, moto.position, SEEN, d.crew() > 4 ? 'moto' : undefined);
    if (turner) near('tornitore', turnerAt, SEEN);
  }

  let zone = '';
  let zoneAt = 0;
  /** il promemoria di quello che si è scelto di seguire: le voci che girano, e il segnale solo su ciò che si è già visto */
  function hint(now: number): HintView | null {
    const g = d.gang();
    if (!g.heist || d.heist) return null;
    // il sopralluogo di giorno: la lista di quello che manca, dentro la banca e lì attorno, o se lo si segue
    if (d.isDay && !done('recon')) {
      const f = d.feet();
      if (tracking.what === 'recon' || Math.hypot(f.x - BANK.x, f.z - BANK.z) < 45)
        return {
          title: pick(SETUP_CARD.recon.name),
          text: L(
            'Guardate la cosa da vicino (12 m) e tenete premuto E',
            'Look at it from close by (12 m) and hold E',
            'Mirad la cosa de cerca (12 m) y mantened E',
          ),
          list: HEIST_PHOTOS.map((x) => ({
            text: pick(PHOTO_NAME[x]),
            tip: pick(PHOTO_TIP[x]),
            done: g.heist!.photos.includes(x),
          })),
          marks: [],
        };
    }
    if (rankOf(g) < BRIDGE_RANK) return null;
    look(now);
    const card = (what: HeistSetup, text: string, marks: Mark[] = []) => ({
      title: pick(SETUP_CARD[what].name),
      text,
      marks,
    });
    const mark = (p: THREE.Vector3, up = 2): Mark => ({
      pos: new THREE.Vector3(p.x, p.y + up, p.z),
      cls: '',
    });
    // chi guida un mezzo rubato: la strada di casa la sa, il punto si vede arrivando
    for (const [id, r] of rides)
      if (r.mine) {
        const drop = new THREE.Vector3(JOB_DROP.x, d.heightAt(JOB_DROP.x, JOB_DROP.z), JOB_DROP.z);
        return card(
          id,
          L(
            'Davanti al garage, e fermo',
            'To the front of the garage, and stop',
            'Delante del garaje, y parados',
          ),
          drop.distanceTo(r.position) < 70 ? [mark(drop)] : [],
        );
      }
    const what = tracking.what;
    if (!what || done(what)) return null;
    if (what === 'recon' && d.isDay)
      return card(
        what,
        L(
          'La banca di Navi è aperta. O di notte, le piante in municipio',
          'The bank in Navi is open. Or by night, the plans in the town hall',
          'El banco de Navi está abierto. O de noche, los planos en el ayuntamiento',
        ),
      );
    if (d.isDay) return card(what, L('Si fa di notte', 'Do it at night', 'Se hace de noche'));
    // qualcuno l'ha già preso stanotte: resta da portarlo a casa
    const mine = tonight.filter((x) => x.what === what);
    if (mine.some((x) => ['held', 'trunk', 'moped', 'sidecar'].includes(d.item(x.id)?.at ?? '')))
      return card(
        what,
        L(
          'Ce l’avete: portatelo alla base',
          'You have it: take it to the base',
          'Ya lo tenéis: llevadlo a la base',
        ),
      );
    // al suo posto e già visto, o lasciato a terra da uno di noi
    const marks = mine.flatMap((x) => {
      const s = d.item(x.id);
      if (s) return s.at === 'world' && s.pos ? [mark(new THREE.Vector3(...s.pos), 1.6)] : [];
      return found.has(`${d.seed}:${x.id}`) ? [mark(x.pos, x.id === PLANS_ITEM ? 0.4 : 1.6)] : [];
    });
    const rumor = setupRumor(what, d.seed) ?? '';
    if (what === 'van') {
      const r = rides.get('van');
      if (!r) return card(what, rumor, marks);
      // qualcuno lo vede passare: ogni tanto, e solo la zona
      if (now > zoneAt) {
        zoneAt = now + 40_000;
        zone = pick(vanZone(r.position.x, r.position.z));
      }
      if (r.position.distanceTo(d.feet()) < 60) marks.push(mark(r.position, 2.6));
      return card(
        what,
        `${rumor} ${L(`Il furgone è passato ${zone}.`, `The van went by ${zone}.`, `La furgoneta ha pasado ${zone}.`)}`,
        marks,
      );
    }
    if (what === 'auto' || what === 'moto') {
      const r = rides.get(what);
      if (r && (taken.has(what) || found.has(`${d.seed}:${what}`)))
        return card(what, L('Eccola', 'There it is', 'Ahí está'), [mark(r.position)]);
      return card(what, rumor);
    }
    if (what === 'recon')
      return card(
        what,
        L(
          'Le piante della banca sono in municipio, a Navi. Le foto si fanno di giorno',
          'The bank’s plans are in the town hall, in Navi. Photos are for the daytime',
          'Los planos del banco están en el ayuntamiento, en Navi. Las fotos se hacen de día',
        ),
        marks,
      );
    if (what === 'silenziatori' || what === 'mirini') {
      return card(
        what,
        workReady(g.heist, g.nights)
          ? L('Il tornitore ha finito', 'The turner is done', 'El tornero ha terminado')
          : turnerBusy(g.heist)
            ? L(
                'Il tornitore ci lavora: un’altra notte',
                'The turner is on it: another night',
                'El tornero está en ello: otra noche',
              )
            : L(
                `Il tornitore, a Navi: ghisa, oppure ${TURNER_PRICE} lei`,
                `The turner, in Navi: cast iron, or ${TURNER_PRICE} lei`,
                `El tornero, en Navi: hierro fundido, o ${TURNER_PRICE} lei`,
              ),
        found.has('tornitore') ? [mark(turnerAt, 2.2)] : [],
      );
    }
    return card(what, rumor, marks);
  }

  return {
    rides,
    /** guido il furgone o l'auto (non la moto) */
    get driving() {
      return [...rides].some(([id, r]) => id !== 'moto' && r.mine);
    },
    tracking,
    turnerPoint: turner ? turnerPoint : null,
    turnerJob,
    turnerPay,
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
      for (const r of rides.values()) r.update(dt);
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
