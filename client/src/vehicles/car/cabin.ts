import { RADIO_STATIONS, RADIO_TAPE, nextStation } from '@game/shared';
import { createRadio, sfx } from '../../audio/sfx';
import { createTape } from '../../audio/tape';
import { createTapeFile } from '../../audio/tapeFile';
import type { Chassis } from './chassis';
import { CRANK_TURNS, SMOKE } from './data';
import type { Looks } from './looks';

/** L’abitacolo: finestrini a manovella, radio e cassetta, fumo. */
export function createCabin(chassis: Chassis, looks: Looks) {
  const { st, mySeat, shell, pos, aboard } = chassis;
  const { glass, cranks, smoking, radioLight } = looks;

  const windows = [0, 0, 0, 0];
  /** fra quanto il prossimo pezzo di giro si sente (s) */
  let crankIn = 0;
  let windowSendAt = 0;
  /** quando ho girato la radio io (ms) */
  let tunedAt = -Infinity;
  const justTuned = () => performance.now() - tunedAt < 800;
  const radio = createRadio();
  const serverNow = () => Date.now() + st.clockSkew;
  // la cassetta: una canzone da file o da YouTube; quanto è avanti lo dice il server, qui si conta da allora
  const tape = createTape();
  const tapeFile = createTapeFile();

  const setMyWindow = (v: number) => {
    const i = mySeat();
    // in mezzo alla panca del furgone il finestrino non c'è
    if (i < 0 || i >= windows.length) return;
    windows[i] = Math.max(0, Math.min(1, v));
    st.myWindowAt = performance.now();
    if (st.myWindowAt - windowSendAt > 120) {
      windowSendAt = st.myWindowAt;
      st.send({ t: 'carCtl', window: windows[i] });
    }
  };

  // in macchina (da qualunque posto): F tenuto gira la manovella del proprio finestrino (giù se è
  // chiuso, su se è aperto), la rotella pure; T cambia stazione alla radio (dai posti davanti)
  addEventListener('keydown', (e) => {
    if (!st.seated) return;
    const i = mySeat();
    if (e.code === 'KeyF' && !e.repeat && i >= 0 && i < windows.length)
      st.cranking = windows[i]! > 0.5 ? -1 : 1;
    if (e.code === 'KeyU' && !e.repeat) tape.openOutside();
    if (e.code === 'KeyT' && !e.repeat && (i === 0 || i === 1)) {
      st.tuner = i;
      tunedAt = performance.now();
      st.station = nextStation(st.station, { won: st.won, tape: !!st.song });
      st.send({ t: 'carCtl', radio: st.station });
      sfx.pickClick();
    }
  });

  addEventListener('keyup', (e) => {
    if (e.code === 'KeyF') st.cranking = 0;
  });

  addEventListener(
    'wheel',
    (e) => {
      const i = mySeat();
      if (!st.seated || i < 0) return;
      setMyWindow(windows[i]! + Math.sign(e.deltaY) * 0.06);
    },
    { passive: true },
  );

  /** da 0 a 1: quanto sono giù i finestrini, in media */
  const airing = () => (windows[0]! + windows[1]! + windows[2]! + windows[3]!) / 4;

  function moveWindows(dt: number) {
    // finestrini: la manovella del proprio va finché si tiene F
    const me = mySeat();
    if (st.seated && st.cranking && me >= 0 && me < windows.length) {
      setMyWindow(windows[me]! + st.cranking * dt * 0.45);
      crankIn -= dt;
      if (crankIn <= 0) {
        crankIn = 0.3;
        sfx.crank();
      }
      if (windows[me] === 0 || windows[me] === 1) st.cranking = 0;
    }
    for (let i = 0; i < 4; i++) {
      // il vetro si accorcia verso la cintura: quello che entra nella portiera non si vede
      glass[i]!.visible = windows[i]! < 0.97;
      glass[i]!.scale.y = Math.max(0.03, 1 - windows[i]!);
      cranks[i]!.rotation.z = (i % 2 ? 1 : -1) * windows[i]! * CRANK_TURNS * Math.PI * 2;
      const { own } = shell;
      if (!own) continue;
      // qui i vetri sono inclinati: accorciandosi rientrano anche di lato
      const pane = own[`vetro-${i}`]!;
      pane.visible = glass[i]!.visible;
      pane.scale.set(1, glass[i]!.scale.y, glass[i]!.scale.y);
      own[`manovella-${i}`]!.rotation.z = cranks[i]!.rotation.z;
    }
  }

  function fillSmoke(dt: number) {
    const open = airing();
    // fumo: coi finestrini chiusi l'abitacolo si riempie; basta abbassarne uno e se ne va subito,
    // anche con la sigaretta accesa
    const lit = smoking.filter(Boolean).length;
    const air = Math.min(1, open * 4);
    const full = lit ? 1 - air : 0;
    st.smoke =
      st.smoke < full
        ? Math.min(full, st.smoke + (dt * lit) / SMOKE.fill)
        : Math.max(
            full,
            st.smoke - dt / (SMOKE.clearShut + (SMOKE.clearOpen - SMOKE.clearShut) * air),
          );
  }

  /** radio e cassetta: da dentro, o da fuori secondo i finestrini */
  function playMusic() {
    const p = pos();
    const insideMe = aboard();
    radioLight.visible = st.station > 0;
    const display = shell.own?.['radio-luce'];
    if (display) display.visible = radioLight.visible;
    const tapeOn = st.station === RADIO_TAPE && !!st.song;
    const playing = tapeOn
      ? { id: st.song!.id, t: st.song!.t + (performance.now() - st.song!.at) / 1000 }
      : null;
    const vent = Math.max(airing(), st.lidAngle > 0.3 ? 0.3 : 0);
    tape.update(st.song?.file ? null : playing, insideMe, p, vent);
    tapeFile.update(st.song?.file ? playing : null, insideMe, p, vent);
    radio.set(
      st.station > RADIO_STATIONS ? 0 : st.station,
      insideMe ? null : [p.x, p.y, p.z],
      vent,
      serverNow,
    );
  }

  return { serverNow, windows, moveWindows, fillSmoke, playMusic, tape, tapeFile, justTuned };
}

export type Cabin = ReturnType<typeof createCabin>;
