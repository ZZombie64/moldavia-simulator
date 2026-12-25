import * as THREE from 'three';
import { L, type GuardKind, type GuardMode } from '@game/shared';
import { sfx } from '../audio/sfx';

// Le guardie della banca parlano: un borbottio nella stanza e la frase scritta in basso. Serve a chi gioca di nascosto:
// si capisce che una ha sentito qualcosa, che ci ripensa, o che sta per chiamare. Il modo di ogni guardia lo decide il
// server (server/src/heist.ts); qui si sceglie solo cosa dice quando cambia.

type Line = () => string;
const SAY: Record<string, Line[]> = {
  sospetta: [
    () => L('Chi c’è?', 'Who’s there?', '¿Quién anda ahí?'),
    () =>
      L(
        'Mi pareva di aver visto qualcuno…',
        'I could swear I saw someone…',
        'Me ha parecido ver a alguien…',
      ),
    () => L('Petru, sei tu?', 'Petru, is that you?', 'Petru, ¿eres tú?'),
    () =>
      L(
        'Boh. Quell’ombra prima non c’era.',
        'Huh. That shadow wasn’t there before.',
        'Bah. Esa sombra antes no estaba.',
      ),
  ],
  controlla: [
    () => L('Cos’è stato?', 'What was that?', '¿Qué ha sido eso?'),
    () =>
      L(
        'Ho sentito un rumore. Vado a vedere.',
        'I heard something. Going to check.',
        'He oído un ruido. Voy a mirar.',
      ),
    () => L('Ancora i topi?', 'Rats again?', '¿Otra vez las ratas?'),
  ],
  calma: [
    () =>
      L(
        'Niente. Sarà il termosifone.',
        'Nothing. Must be the radiator.',
        'Nada. Será el radiador.',
      ),
    () => L('Sto diventando vecchio.', 'I’m getting old.', 'Me estoy haciendo viejo.'),
    () =>
      L(
        'Era il gatto della direttrice.',
        'It was the manager’s cat.',
        'Era el gato de la directora.',
      ),
  ],
  chiama: [
    () =>
      L(
        'EHI! C’È GENTE QUI DENTRO!',
        'HEY! THERE’S SOMEONE IN HERE!',
        '¡EH! ¡HAY GENTE AQUÍ DENTRO!',
      ),
    () =>
      L(
        'FERMO LÌ! ORA CHIAMO!',
        'STOP RIGHT THERE! I’M CALLING IT IN!',
        '¡QUIETO AHÍ! ¡VOY A DAR EL AVISO!',
      ),
    () => L('LADRI! LADRI!', 'THIEVES! THIEVES!', '¡LADRONES! ¡LADRONES!'),
  ],
  corre: [
    () => L('Di là! Prendeteli!', 'Over there! Get them!', '¡Por allí! ¡A por ellos!'),
    () => L('Non passano di qui!', 'They’re not getting through here!', '¡Por aquí no pasan!'),
    () => L('Chiudete le porte!', 'Shut the doors!', '¡Cerrad las puertas!'),
  ],
  assalto: [
    () =>
      L(
        'Aggirateli! Dall’altra porta!',
        'Flank them! Through the other door!',
        '¡Rodeadlos! ¡Por la otra puerta!',
      ),
    () => L('Copritemi, vado avanti!', 'Cover me, I’m moving up!', '¡Cubridme, avanzo!'),
    () => L('Buttate giù le armi!', 'Drop your weapons!', '¡Tirad las armas!'),
    () => L('Li abbiamo chiusi dentro!', 'We’ve got them boxed in!', '¡Los tenemos encerrados!'),
  ],
  coperto: [
    () => L('Ricarico!', 'Reloading!', '¡Recargo!'),
    () => L('Sono sotto tiro!', 'I’m pinned down!', '¡Me tienen a tiro!'),
    () => L('Giù la testa!', 'Heads down!', '¡Agachad la cabeza!'),
  ],
  sabota: [
    () => L('Fermate quel trapano!', 'Stop that drill!', '¡Parad ese taladro!'),
    () => L('Al trapano ci penso io!', 'I’ve got the drill!', '¡Yo me encargo del taladro!'),
  ],
  ricarica: [
    () => L('Cambio caricatore!', 'Changing mags!', '¡Cambio de cargador!'),
    () => L('Coprimi, ricarico!', 'Cover me, reloading!', '¡Cúbreme, recargo!'),
  ],
  lancia: [
    () => L('Gas! Fateli uscire!', 'Gas! Smoke them out!', '¡Gas! ¡Que salgan!'),
    () => L('Occhio, lancio!', 'Heads up, throwing!', '¡Ojo, lanzo!'),
  ],
  ordina: [
    () =>
      L(
        'Voi due, di là! Muoversi!',
        'You two, that way! Move!',
        '¡Vosotros dos, por allí! ¡Vamos!',
      ),
    () => L('Dietro allo scudo!', 'Get behind the shield!', '¡Detrás del escudo!'),
    () => L('Tutti insieme, adesso!', 'All together, now!', '¡Todos a una, ahora!'),
  ],
  avanza: [
    () => L('State dietro di me!', 'Stay behind me!', '¡Quedaos detrás de mí!'),
    () => L('Un passo alla volta!', 'One step at a time!', '¡Paso a paso!'),
  ],
  pesante: [
    () => L('ADESSO TOCCA A ME.', 'MY TURN NOW.', 'AHORA ME TOCA A MÍ.'),
    () =>
      L('NON CORRETE. TANTO È UGUALE.', 'DON’T RUN. IT WON’T MATTER.', 'NO CORRÁIS. DA LO MISMO.'),
  ],
  scalda: [
    () => L('GIRA… GIRA…', 'SPINNING UP…', 'GIRA… GIRA…'),
    () => L('SALUTATE LA MAMMA!', 'SAY GOODBYE TO YOUR MUM!', '¡DESPEDÍOS DE VUESTRA MADRE!'),
  ],
  stordito: [
    () => L('Lo scudo! È andato!', 'My shield! It’s gone!', '¡El escudo! ¡Se ha roto!'),
    () => L('Non ci vedo niente!', 'I can’t see a thing!', '¡No veo nada!'),
  ],
  scappa: [
    () => L('Indietro! Tutti indietro!', 'Fall back! Everybody back!', '¡Atrás! ¡Todos atrás!'),
    () =>
      L('Non mi pagano abbastanza!', 'They don’t pay me enough!', '¡No me pagan lo suficiente!'),
    () => L('Torniamo con gli altri!', 'We’ll be back with more!', '¡Volveremos con más gente!'),
  ],
  irrompe: [
    () => L('MILIZIA! TUTTI A TERRA!', 'POLICE! EVERYBODY DOWN!', '¡MILICIA! ¡TODOS AL SUELO!'),
    () => L('Dentro! Dentro! Dentro!', 'Go! Go! Go!', '¡Adentro! ¡Adentro! ¡Adentro!'),
    () => L('Via libera, entrate!', 'Clear, move in!', '¡Despejado, entrad!'),
    () => L('Coprite gli angoli!', 'Check your corners!', '¡Cubrid las esquinas!'),
  ],
  corda: [
    () => L('Giù dalle corde!', 'Down the ropes!', '¡Abajo por las cuerdas!'),
    () => L('Sorpresa dal soffitto!', 'Surprise from above!', '¡Sorpresa desde el techo!'),
    () => L('Scendo! Copritemi!', 'Coming down! Cover me!', '¡Bajo! ¡Cubridme!'),
  ],
  noia: [
    () =>
      L('Che freddo, ’sta banca.', 'It’s freezing in this bank.', 'Qué frío hace en este banco.'),
    () => L('Altre quattro ore…', 'Four more hours…', 'Otras cuatro horas…'),
    () => L('Il tè è finito di nuovo.', 'We’re out of tea again.', 'Se ha vuelto a acabar el té.'),
    () =>
      L(
        'Dicono che il samovar vale più di casa mia.',
        'They say that samovar’s worth more than my house.',
        'Dicen que el samovar vale más que mi casa.',
      ),
  ],
  giorno: [
    () =>
      L('Ehi, di lì non si passa.', 'Hey, you can’t go through there.', 'Eh, por ahí no se pasa.'),
    () =>
      L(
        'Gli sportelli sono dall’altra parte.',
        'The counters are the other way.',
        'Las ventanillas están al otro lado.',
      ),
  ],
};
/** quanto è agitata la voce (0–1) */
const HEAT: Record<string, number> = {
  sospetta: 0.3,
  controlla: 0.4,
  chiama: 1,
  corre: 0.9,
  irrompe: 1,
  corda: 0.9,
  assalto: 0.9,
  coperto: 0.8,
  sabota: 1,
  ricarica: 0.8,
  lancia: 0.9,
  ordina: 0.9,
  avanza: 0.8,
  pesante: 1,
  scalda: 1,
  stordito: 0.9,
  scappa: 0.9,
};
const NAME: Record<GuardKind, Line> = {
  vecchio: () => L('GUARDIA ANZIANA', 'OLD GUARD', 'GUARDIA VETERANO'),
  giovane: () => L('GUARDIA', 'GUARD', 'GUARDIA'),
  capo: () => L('CAPOGUARDIA', 'HEAD GUARD', 'JEFE DE GUARDIAS'),
  milite: () => L('MILIZIA', 'POLICE', 'MILICIA'),
  assalto: () => L('SQUADRA D’ASSALTO', 'ASSAULT SQUAD', 'GRUPO DE ASALTO'),
  scudo: () => L('SCUDO', 'SHIELD', 'ESCUDO'),
  tank: () => L('IL TANK', 'THE TANK', 'EL TANQUE'),
};
export const TONE: Record<GuardKind, number> = {
  vecchio: 92,
  giovane: 128,
  capo: 104,
  milite: 112,
  assalto: 84,
  scudo: 96,
  tank: 62,
};
const HEARD = 14;
const HEARD_THROUGH = 6;

export function createGuardTalk(d: {
  isDay: boolean;
  blocked(a: THREE.Vector3, b: THREE.Vector3): boolean;
}) {
  const el = document.getElementById('heist-say')!;
  const was = new Map<string, GuardMode>();
  const next = new Map<string, number>();
  const turn = new Map<string, number>();
  let shown = 0;
  let heat = 0;
  let shout = 0;

  function say(what: string, k: string, kind: GuardKind, at: THREE.Vector3, ear: THREE.Vector3) {
    const now = performance.now();
    const mouth = at.clone().setY(at.y + 1.55);
    const far = mouth.distanceTo(ear);
    if (far > HEARD || (far > HEARD_THROUGH && d.blocked(ear, mouth))) return;
    const lines = SAY[what]!;
    // a turno, partendo da una diversa per ogni guardia
    const n = turn.get(k) ?? Number(k.replace(/\D/g, '') || 0);
    turn.set(k, n + 1);
    const text = lines[n % lines.length]!();
    const h = HEAT[what] ?? 0.1;
    sfx.mumble([mouth.x, mouth.y, mouth.z], TONE[kind], text.length, h);
    // una frase tranquilla non copre un allarme
    if (now < shown && h < heat) return;
    heat = h;
    shown = now + 1600 + text.length * 45;
    el.innerHTML = '<b></b><span></span>';
    el.firstElementChild!.textContent = NAME[kind]();
    el.lastElementChild!.textContent = text;
    el.classList.toggle('hot', h >= 0.7);
    el.classList.remove('hidden');
  }

  return {
    /** a ogni fotogramma, per ogni guardia in piedi */
    hear(k: string, kind: GuardKind, mode: GuardMode, at: THREE.Vector3, ear: THREE.Vector3) {
      const old = was.get(k);
      was.set(k, mode);
      const now = performance.now();
      if (old === undefined) {
        next.set(k, now + 15000 + Math.random() * 30000);
        // chi irrompe lo grida: uno per squadra, non tutti insieme
        if ((mode !== 'entra' && mode !== 'cala') || now < shout) return;
        shout = now + 1800;
        return say(
          mode === 'cala' ? 'corda' : kind === 'tank' ? 'pesante' : 'irrompe',
          k,
          kind,
          at,
          ear,
        );
      }
      const quiet = mode === 'giro' || mode === 'fermo';
      if (old !== mode) {
        if (d.isDay) {
          if (mode === 'sospetta') say('giorno', k, kind, at, ear);
        } else if (quiet && (old === 'sospetta' || old === 'controlla'))
          say('calma', k, kind, at, ear);
        else if (mode === 'spara' || mode === 'fermo') {
          // qui non c'è niente da dire
        } else if (
          mode === 'corre' ||
          mode === 'coperto' ||
          mode === 'avanza' ||
          mode === 'ricarica'
        ) {
          // nella sparatoria si gridano le cose, ma non a ogni passo
          if (now < shout || Math.random() < 0.5) return;
          shout = now + 3500;
          const squad = kind !== 'vecchio' && kind !== 'giovane' && kind !== 'capo';
          const heavy = kind === 'tank' && mode === 'avanza';
          say(heavy ? 'pesante' : mode === 'corre' && squad ? 'assalto' : mode, k, kind, at, ear);
        } else if (SAY[mode]) say(mode, k, kind, at, ear);
      }
      if (!quiet || d.isDay) next.set(k, now + 20000);
      else if (now > (next.get(k) ?? 0)) {
        next.set(k, now + 30000 + Math.random() * 40000);
        say('noia', k, kind, at, ear);
      }
    },
    update() {
      if (shown && performance.now() > shown) {
        shown = 0;
        el.classList.add('hidden');
      }
    },
    dispose() {
      shown = 0;
      was.clear();
      el.classList.add('hidden');
    },
  };
}
