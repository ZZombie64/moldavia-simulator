import * as THREE from 'three';
import {
  HEIST_HP,
  HEIST_HP_ARMATO,
  HEIST_ROLE_INFO,
  L,
  NAVI_SHORE_X,
  PAGER,
  heistCarHome,
  heistMission,
  loadsOf,
  pick,
  type HeistState,
  type PlayerState,
  type Vec3,
} from '@game/shared';

// Quello che si legge durante il colpo: gli obiettivi (sempre sullo schermo), i segnali di dove andare con la distanza, la
// barra della vita, il borsone, e come stanno i compagni. Fuori dal colpo non c'è niente.

const $ = (id: string) => document.getElementById(id)!;
const esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);

export interface Mark {
  pos: THREE.Vector3;
  cls: string;
  tag?: string;
}
/** nelle notti normali: il setup che si sta seguendo (heist/jobs.ts), o la guida della prima notte (game/guide.ts) */
export interface HintView {
  title: string;
  text: string;
  /** i passi già fatti, con la spunta */
  before?: string[];
  marks: Mark[];
}

/** i segnali sullo schermo: un rombo sul punto, o al bordo se è fuori vista, con la distanza */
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
      pool.forEach((e, i) => {
        const a = at[i];
        if (!a) return void (e.style.display = 'none');
        const far = a.pos.distanceTo(camera.position);
        p.copy(a.pos).project(camera);
        const behind = p.z > 1;
        const x = Math.max(-0.93, Math.min(0.93, behind ? -p.x : p.x));
        const y = Math.max(-0.28, Math.min(0.8, behind ? -0.28 : p.y));
        e.style.display = far < 1.6 ? 'none' : '';
        e.className = a.cls;
        e.style.left = `${(x * 0.5 + 0.5) * 100}%`;
        e.style.top = `${(0.5 - y * 0.5) * 100}%`;
        const t = `${a.tag || '◆'}<small>${Math.round(far)} m</small>`;
        if (e.innerHTML !== t) e.innerHTML = t;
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
      const html = `<h3>${esc(v.title)}</h3><ul>${(v.before ?? []).map((s) => `<li class="done"><i>✓</i><span>${esc(s)}</span></li>`).join('')}<li><i>◆</i><span>${esc(v.text)}</span></li></ul>`;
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

export function createHeistHud() {
  const goals = $('heist-goals'),
    life = $('heist-life'),
    crew = $('heist-crew'),
    marks = createMarks();
  /** la missione è finita: chi disegna ancora un fotogramma della notte vecchia non riaccende niente */
  let over = false;
  let last = '';
  let lastLife = '';
  const write = (el: HTMLElement, html: string) => {
    if (el.innerHTML !== html) el.innerHTML = html;
  };

  function update(o: {
    h: HeistState;
    selfId: string;
    players: PlayerState[];
    inside: boolean;
    base: Vec3;
    feet: THREE.Vector3;
    car: THREE.Vector3;
    camera: THREE.PerspectiveCamera;
    heightAt(x: number, z: number): number;
    now: number;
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
    });
    for (const e of [goals, life, crew, marks.el]) e.classList.remove('hidden');
    const soon = Math.ceil((h.wave.next - o.now) / 1000);
    const wave = !h.loud
      ? ''
      : `<p class="wave">${
          h.wave.left > 0
            ? L(
                `ONDATA ${h.wave.n} · ne restano ${h.wave.left}`,
                `WAVE ${h.wave.n} · ${h.wave.left} left`,
              )
            : soon > 0
              ? L(`ONDATA ${h.wave.n + 1} fra ${soon} s`, `WAVE ${h.wave.n + 1} in ${soon} s`)
              : L(`ONDATA ${h.wave.n + 1} alle porte`, `WAVE ${h.wave.n + 1} at the doors`)
        }</p>`;
    // in silenzio: quante volte si può ancora rispondere, e quanto sono sul chi vive
    const calm =
      h.loud || !h.inside
        ? ''
        : `<p class="calm"><span>${L('CERCAPERSONE', 'PAGERS')} ${'■'.repeat(h.answered)}${'□'.repeat(PAGER.max - h.answered)}</span><span class="${h.wary ? 'hot' : ''}">${L('SOSPETTO', 'SUSPICION')} ${'▲'.repeat(h.wary)}${'△'.repeat(3 - h.wary)}</span></p>`;
    const html =
      `<h3 class="${h.loud ? 'loud' : ''}">${pick(ms.title)}</h3>${wave}${calm}<ul>` +
      ms.goals
        .map((g) => {
          const mine = g.best && m?.role === g.best;
          return `<li class="${g.done ? 'done' : ''}${g.optional ? ' opt' : ''}"><i>${g.done ? '✓' : g.optional ? '◇' : '◆'}</i><span>${esc(pick(g.text))}${
            g.optional && !g.done ? ` <small>${L('facoltativo', 'optional')}</small>` : ''
          }${
            g.best && !g.done
              ? ` <small class="${mine ? 'me' : ''}">${mine ? L('TOCCA A TE', 'YOUR JOB') : L(`meglio: ${pick(HEIST_ROLE_INFO[g.best].name)}`, `best: ${pick(HEIST_ROLE_INFO[g.best].name)}`)}</small>`
              : ''
          }</span></li>`;
        })
        .join('') +
      '</ul>';
    if (html !== last) {
      last = html;
      goals.innerHTML = html;
    }
    if (m) {
      const full = m.role === 'armato' ? HEIST_HP_ARMATO : HEIST_HP;
      const k = Math.max(0, m.hp / full);
      const l =
        `<p><b>${pick(HEIST_ROLE_INFO[m.role].name)}</b><span>${Math.ceil(m.hp)}</span></p><div class="${k < 0.35 ? 'low' : ''}"><i style="width:${Math.round(k * 100)}%"></i></div>` +
        `<p class="bag">${L('BORSONE', 'BAG')} ${'■'.repeat(m.bag)}${'□'.repeat(Math.max(0, loadsOf(m.role) - m.bag))}</p>` +
        (m.tool ? `<p class="bag tool">${L('TRAPANO IN SPALLA', 'CARRYING THE DRILL')}</p>` : '') +
        (m.body ? `<p class="bag tool">${L('SACCO IN SPALLA', 'CARRYING A BAG')}</p>` : '') +
        (m.quiet > 0 ? `<p class="bag">${L('SILENZIATORE', 'SILENCER')} ${m.quiet}</p>` : '') +
        (m.sacks > 0 ? `<p class="bag">${L('SACCHI', 'BODY BAGS')} ${m.sacks}</p>` : '');
      if (l !== lastLife) {
        lastLife = l;
        life.innerHTML = l;
      }
    }
    write(
      crew,
      o.players
        .filter((q) => q.id !== o.selfId && h.men[q.id])
        .map((q) => {
          const c = h.men[q.id]!;
          const full = c.role === 'armato' ? HEIST_HP_ARMATO : HEIST_HP;
          const st = q.arrested
            ? L('FUORI', 'OUT')
            : c.down
              ? `${L('A TERRA', 'DOWN')} ${Math.max(0, Math.ceil((c.down - o.now) / 1000))} s`
              : '';
          return `<p class="${c.down || q.arrested ? 'down' : ''}"><b>${esc(q.name)}</b> ${pick(HEIST_ROLE_INFO[c.role].name)} ${st}<i style="width:${Math.round(Math.max(0, c.hp / full) * 60)}px"></i></p>`;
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
            at.push({ pos, cls: g.optional ? 'opt' : '', tag: '' });
          }
      for (const q of o.players)
        if (q.id !== o.selfId && h.men[q.id]?.down && !q.arrested)
          at.push({
            pos: new THREE.Vector3(q.pos[0], q.pos[1] + 1, q.pos[2]),
            cls: 'help',
            tag: '+',
          });
    }
    if (!o.quiet) at.push(...o.alerts);
    marks.draw(at, o.camera);
  }
  const hide = () => {
    for (const e of [goals, life, crew, marks.el]) e.classList.add('hidden');
  };
  hide();
  return {
    update,
    dispose() {
      over = true;
      hide();
      marks.clear();
      last = lastLife = '';
    },
  };
}
