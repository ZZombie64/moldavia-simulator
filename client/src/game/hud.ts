import { $ } from '../ui/dom';
import { L } from '@game/shared';
import type { Weapon } from '@game/shared';

// Le spie della videocamera. Si vede solo quello che conta adesso: in alto a destra rumore e vicini (finché
// c'è qualcosa da sentire) e la cornetta quando qualcuno chiama la milizia; in basso a sinistra se sei
// accucciato, con la torcia o zoppo; in basso a destra l'arma coi colpi, o il quadro della macchina.
// Gli elementi stanno in client/index.html; qui si toccano solo quando qualcosa cambia.

export interface HudState {
  /** 0..1: quanto baccano sto facendo */
  noise: number;
  /** 0..1: a 1 i vicini chiamano la milizia */
  alarm: number;
  /** alla festa di nozze, 0..1: quanto sospettano di me; null = non c'entra */
  eyes: number | null;
  /** now: un abitante è al telefono, lo si può ancora fermare · done: la milizia sta arrivando */
  calling: 'now' | 'done' | null;
  cops: number;
  stance: 'stand' | 'crouch' | null;
  torch: boolean;
  limp: boolean;
  gun: { kind: Weapon; loaded: number; spare: number; clip: number } | null;
  skill: Skill | null;
}

/** un'abilità che si ricarica: left 1 → 0, secs quanto manca */
export interface Skill {
  key: string;
  name: string;
  left: number;
  secs: number;
}

/** il quadro di chi guida; auto: c'è l'Autista, il cambio fa da solo */
export interface CarHud {
  gear: string;
  kmh: number;
  /** 0..1 fino alla zona rossa */
  revs: number;
  auto: boolean;
  radio: string;
}

export function createHud() {
  const meters = $('meters'),
    body = $('body-osd'),
    gun = $('gun-osd'),
    skill = $('skill-osd');
  let last = '';
  let lastCar = '';
  /** fino a quando restano accese le barre dopo l'ultimo rumore */
  let awakeUntil = 0;
  const bar = (id: string, v: number, warm: number, hot: number) => {
    const m = $(id);
    m.querySelector('i')!.style.width = `${Math.round(Math.min(1, v) * 100)}%`;
    m.classList.toggle('warm', v >= warm && v < hot);
    m.classList.toggle('hot', v >= hot);
  };
  const update = (s: HudState | null) => {
    const now = performance.now();
    if (s && (s.noise > 0.08 || s.alarm > 0.04 || s.calling || s.cops || s.eyes !== null))
      awakeUntil = now + 2500;
    const calm = now > awakeUntil;
    const key = JSON.stringify(
      s && {
        ...s,
        skill: s.skill && [s.skill.name, Math.round(s.skill.left * 60), Math.ceil(s.skill.secs)],
        calm,
        noise: Math.round(s.noise * 25),
        alarm: Math.round(s.alarm * 60),
        eyes: s.eyes === null ? null : Math.round(s.eyes * 40),
      },
    );
    if (key === last) return;
    last = key;
    meters.classList.toggle('hidden', !s);
    meters.classList.toggle('calm', calm);
    body.classList.toggle('hidden', !s?.stance);
    gun.classList.toggle('hidden', !s?.gun);
    const k = s?.skill;
    skill.classList.toggle('hidden', !k);
    skill.classList.toggle('above', !!s?.gun);
    if (k) {
      skill.classList.toggle('wait', k.secs > 0);
      skill.querySelector('kbd')!.textContent = k.key;
      skill.querySelector('span')!.textContent = k.name;
      skill.querySelector('b')!.textContent =
        k.secs > 0 ? `${Math.ceil(k.secs)} s` : L('PRONTO', 'READY', 'LISTO');
      skill.querySelector('i')!.style.width = `${Math.round((1 - k.left) * 100)}%`;
    }
    if (!s) return;
    bar('m-noise', s.noise, 0.4, 0.95);
    bar('m-alarm', s.alarm, 0.5, 0.8);
    $('m-eyes').classList.toggle('hidden', s.eyes === null);
    bar('m-eyes', s.eyes ?? 0, 0.35, 0.7);
    $('m-call').classList.toggle('on', !!s.calling);
    $('m-call').querySelector('span')!.textContent =
      s.calling === 'now'
        ? L('CHIAMANO!', 'CALLING!', '¡LLAMANDO!')
        : L('ARRIVANO', 'ON THEIR WAY', 'YA VIENEN');
    $('m-cops').classList.toggle('on', s.cops > 0);
    $('m-cops').textContent = L(`MILIZIA ×${s.cops}`, `POLICE ×${s.cops}`, `MILICIA ×${s.cops}`);
    $('b-crouch').classList.toggle('on', s.stance === 'crouch');
    $('b-torch').classList.toggle('on', s.torch);
    $('b-limp').classList.toggle('on', s.limp);
    if (!s.gun) return;
    const { kind, loaded, spare, clip } = s.gun;
    // la sagoma della pistola semiautomatica ora è quella dei piombini; la rivoltella ha la sua
    $('g-pistola').classList.toggle('on', kind === 'piombini');
    $('g-rivoltella').classList.toggle('on', kind === 'pistola');
    $('g-fucile').classList.toggle('on', kind === 'fucile');
    $('g-pistola9').classList.toggle('on', kind === 'pistola9');
    $('g-mitra9').classList.toggle('on', kind === 'mitra9');
    const shots = $('g-shots');
    shots.className = kind;
    // i piombini e le 9mm sono tanti: solo il numero
    shots.innerHTML =
      kind === 'piombini'
        ? `<em>${loaded}</em>`
        : kind === 'pistola9' || kind === 'mitra9'
          ? `<em class="${loaded <= clip / 4 ? 'low' : ''}">${loaded}<small> / ${spare}</small></em>`
          : Array.from(
              { length: clip },
              (_, i) => `<b${i < loaded ? '' : ' class="out"'}></b>`,
            ).join('') + (kind === 'fucile' ? `<em>+${spare}</em>` : '');
  };
  const updateCar = (c: CarHud | null) => {
    const key = JSON.stringify(
      c && { ...c, kmh: Math.round(c.kmh), revs: Math.round(c.revs * 40) },
    );
    if (key === lastCar) return;
    lastCar = key;
    const box = $('car-osd');
    box.classList.toggle('hidden', !c);
    if (!c) return;
    $('c-gear').textContent = c.gear;
    $('c-auto').textContent = c.auto
      ? L('AUTOMATICO', 'AUTOMATIC', 'AUTOMÁTICO')
      : L('MANUALE', 'MANUAL', 'MANUAL');
    $('c-auto').classList.toggle('on', c.auto);
    $('c-kmh').textContent = String(Math.round(c.kmh));
    const rev = $('c-revs');
    rev.style.width = `${Math.round(c.revs * 100)}%`;
    // col manuale il rosso dice quando cambiare; l'automatico ci pensa da solo
    rev.classList.toggle('hot', !c.auto && c.revs > 0.84);
    $('c-radio').textContent = c.radio ? `♫ ${c.radio}` : '';
  };
  return {
    update,
    car: updateCar,
    dispose() {
      update(null);
      updateCar(null);
    },
  };
}
