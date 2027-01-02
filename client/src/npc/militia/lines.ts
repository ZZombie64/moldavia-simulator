import { type NpcState, tl } from '@game/shared';

/** cosa gridano: quando vedono qualcuno, quando lo perdono, appena arrivati, a terra, al collega */
export const LINES: Partial<Record<NpcState['mode'] | 'lost' | 'partner' | 'doubt', string[]>> = tl(
  {
    doubt: [
      'Chi è là?',
      'Ehi, tu! Vieni alla luce.',
      'C’è qualcuno?',
      'Ho visto muoversi qualcosa.',
    ],
    chase: [
      'Stoj! Milizia!',
      'Fermo! Mani in alto!',
      'Eccolo! Prendetelo!',
      'Fermati o è peggio per te!',
    ],
    lost: ['Dov’è finito?', 'Era qui un attimo fa…', 'Sarà salito per le scale. Controlla.'],
    arrive: [
      'Chi ha chiamato? Milizia!',
      'Allora, chi fa casino a quest’ora?',
      'Tu di là, io di qua.',
    ],
    down: ['Ahi! La mia schiena…', 'Maledetti!'],
    leave: ['Niente. Torniamo in macchina.', 'Qui non c’è nessuno. Andiamo.'],
  },
  {
    doubt: [
      'Who’s there?',
      'Hey, you! Step into the light.',
      'Anybody there?',
      'I saw something move.',
    ],
    chase: [
      'Stoj! Police!',
      'Freeze! Hands up!',
      'There he is! Get him!',
      'Stop or it’ll be worse for you!',
    ],
    lost: ['Where did he go?', 'He was here a second ago…', 'Must have gone up the stairs. Check.'],
    arrive: [
      'Who called? Police!',
      'So, who’s making a racket at this hour?',
      'You go that way, I’ll go this way.',
    ],
    down: ['Ow! My back…', 'Damn them!'],
    leave: ['Nothing. Back to the car.', 'Nobody here. Let’s go.'],
  },
  {
    doubt: [
      '¿Quién anda ahí?',
      '¡Eh, tú! Ven a la luz.',
      '¿Hay alguien?',
      'He visto moverse algo.',
    ],
    chase: [
      '¡Stoj! ¡Milicia!',
      '¡Quieto! ¡Manos arriba!',
      '¡Ahí está! ¡Cogedlo!',
      '¡Párate o será peor para ti!',
    ],
    lost: [
      '¿Dónde se ha metido?',
      'Estaba aquí hace un momento…',
      'Habrá subido por la escalera. Mira a ver.',
    ],
    arrive: [
      '¿Quién ha llamado? ¡Milicia!',
      'A ver, ¿quién arma jaleo a estas horas?',
      'Tú por allí, yo por aquí.',
    ],
    down: ['¡Ay! Mi espalda…', '¡Malditos!'],
    leave: ['Nada. Volvamos al coche.', 'Aquí no hay nadie. Vámonos.'],
  },
);

export const pickLine = (k: keyof typeof LINES) => {
  const l = LINES[k]!;
  return l[Math.floor(Math.random() * l.length)]!;
};
