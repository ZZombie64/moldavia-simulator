import { $, esc } from '../ui/dom';
import { padWords } from '../ui/keys';
import * as THREE from 'three';
import {
  heistHp,
  HEIST_ROLE_INFO,
  L,
  T,
  holdMs,
  NAVI_SHORE_X,
  PAGER,
  heistCarHome,
  heistMission,
  heistCams,
  heistSupplies,
  loadsOf,
  pick,
  type HeistState,
  type PlayerState,
  type Vec3,
} from '@game/shared';
import { goalIcon, icon, type HeistIcon } from './icons';

/** gli obiettivi della fuga (shared/src/heist.ts, chaseMission) coi disegni che ci sono già */
const ESCAPE_ICONS: Record<string, HeistIcon> = {
  riserva: 'car',
  semina: 'car',
  ponte: 'car',
  blocco: 'gate',
  militi: 'armato',
};
const goalOf = (id: string) => ESCAPE_ICONS[id] ?? goalIcon(id);

// La grafica del colpo (Phil, 24 dicembre: «fatta apposta»). A sinistra a che punto si è e cosa resta da fare; in alto in
// mezzo se si è ancora in silenzio (cercapersone, sospetto) o l'ondata in corso, e il trapano; in basso a sinistra come si
// sta e cosa si ha addosso; a destra i compagni; sul posto i segnali, che fuori vista girano attorno al centro con la freccia.
// Le notti normali usano lo stesso riquadro per il setup seguito, la guida e la lista del sopralluogo.

export interface Mark {
  pos: THREE.Vector3;
  cls: string;
  /** il disegno; tag lo sostituisce con dell'html suo */
  icon?: HeistIcon;
  tag?: string;
  /** solo se è davanti agli occhi: niente freccia al bordo */
  shy?: boolean;
}
/** nelle notti normali: il setup che si sta seguendo (heist/jobs.ts), o la guida della prima notte (game/guide.ts) */
export interface HintView {
  title: string;
  text: string;
  /** i passi già fatti, con la spunta */
  before?: string[];
  /** la lista del sopralluogo: cosa c'è già e cosa manca, e dove cercarlo */
  list?: { text: string; tip: string; done: boolean }[];
  marks: Mark[];
}

/** i segnali sullo schermo: sul punto, o se è fuori vista su un'ellisse attorno al centro con la freccia; e la distanza */
function createMarks() {
  const el = $('heist-marks');
  const pool: HTMLElement[] = [];
  const p = new THREE.Vector3();
  return {
    el,
    draw(at: Mark[], camera: THREE.PerspectiveCamera) {
      while (pool.length < at.length) {
        const e = document.createElement('div');
        el.append(e);
        pool.push(e);
      }
      // fuori vista, di ogni cosa si segna solo la più vicina: se no le frecce si accavallano
      const seen = new Set<string>();
      const edge: [number, number, HeistIcon?][] = [];
      const dist = (m: Mark) => m.pos.distanceToSquared(camera.position);
      at = [...at].sort((a, b) => dist(a) - dist(b));
      // il riquadro degli obiettivi, a sinistra: le frecce gli stanno accanto
      const goals = $('heist-goals').getBoundingClientRect();
      const panel = ((goals.right + 30) / innerWidth) * 2 - 1;
      const floor = 1 - ((goals.bottom + 26) / innerHeight) * 2;
      pool.forEach((e, i) => {
        const a = at[i];
        if (!a) return void (e.style.display = 'none');
        const far = a.pos.distanceTo(camera.position);
        p.copy(a.pos).project(camera);
        const behind = p.z > 1;
        // davanti, ma coperto dal riquadro: si segna lì accanto, con la freccia
        const under = !behind && p.x < panel && p.x > -0.93 && p.y > floor && p.y < 0.86;
        const off = behind || Math.abs(p.x) > 0.93 || p.y > 0.86 || p.y < -0.62;
        let { x, y } = p;
        let turn = 0;
        if (under) {
          x = panel;
          turn = -Math.PI / 2;
        }
        if (off) {
          if (behind) [x, y] = [-x, Math.min(-y, -0.15)];
          const w = Math.atan2(y, x);
          [x, y] = [Math.cos(w) * 0.6, Math.sin(w) * 0.56];
          turn = Math.PI / 2 - w;
          if (y > -0.3) x = Math.max(x, panel);
        }
        // i compagni a terra e gli avvisi delle guardie (tag) si segnano sempre tutti
        const one = off && !a.tag && a.cls !== 'help' ? (a.icon ?? 'goal') : '';
        const near = (u: number, v: number, dx: number, dy: number) =>
          Math.abs(u - x) < dx && Math.abs(v - y) < dy;
        // davanti agli occhi, uguali e quasi sovrapposti (la fila delle cassette): basta il più vicino
        const twin =
          !off &&
          !a.tag &&
          a.cls !== 'help' &&
          a.cls !== 'cam' &&
          edge.some(([u, v, s]) => s === a.icon && near(u, v, 0.07, 0.1));
        const same = (!!one && seen.has(one)) || twin;
        if (one) seen.add(one);
        if (!same && !((off || under) && a.shy)) {
          // due frecce dalla stessa parte: una sotto l'altra
          if (off || under) while (edge.some(([u, v]) => near(u, v, 0.09, 0.16))) y -= 0.17;
          edge.push([x, y, a.icon]);
        }
        e.style.display = far < 1.6 || ((off || under) && a.shy) || same ? 'none' : '';
        e.className = `${a.cls}${off || under ? ' off' : ''}`;
        e.style.left = `${(x * 0.5 + 0.5) * 100}%`;
        e.style.top = `${(0.5 - y * 0.5) * 100}%`;
        e.style.setProperty('--turn', `${turn.toFixed(2)}rad`);
        const t = `${a.tag || `<b>${icon(a.icon ?? 'goal')}</b>`}<small>${Math.round(far)} m</small>`;
        if (e.dataset.t !== t) e.innerHTML = e.dataset.t = t;
      });
    },
    clear() {
      el.innerHTML = '';
      pool.length = 0;
    },
  };
}

/** il promemoria delle notti normali: un titolo, una riga, un segnale */
export function createHintHud() {
  const goals = $('heist-goals');
  const marks = createMarks();
  let last = '';
  const show = (on: boolean) => {
    goals.classList.toggle('hidden', !on);
    marks.el.classList.toggle('hidden', !on);
  };
  show(false);
  return {
    update(v: HintView | null, camera: THREE.PerspectiveCamera) {
      show(!!v);
      if (!v) return;
      const li = (cls: string, i: string, text: string, tip = '') =>
        `<li class="${cls}"><i>${i}</i><span>${esc(padWords(text))}${tip ? `<small>${esc(padWords(tip))}</small>` : ''}</span></li>`;
      const list = v.list;
      const html =
        `<h3>${esc(v.title)}${list ? `<em>${list.filter((x) => x.done).length}/${list.length}</em>` : ''}</h3><ul>` +
        (v.before ?? []).map((s) => li('done', '✓', s)).join('') +
        (list
          ? list
              .map((x) =>
                li(
                  x.done ? 'done' : 'todo',
                  x.done ? '✓' : icon('photo'),
                  x.text,
                  x.done ? '' : x.tip,
                ),
              )
              .join('')
          : li('', icon('goal'), v.text)) +
        `</ul>${list ? `<p class="note">${esc(padWords(v.text))}</p>` : ''}`;
      if (html !== last) goals.innerHTML = last = html;
      marks.draw(v.marks, camera);
    },
    dispose() {
      show(false);
      marks.clear();
      last = '';
    },
  };
}

/** a che punto è il colpo: cinque tappe */
const STAGES = [
  T(() => L('La banca', 'The bank', 'El banco')),
  T(() => L('Il cancello', 'The gate', 'La reja')),
  T(() => L('La porta corazzata', 'The armoured door', 'La puerta acorazada')),
  T(() => L('Il caveau', 'The vault', 'La cámara acorazada')),
  T(() => L('L’oro e la fuga', 'Gold and getaway', 'El oro y la fuga')),
];
const stageOf = (h: HeistState) =>
  h.open.includes('caveau')
    ? 4
    : h.open.includes('blindata')
      ? 3
      : h.open.includes('cancello')
        ? 2
        : h.inside
          ? 1
          : 0;
type Secs = (at: number) => number;
/** l'assalto in banca, momento per momento */
const waveLine = (w: HeistState['wave'], secs: Secs) => {
  const left = L(`ne restano <u>${w.left}</u>`, `<u>${w.left}</u> left`, `quedan <u>${w.left}</u>`);
  switch (w.phase) {
    case 'arrivo':
      return L(
        `Ondata ${w.n} in arrivo: <u>${secs(w.until)} s</u>`,
        `Wave ${w.n} coming: <u>${secs(w.until)} s</u>`,
        `Oleada ${w.n} en camino: <u>${secs(w.until)} s</u>`,
      );
    case 'assalto':
      return L(`Ondata ${w.n} · ${left}`, `Wave ${w.n} · ${left}`, `Oleada ${w.n} · ${left}`);
    case 'ritirata':
      return L(`Si ritirano · ${left}`, `Falling back · ${left}`, `Se retiran · ${left}`);
    default:
      return L(
        `Calma: ondata ${w.n + 1} fra <u>${secs(w.next)} s</u>`,
        `Quiet: wave ${w.n + 1} in <u>${secs(w.next)} s</u>`,
        `Calma: oleada ${w.n + 1} en <u>${secs(w.next)} s</u>`,
      );
  }
};
/** la fuga per strada, fase per fase */
const chaseLine = (c: NonNullable<HeistState['chase']>, secs: Secs) => {
  const up = Object.values(c.men).filter((m) => m.hp > 0).length;
  switch (c.phase) {
    case 'piazza':
      return up
        ? L(
            `Militi in piazza: <u>${up}</u>`,
            `Officers in the square: <u>${up}</u>`,
            `Milicianos en la plaza: <u>${up}</u>`,
          )
        : L('Piazza libera: via!', 'The square is clear: go!', 'Plaza despejada: ¡vamos!');
    case 'caccia':
      return L(
        `Il blocco si apre fra <u>${secs(c.opens)} s</u>`,
        `The block opens in <u>${secs(c.opens)} s</u>`,
        `El bloqueo se abre en <u>${secs(c.opens)} s</u>`,
      );
    case 'ponte':
      return L('Al ponte!', 'To the bridge!', '¡Al puente!');
    case 'quartiere':
      return L('Seminate le volanti', 'Lose the police cars', 'Despistad a las patrullas');
    default:
      return L(
        'Seminati: tutti in garage',
        'You lost them: into the garage',
        'Despistados: todos al garaje',
      );
  }
};
const pips = (on: number, max: number, one: string) =>
  Array.from({ length: max }, (_, i) => `<i class="${i < on ? 'on' : ''}">${one}</i>`).join('');

export function createHeistHud() {
  const goals = $('heist-goals'),
    bar = $('heist-bar'),
    life = $('heist-life'),
    crew = $('heist-crew'),
    marks = createMarks();
  /** la missione è finita: chi disegna ancora un fotogramma della notte vecchia non riaccende niente */
  let over = false;
  let last = '';
  let lastLife = '';
  /** finestra bassa o scritte grandi: se il riquadro arriva sopra alla vita si accorcia (style.css, .corto e .solo) */
  const fit = () => {
    goals.classList.remove('corto', 'solo');
    for (const c of ['corto', 'solo']) {
      const top = life.getBoundingClientRect().top;
      if (!top || goals.getBoundingClientRect().bottom + 6 <= top) return;
      goals.classList.add(c);
    }
  };
  const write = (el: HTMLElement, html: string) => {
    if (el.dataset.t !== html) el.innerHTML = el.dataset.t = html;
  };

  function update(o: {
    h: HeistState;
    selfId: string;
    players: PlayerState[];
    inside: boolean;
    base: Vec3;
    feet: THREE.Vector3;
    car: THREE.Vector3;
    /** in cinque: la moto del quinto */
    moto?: THREE.Vector3;
    camera: THREE.PerspectiveCamera;
    heightAt(x: number, z: number): number;
    now: number;
    /** seduti nell'auto della fuga */
    driving: boolean;
    /** in un pannello o con la mappa: niente segnali */
    quiet: boolean;
    /** le guardie che hanno notato qualcosa */
    alerts: Mark[];
  }) {
    if (over) return;
    const { h } = o;
    const m = h.men[o.selfId];
    const ms = heistMission(h, {
      inside: o.inside,
      base: o.base,
      across: o.feet.x < NAVI_SHORE_X,
      car: [o.car.x, o.car.y + 0.8, o.car.z],
      carHome: heistCarHome([o.car.x, o.car.y, o.car.z]),
      ...(o.moto
        ? {
            moto: [o.moto.x, o.moto.y + 0.9, o.moto.z] as [number, number, number],
            motoHome: heistCarHome([o.moto.x, o.moto.y, o.moto.z]),
          }
        : {}),
    });
    for (const e of [goals, bar, life, crew, marks.el]) e.classList.remove('hidden');
    // in alto in mezzo: in silenzio quanto margine resta, scoperti l'ondata; sotto, il trapano
    const secs = (at: number) => Math.max(0, Math.ceil((at - o.now) / 1000));
    const chase = h.loud ? h.chase : undefined;
    const street = !!chase && !o.inside;
    const state = h.loud
      ? `<div class="loud"><b>${street ? L('IN FUGA', 'GETAWAY', 'EN FUGA') : L('ALLARME', 'ALARM', 'ALARMA')}</b><span>${
          street ? chaseLine(chase, secs) : waveLine(h.wave, secs)
        }</span></div>`
      : h.inside
        ? `<div class="calm"><b>${L('IN SILENZIO', 'UNDETECTED', 'EN SILENCIO')}</b><span class="pagers">${L('Risposte', 'Answers', 'Respuestas')} ${pips(PAGER.max - h.answered, PAGER.max, icon('pager'))}</span><span class="wary w${h.wary}">${L('Sospetto', 'Suspicion', 'Sospecha')} ${pips(h.wary, 3, '')}</span></div>`
        : '';
    const dr = h.drill;
    const drill = dr
      ? `<div class="drill${dr.jam ? ' jam' : ''}">${icon('drill')}<p><span>${
          dr.jam
            ? L('Trapano inceppato', 'Drill jammed', 'Taladro atascado')
            : dr.door === 'caveau'
              ? L('Caveau', 'Vault', 'Cámara acorazada')
              : L('Porta corazzata', 'Armoured door', 'Puerta acorazada')
        }</span><b>${Math.ceil(dr.left)} s</b></p><div><i style="width:${Math.round((1 - dr.left / Math.max(1, dr.total)) * 100)}%"></i></div></div>`
      : '';
    // l'auto della fuga: quanto regge ancora
    const car =
      street && (o.driving || chase.car < 1)
        ? `<div class="car${chase.car < 0.35 ? ' low' : ''}">${icon('car')}<p><span>${
            chase.car <= 0
              ? L('Auto distrutta', 'Car wrecked', 'Coche destrozado')
              : chase.flat
                ? L('Gomme a terra', 'Flat tyres', 'Ruedas pinchadas')
                : chase.old
                  ? L('Auto di riserva', 'Spare car', 'Coche de reserva')
                  : L('Auto', 'Car', 'Coche')
          }</span><b>${Math.ceil(chase.car * 100)}%</b></p><div><i style="width:${Math.round(chase.car * 100)}%"></i></div></div>`
        : '';
    // la caccia: quanto manca perché il blocco si apra
    const hold =
      street && chase.phase === 'caccia'
        ? `<div class="hold"><div><i style="width:${Math.round(
            100 * Math.max(0, Math.min(1, 1 - (chase.opens - o.now) / holdMs(h.crew))),
          )}%"></i></div></div>`
        : '';
    write(bar, state + hold + car + drill);

    const stage = stageOf(h);
    const row = (g: (typeof ms.goals)[number]) => {
      const mine = g.best && m?.role === g.best;
      const who =
        g.best && !g.done
          ? `<small class="${mine ? 'me' : ''}">${icon(g.best)}${mine ? L('Tocca a te', 'Your job', 'Te toca a ti') : pick(HEIST_ROLE_INFO[g.best].name)}</small>`
          : '';
      return `<li class="${g.done ? 'done' : ''}${g.id === 'cercapersone' ? ' now' : ''}"><i>${g.done ? '✓' : icon(goalOf(g.id))}</i><span>${esc(padWords(pick(g.text)))}${who}</span></li>`;
    };
    const must = ms.goals.filter((g) => !g.optional),
      extra = ms.goals.filter((g) => g.optional);
    // fatto il sopralluogo: quante medicazioni restano in banca, e che le munizioni sono segnate
    const stores = o.inside ? heistSupplies(h) : [];
    const kits = stores.filter((s) => s.what === 'medkit').length;
    const html =
      `<p class="stage">${STAGES.map((_, i) => `<i class="${i < stage ? 'past' : i === stage ? 'on' : ''}"></i>`).join('')}<span>${pick(STAGES[stage]!)}</span></p>` +
      `<h3>${esc(pick(ms.title))}</h3><ul>${must.map(row).join('')}</ul>` +
      (extra.length
        ? `<h4>${L('Facoltativi', 'Optional', 'Opcionales')}</h4><ul class="opt">${extra.map(row).join('')}</ul>`
        : '') +
      (stores.length
        ? `<p class="stores"><span class="med">${icon('medkit')}${kits}</span><span class="ammo">${icon('ammo')}</span>${L('segnati in banca', 'marked in the bank', 'marcados en el banco')}</p>`
        : '');
    goals.classList.toggle('loud', !!h.loud);
    if (html !== last) {
      last = html;
      goals.innerHTML = html;
      fit();
    }
    if (m) {
      const full = heistHp(m);
      const k = Math.max(0, m.hp / full);
      const chip = (cls: string, i: HeistIcon, text: string) =>
        `<span class="${cls}">${icon(i)}${text}</span>`;
      const floor = !!m.down || m.hp <= 0;
      life.classList.toggle('low', !floor && k < 0.35);
      life.classList.toggle('down', floor);
      const l =
        `<div class="who">${icon(m.role)}<b>${pick(HEIST_ROLE_INFO[m.role].name)}</b><em>${floor ? L('A TERRA', 'DOWN', 'EN EL SUELO') : Math.ceil(m.hp)}</em></div>` +
        `<div class="hp${k < 0.35 ? ' low' : ''}" style="--n:${full / 25}"><i style="width:${Math.round(k * 100)}%"></i></div>` +
        `<div class="kit"><span class="bag">${pips(m.bag, Math.max(m.bag, loadsOf(m.role)), icon('gold'))}</span>` +
        (h.optics ? chip('', 'sight', '+20%') : '') +
        (m.quiet > 0 ? chip('', 'silencer', `${m.quiet}`) : '') +
        (m.sacks > 0 ? chip('', 'sack', `${m.sacks}`) : '') +
        '</div>' +
        (m.tool || m.body
          ? `<div class="load">${m.tool ? chip('', 'drill', L('Trapano in spalla', 'Carrying the drill', 'Taladro al hombro')) : ''}${m.body ? chip('', 'sack', L('Sacco in spalla', 'Carrying a bag', 'Bolsa al hombro')) : ''}</div>`
          : '');
      if (l !== lastLife) {
        lastLife = l;
        life.innerHTML = l;
        fit();
      }
    }
    write(
      crew,
      o.players
        .filter((q) => q.id !== o.selfId && h.men[q.id])
        .map((q) => {
          const c = h.men[q.id]!;
          const full = heistHp(c);
          const k = Math.max(0, c.hp / full);
          const st = q.arrested
            ? L('Fuori', 'Out', 'Fuera')
            : c.down
              ? `${L('A terra', 'Down', 'En el suelo')} ${Math.max(0, Math.ceil((c.down - o.now) / 1000))} s`
              : pick(HEIST_ROLE_INFO[c.role].name);
          return `<div class="${q.arrested ? 'out' : c.down ? 'down' : ''}">${icon(c.role)}<p><b>${esc(q.name)}</b><span>${st}</span></p><div class="hp${k < 0.35 ? ' low' : ''}"><i style="width:${Math.round(k * 100)}%"></i></div></div>`;
        })
        .join(''),
    );
    // i segnali: dove andare
    const at: Mark[] = [];
    if (!o.quiet) {
      const here = o.camera.position;
      for (const g of ms.goals)
        if (!g.done)
          for (const a of g.at ?? []) {
            const y = Number.isNaN(a[1]) ? o.heightAt(a[0], a[2]) + 2.4 : a[1];
            const pos = new THREE.Vector3(a[0], y, a[2]);
            // da dentro si vedono solo quelli di dentro, da fuori solo quelli di fuori
            if (y < -20 !== here.y < -20) continue;
            at.push({ pos, cls: g.optional ? 'opt' : '', icon: goalOf(g.id) });
          }
      for (const q of o.players)
        if (q.id !== o.selfId && h.men[q.id]?.down && !q.arrested)
          at.push({
            pos: new THREE.Vector3(q.pos[0], q.pos[1] + 1, q.pos[2]),
            cls: 'help',
            icon: 'help',
          });
    }
    if (!o.quiet) {
      for (const s of stores)
        at.push({
          pos: new THREE.Vector3(s.at[0], s.at[1] + 0.35, s.at[2]),
          cls: s.what,
          icon: s.what,
          shy: true,
        });
      if (o.inside)
        for (const c of heistCams(h))
          at.push({ pos: new THREE.Vector3(...c), cls: 'cam', icon: 'camera', shy: true });
      at.push(...o.alerts);
    }
    marks.draw(at, o.camera);
  }
  const hide = () => {
    for (const e of [goals, bar, life, crew, marks.el]) e.classList.add('hidden');
  };
  hide();
  return {
    update,
    dispose() {
      over = true;
      hide();
      // il riquadro serve anche al promemoria delle notti normali: non resta rosso
      goals.classList.remove('loud', 'corto', 'solo');
      marks.clear();
      last = lastLife = '';
    },
  };
}
