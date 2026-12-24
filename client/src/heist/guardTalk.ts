import * as THREE from 'three';
import { L, type GuardKind, type GuardMode } from '@game/shared';
import { sfx } from '../audio/sfx';

// Le guardie della banca parlano: un borbottio nella stanza e la frase scritta in basso. Serve a chi gioca di nascosto:
// si capisce che una ha sentito qualcosa, che ci ripensa, o che sta per chiamare. Il modo di ogni guardia lo decide il
// server (server/src/heist.ts); qui si sceglie solo cosa dice quando cambia.

type Line = () => string;
const SAY: Record<string, Line[]> = {
  sospetta: [
    () => L('Chi c’è?', 'Who’s there?'),
    () => L('Mi pareva di aver visto qualcuno…', 'I could swear I saw someone…'),
    () => L('Petru, sei tu?', 'Petru, is that you?'),
    () => L('Boh. Quell’ombra prima non c’era.', 'Huh. That shadow wasn’t there before.'),
  ],
  controlla: [
    () => L('Cos’è stato?', 'What was that?'),
    () => L('Ho sentito un rumore. Vado a vedere.', 'I heard something. Going to check.'),
    () => L('Ancora i topi?', 'Rats again?'),
  ],
  calma: [
    () => L('Niente. Sarà il termosifone.', 'Nothing. Must be the radiator.'),
    () => L('Sto diventando vecchio.', 'I’m getting old.'),
    () => L('Era il gatto della direttrice.', 'It was the manager’s cat.'),
  ],
  chiama: [
    () => L('EHI! C’È GENTE QUI DENTRO!', 'HEY! THERE’S SOMEONE IN HERE!'),
    () => L('FERMO LÌ! ORA CHIAMO!', 'STOP RIGHT THERE! I’M CALLING IT IN!'),
    () => L('LADRI! LADRI!', 'THIEVES! THIEVES!'),
  ],
  mani: [
    () => L('Calma, calma! Non sparare!', 'Easy, easy! Don’t shoot!'),
    () => L('Mi pagano pure in ritardo…', 'They don’t even pay me on time…'),
    () => L('Ho moglie e tre maiali!', 'I’ve got a wife and three pigs!'),
  ],
  corre: [
    () => L('Di là! Prendeteli!', 'Over there! Get them!'),
    () => L('Non passano di qui!', 'They’re not getting through here!'),
    () => L('Chiudete le porte!', 'Shut the doors!'),
  ],
  assalto: [
    () => L('Aggirateli! Dall’altra porta!', 'Flank them! Through the other door!'),
    () => L('Copritemi, vado avanti!', 'Cover me, I’m moving up!'),
    () => L('Buttate giù le armi!', 'Drop your weapons!'),
    () => L('Li abbiamo chiusi dentro!', 'We’ve got them boxed in!'),
  ],
  coperto: [
    () => L('Ricarico!', 'Reloading!'),
    () => L('Sono sotto tiro!', 'I’m pinned down!'),
    () => L('Giù la testa!', 'Heads down!'),
  ],
  sabota: [
    () => L('Fermate quel trapano!', 'Stop that drill!'),
    () => L('Al trapano ci penso io!', 'I’ve got the drill!'),
  ],
  noia: [
    () => L('Che freddo, ’sta banca.', 'It’s freezing in this bank.'),
    () => L('Altre quattro ore…', 'Four more hours…'),
    () => L('Il tè è finito di nuovo.', 'We’re out of tea again.'),
    () =>
      L(
        'Dicono che il samovar vale più di casa mia.',
        'They say that samovar’s worth more than my house.',
      ),
  ],
  giorno: [
    () => L('Ehi, di lì non si passa.', 'Hey, you can’t go through there.'),
    () => L('Gli sportelli sono dall’altra parte.', 'The counters are the other way.'),
  ],
};
/** quanto è agitata la voce (0–1) */
const HEAT: Record<string, number> = {
  sospetta: 0.3,
  controlla: 0.4,
  chiama: 1,
  mani: 0.7,
  corre: 0.9,
  assalto: 0.9,
  coperto: 0.8,
  sabota: 1,
};
const NAME: Record<GuardKind, Line> = {
  vecchio: () => L('GUARDIA ANZIANA', 'OLD GUARD'),
  giovane: () => L('GUARDIA', 'GUARD'),
  capo: () => L('CAPOGUARDIA', 'HEAD GUARD'),
  milite: () => L('MILIZIA', 'MILITIA'),
  assalto: () => L('SQUADRA D’ASSALTO', 'ASSAULT SQUAD'),
};
const TONE: Record<GuardKind, number> = {
  vecchio: 92,
  giovane: 128,
  capo: 104,
  milite: 112,
  assalto: 84,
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
      if (old === undefined) return void next.set(k, now + 15000 + Math.random() * 30000);
      const quiet = mode === 'giro' || mode === 'fermo';
      if (old !== mode) {
        if (d.isDay) {
          if (mode === 'sospetta') say('giorno', k, kind, at, ear);
        } else if (quiet && (old === 'sospetta' || old === 'controlla'))
          say('calma', k, kind, at, ear);
        else if (mode === 'corre' || mode === 'coperto') {
          // nella sparatoria si gridano le cose, ma non a ogni passo
          if (now < shout || Math.random() < 0.5) return;
          shout = now + 3500;
          const squad = kind === 'milite' || kind === 'assalto';
          say(mode === 'corre' && squad ? 'assalto' : mode, k, kind, at, ear);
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
