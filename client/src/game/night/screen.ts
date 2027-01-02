import {
  ALARM_CALL,
  blockAt,
  L,
  RADIO_NAMES,
  WEAPONS,
  gearOf,
  gunPace,
  liftRestMs,
  soleNoise,
} from '@game/shared';
import { sfx } from '../../audio/sfx';
import { $ } from '../../ui/dom';
import { keyLabel, withKeys } from '../../ui/keys';
import { toast } from '../../ui/screens';
import { type Skill, createHud } from '../hud';
import { liftLine } from './lines';
import type { NightParts } from './parts';

/** Quello che si legge a schermo: la scritta sotto il mirino, i soldi, la spia del rumore, chi mi sta notando. */
export function createScreen(n: NightParts, promptText: () => string) {
  const {
    st,
    net,
    noise,
    militia,
    lift,
    inv,
    atPanel,
    guns,
    bank,
    atWindow,
    car,
    residents,
    wakers,
    role,
    isStrong,
    gear,
    isDay,
    heist,
    player,
    torchOn,
    party,
    view,
  } = n;
  /** scrive solo quando cambia: rifare lo stesso HTML a ogni fotogramma costa, e perde il cursore di chi legge */
  const writer = (el: HTMLElement) => {
    let shown = '';
    return (html: string) => {
      if (html === shown) return;
      shown = html;
      el.innerHTML = html;
    };
  };
  const prompt = $('prompt');
  const cross = $('crosshair');
  const bar = $('progress');
  const barFill = bar.firstElementChild as HTMLElement;
  const osd = $('loot-osd');
  const hud = createHud();
  const stealth = $('stealth');
  const stealthMark = stealth.querySelector('b')!;
  const stealthFill = stealth.querySelector('i')!;
  const stealthArrow = stealth.querySelector('span')!;

  /** il tasto scritto accanto all'abilità: cambia col controller, e il riquadro va rifatto */
  let skillKey: string | null = 'R';
  const writePrompt = writer(prompt);
  const writeOsd = writer(osd);
  /** l'abilità che si ricarica: il fiato del Forte, le cartucce dell'Armato */
  /** quanto sono svegli nel palazzo che ho accanto: la barra è la sua */
  const myBlock = () => {
    const b = blockAt(player.feet.x, player.feet.z);
    return st.blocks.find((q) => q.b === b)?.n ?? 0;
  };
  const skillNow = (): Skill | null => {
    if (role === 'forte')
      return {
        key: skillKey ?? '',
        name: lift.held
          ? L('IN BRACCIO', 'HOLDING', 'EN BRAZOS')
          : L('SOLLEVA', 'LIFT', 'LEVANTAR'),
        left: (lift.wait * 1000) / liftRestMs(gearOf(net.lobby.gang, net.selfId)),
        secs: lift.wait,
      };
    const secs = guns.reloadLeft;
    if (view.weapon === 'fucile' && secs > 0)
      return {
        key: '',
        name: L('RICARICA', 'RELOAD', 'RECARGA'),
        left: secs / (WEAPONS.fucile.reload * gunPace(gearOf(net.lobby.gang, net.selfId))),
        secs,
      };
    return null;
  };
  // chi è in macchina sa se li ha addosso, se li ha persi di vista, se li ha seminati
  let chased = false;
  let chaseOff = 0;
  const arrestEl = document.getElementById('arrest-bar')!;
  function arrestHud(bar: number) {
    const on = bar > 0.01;
    arrestEl.classList.toggle('hidden', !on);
    document.body.classList.toggle('arresting', on);
    if (!on) return;
    const fill = Math.round(Math.min(1, bar) * 10);
    arrestEl.querySelector('b')!.textContent = L('ARRESTO', 'ARREST', 'DETENCIÓN');
    arrestEl.querySelector('span')!.textContent = '▮'.repeat(fill) + '▯'.repeat(10 - fill);
    arrestEl.querySelector('p')!.textContent = L('ACCELERA!', 'FLOOR IT!', '¡ACELERA!');
    arrestEl.classList.toggle('near', bar > 0.7);
  }
  function chaseHud() {
    // chi è sul mio mezzo: la volante che insegue la macchina non è affare di Fred sul motorino, e viceversa
    const aboard = st.ride.moped ? [net.selfId] : car.seats.filter((x): x is string => !!x);
    const p = player.riding && !st.arrested ? militia.pursuit(aboard) : null;
    if (p) {
      chased = true;
      chaseOff = performance.now();
      // la barra dell'arresto: vi stanno addosso e andate piano. Piena, siete tutti presi. Sta in basso al centro
      arrestHud(militia.arrestBar(aboard));
      return `<br><b class="hot">${p === 'chase' ? (st.ride.moped ? L('LA MILIZIA TI INSEGUE', 'THE POLICE ARE AFTER YOU', 'LA MILICIA TE PERSIGUE') : L('LA MILIZIA VI INSEGUE', 'THE POLICE ARE AFTER YOU', 'LA MILICIA OS PERSIGUE')) : L('NON VI VEDONO PIÙ: SPARITE!', 'THEY LOST SIGHT OF YOU: VANISH!', 'YA NO OS VEN: ¡DESAPARECED!')}</b>`;
    }
    arrestHud(0);
    if (chased && performance.now() - chaseOff > 600) {
      chased = false;
      if (player.riding && !st.arrested)
        toast(
          L(
            'Seminati! Ma girano ancora qui intorno: occhio ai fari.',
            'Lost them! But they’re still around: watch out for headlights.',
            '¡Despistados! Pero siguen rondando por aquí: ojo con los faros.',
          ),
        );
    }
    return '';
  }

  /** la barra di quello che si fa tenendo premuto E: null la nasconde */
  const progress = (k: number | null) => {
    bar.classList.toggle('on', k !== null);
    if (k !== null) barFill.style.width = `${Math.min(100, k * 100)}%`;
  };
  /** il punto di domanda che si riempie mentre qualcuno si accorge di te, con la freccia verso di lui */
  function updateStealth() {
    const w =
      bank.watcher() ?? (isDay ? null : (residents.watcher() ?? militia.watcher(net.selfId)));
    stealth.classList.toggle('on', !!w);
    if (!w) return;
    const sure = w.aware >= 1 || w.chasing;
    stealth.classList.toggle('sure', sure);
    // ha un'arma in mano: lo dice anche il segnale
    stealth.classList.toggle('armed', 'armed' in w && !!w.armed);
    stealthMark.textContent = sure ? '!' : '?';
    stealthFill.style.height = `${Math.round(((w as { fill?: number }).fill ?? w.aware) * 100)}%`;
    const a = Math.atan2(w.pos.x - player.feet.x, -(w.pos.z - player.feet.z)) + player.yaw;
    stealthArrow.style.transform = `rotate(${a}rad)`;
  }
  /** R: cosa si può sollevare, o come lasciarlo */
  function liftHint() {
    return lift.held
      ? isStrong()
        ? L(
            'CLIC · lancia · R posa',
            'CLICK · throw · R put down',
            'CLIC · lanza · R deja en el suelo',
          )
        : L('R · posalo', 'R · put them down', 'R · déjalo en el suelo')
      : st.liftable
        ? lift.wait > 0
          ? L(
              `Fiatone: ${Math.ceil(lift.wait)} s`,
              `Out of breath: ${Math.ceil(lift.wait)} s`,
              `Sin aliento: ${Math.ceil(lift.wait)} s`,
            )
          : `R · ${liftLine(st.liftable.key)}`
        : '';
  }
  cross.classList.add('on');
  return {
    prompt: writePrompt,
    progress,
    hud,
    /** niente mirino né scritte (da spettatore, a terra) */
    bare() {
      cross.classList.remove('on');
    },
    update() {
      const mySeat = car.seatOf(net.selfId);
      cross.classList.toggle('hot', !!st.focus);
      cross.classList.toggle('on', st.enabled && !st.mapOn && !atPanel());
      writePrompt(
        st.invOpen || st.mapOn || !st.enabled || atPanel()
          ? ''
          : withKeys([promptText(), liftHint()].filter(Boolean).join('<br>')),
      );
      sfx.money(net.lobby.gang.money);
      if (isDay) arrestHud(0);
      writeOsd(
        heist
          ? `${L('IN AUTO', 'IN THE CAR', 'EN EL COCHE')} ${'■'.repeat(Math.min(15, bank.state?.car ?? 0)) || '—'}${bank.state?.samovar === 'auto' ? L(' + SAMOVAR', ' + SAMOVAR', ' + SAMOVAR') : ''}${bank.state?.moto === undefined ? '' : `<br>${L('NEL SIDECAR', 'IN THE SIDECAR', 'EN EL SIDECAR')} ${'■'.repeat(bank.state.moto) || '—'}`}`
          : isDay
            ? `<span>${L('CASSA', 'CASH', 'CAJA')}</span> ${net.lobby.gang.money} L`
            : `${inv.count() ? `<span>${L('ADDOSSO', 'ON YOU', 'ENCIMA')}</span> ${inv.value()} L<br>` : ''}<span>BASE</span> ${net.world.stashValue} L${chaseHud()}`,
      );
      prompt.classList.toggle('low', player.riding && !st.tucked);
      hud.car(
        st.enabled && mySeat === 0 && player.riding && !st.mapOn
          ? {
              gear: car.gearName,
              kmh: Math.abs(car.speed) * 3.6,
              revs: car.revs,
              auto: car.auto,
              radio: car.radio ? RADIO_NAMES[car.radio]! : '',
            }
          : null,
      );
      const key = keyLabel('R');
      if (key !== skillKey) hud.update(null);
      skillKey = key;
      hud.update(
        isDay || !st.enabled
          ? null
          : {
              // in banca la barra dice fin dove arrivano i passi
              noise: bank.heard(soleNoise(gear.suole)) ?? Math.min(1, noise.loud / 5),
              alarm: myBlock() / ALARM_CALL,
              eyes: party?.suspicion ?? null,
              calling:
                residents.calling() || wakers.calling(player.feet)
                  ? 'now'
                  : performance.now() < st.calledUntil
                    ? 'done'
                    : null,
              cops: militia.positions().length,
              stance: player.riding || st.down ? null : player.crouching ? 'crouch' : 'stand',
              torch: torchOn(),
              limp: st.limp > 0 || st.snared,
              gun:
                view.weapon && (!player.riding || atWindow())
                  ? {
                      kind: view.weapon,
                      loaded: guns.loaded(view.weapon),
                      spare: guns.spare(view.weapon),
                      clip: WEAPONS[view.weapon].clip,
                    }
                  : null,
              skill: player.riding || st.down || st.arrested ? null : skillNow(),
            },
      );
      updateStealth();
    },
    dispose() {
      arrestHud(0);
      stealth.classList.remove('on');
      hud.dispose();
      prompt.classList.remove('low');
      cross.classList.remove('on', 'hot');
      writePrompt('');
      progress(null);
      writeOsd('');
    },
  };
}
export type Screen = ReturnType<typeof createScreen>;
