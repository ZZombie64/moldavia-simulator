import * as THREE from 'three';
import { L, inBase, itemKindOf, vanHome, type LobbyState, type WorldState } from '@game/shared';
import { settings, saveSettings } from '../base/settings';
import type { HintView } from '../heist/hud';
import type { ApartmentInfo } from '../world/apartments/apartment';

// La prima notte guidata: una riga alla volta su cosa fare, col segnale di dove andare. I passi si leggono dallo stato
// della partita (chi ha un ruolo, quali porte sono aperte, dove sta la roba), quindi valgono per tutta la banda e non c'è
// niente da ricordare. Finisce da sola quando si torna con della roba; si riaccende dalle impostazioni.

interface Step {
  text: string;
  at?: THREE.Vector3;
  done: boolean;
}

export function createGuide(d: {
  isDay: boolean;
  selfId: string;
  lobby(): LobbyState;
  world: WorldState;
  board: THREE.Vector3;
  stash: THREE.Vector3;
  /** dov'è la macchina: la roba nel baule è a casa quando lo è lei */
  car(): THREE.Vector3;
  /** le case in cui stanotte si può entrare */
  homes: ApartmentInfo[];
  isOpen(building: number): boolean;
  canClose(): boolean;
}) {
  // la casa consigliata: la serratura più facile fra quelle vicine, nei palazzi aperti e senza allarme. Uguale per tutti
  const building = (a: ApartmentInfo) => Number(a.id.slice(1).split('-')[0]);
  const effort = (a: ApartmentInfo) =>
    a.lock * 60 + a.doorCenter.distanceTo(d.stash) + Math.abs(a.doorCenter.y - d.stash.y) * 4;
  const first = d.homes
    .filter(
      // non le villette: sono più difficili, e hanno il padrone sveglio
      (a) => !a.id.endsWith('-V') && d.isOpen(building(a)) && !d.world.hot.includes(building(a)),
    )
    .sort((a, b) => effort(a) - effort(b))[0];

  const day = (): Step[] => {
    const { players, hostId } = d.lobby();
    const me = players.find((p) => p.id === d.selfId);
    const boss = hostId === d.selfId;
    return [
      {
        text: L(
          'Vai alla lavagna (WASD), premi E e scegli il tuo ruolo',
          'Go to the blackboard (WASD), press E and pick your role',
          'Ve a la pizarra (WASD), pulsa E y elige tu papel',
        ),
        at: d.board,
        done: !!me?.role,
      },
      {
        text: boss
          ? L(
              'Quando siete tutti pronti tieni premuto P, o lavagna: USCIAMO STANOTTE',
              'When you’re all ready hold P, or blackboard: WE GO OUT TONIGHT',
              'Cuando estéis todos listos mantén P, o pizarra: SALIMOS ESTA NOCHE',
            )
          : L('Premi P: sei PRONTO', 'Press P: you’re READY', 'Pulsa P: estás LISTO'),
        at: d.board,
        done: !boss && !!me?.ready,
      },
    ];
  };

  const night = (): Step[] => {
    // la villetta della festa parte già aperta: non conta
    // un attrezzo trovato è già di chi l'ha preso: non è bottino, e i passi restano da fare
    const items = Object.entries(d.world.items)
      .filter(([id]) => itemKindOf(d.world.lootSeed, id) !== 'attrezzo')
      .map(([, s]) => s);
    // come conta il server all'alba: nel deposito, per terra nella base, o nel baule parcheggiato lì
    const home = items.some(
      (s) =>
        s.at === 'stash' ||
        (s.at === 'world' && inBase(s.pos)) ||
        (s.at === 'trunk' && vanHome(d.car().toArray())),
    );
    const taken = items.length > 0;
    return [
      {
        text: L(
          'Entra in una casa: tieni premuto E sulla porta. Piano: CTRL e niente rumore',
          'Get into a flat: hold E on the door. Easy: CTRL to crouch, and no noise',
          'Entra en una casa: mantén E en la puerta. Con calma: CTRL y nada de ruido',
        ),
        at: first?.doorCenter,
        done: taken || d.world.openDoors.some((id) => !id.endsWith('-V')),
      },
      {
        text: L(
          'Arraffa qualcosa: E la prende, I apre le tasche',
          'Grab something: E picks it up, I opens your pockets',
          'Pilla algo: E lo coge, I abre los bolsillos',
        ),
        done: taken,
      },
      {
        text: L(
          'Portala alla base e lasciala nel deposito (E)',
          'Take it back to the base and drop it in the stash (E)',
          'Llévalo a la base y déjalo en el depósito (E)',
        ),
        at: d.stash,
        done: home,
      },
      {
        text: d.canClose()
          ? L(
              'C’è tempo per un altro giro. Se no, chiudi la notte alla lavagna',
              'There’s time for another round. If not, end the night at the blackboard',
              'Da tiempo a otra ronda. Si no, cierra la noche en la pizarra',
            )
          : L(
              'C’è tempo per un altro giro. Alla fine il capo chiude la notte alla lavagna',
              'There’s time for another round. Then the boss ends the night at the blackboard',
              'Da tiempo a otra ronda. Al final, el jefe cierra la noche en la pizarra',
            ),
        at: d.board,
        done: false,
      },
    ];
  };

  return (): HintView | null => {
    if (!settings.guide) return null;
    const steps = d.isDay ? day() : night();
    const now = steps.findIndex((s) => !s.done);
    if (now < 0) return null;
    const { text, at } = steps[now]!;
    return {
      title: d.isDay
        ? L('PRIMA DI USCIRE', 'BEFORE YOU GO OUT', 'ANTES DE SALIR')
        : L('LA PRIMA NOTTE', 'FIRST NIGHT', 'LA PRIMERA NOCHE'),
      text,
      before: steps.slice(0, now).map((s) => s.text),
      marks: at ? [{ pos: at, cls: '' }] : [],
    };
  };
}

/** tornati a casa con della roba: la guida ha finito */
export function endGuide() {
  if (!settings.guide) return;
  settings.guide = false;
  saveSettings();
  dispatchEvent(new Event('guidechange'));
}
