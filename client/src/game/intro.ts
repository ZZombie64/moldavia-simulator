import * as THREE from 'three';
import { GARAGE_DOOR, L, quotaDue, quotaOf, type LobbyState } from '@game/shared';
import { sfx } from '../audio/sfx';
import { GARAGES, SPOT } from '../world/garage/layout';

// La mini scena d'inizio [chiesta da Phil, 31 dicembre; testi e inquadrature: proposta]: lo Zio Tolea spiega la quota
// (shared/src/quota.ts). La vede chi entra in una banda che non ha ancora cominciato la prima settimana; ognuno per conto suo,
// e si salta con un tasto. La telecamera si muove e basta: il mondo intanto va avanti.

interface Shot {
  secs: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  look: THREE.Vector3;
  /** dove guarda alla fine, se si gira */
  then?: THREE.Vector3;
  text: string;
  /** chi parla; niente: la voce fuori campo */
  who?: boolean;
  sound?(): void;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function shots(lobby: LobbyState): Shot[] {
  const { gang, players } = lobby;
  const due = quotaDue(quotaOf(gang), players.length);
  const { yaw } = GARAGES[gang.garage ?? 2];
  const { tolea, shop, quota, boardCenter } = SPOT;
  // davanti al bancone: da lui verso chi compra
  const out = shop.clone().sub(tolea).setY(0).normalize();
  const side = v(-out.z, 0, out.x);
  const face = tolea.clone().setY(1.25);
  const by = (far: number, along: number, y: number) =>
    tolea.clone().addScaledVector(out, far).addScaledVector(side, along).setY(y);
  const wall = v(Math.cos(yaw.quota), 0, -Math.sin(yaw.quota));
  const sheet = (far: number, y: number) =>
    quota
      .clone()
      .addScaledVector(wall, far)
      .setY(quota.y + y);
  const door = v(GARAGE_DOOR.x, 1.4, GARAGE_DOOR.z);
  const talk = [
    {
      secs: 5.5,
      from: by(2.1, 0.7, 1.55),
      to: by(1.7, 0.45, 1.45),
      look: face,
      who: true,
      text: L(
        `«Ogni sette notti mi portate la quota. Questa settimana sono ${due} lei.»`,
        `“Every seven nights you bring me the quota. This week it’s ${due} lei.”`,
        `«Cada siete noches me traéis la cuota. Esta semana son ${due} lei.»`,
      ),
    },
    {
      secs: 5,
      from: sheet(0.9, 0.04),
      to: sheet(0.55, -0.02),
      look: quota.clone(),
      who: true,
      text: L(
        '«È tutto scritto qui. Cresce ogni settimana, come i miei nipoti.»',
        '“It’s all written here. It grows every week, like my grandchildren.”',
        '«Está todo escrito aquí. Crece cada semana, como mis nietos.»',
      ),
      sound: () => sfx.place(quota.toArray()),
    },
    {
      secs: 6,
      from: by(1.55, -0.5, 1.35),
      to: by(1.3, -0.35, 1.35),
      look: face,
      who: true,
      text: L(
        '«Se ne saltate una, vi avviso. Se ne saltate due, la banda non c’è più.»',
        '“Miss one and I give you a warning. Miss two and there is no more gang.”',
        '«Si falláis una, os aviso. Si falláis dos, se acabó la banda.»',
      ),
    },
    {
      secs: 4.5,
      from: boardCenter.clone().add(v(2.3, 0.15, 0.7)),
      to: boardCenter.clone().add(v(1.7, 0.05, 0.3)),
      look: boardCenter.clone(),
      who: true,
      text: L(
        '«La lavagna è là. Stanotte si lavora.»',
        '“The blackboard’s over there. Tonight you work.”',
        '«La pizarra está ahí. Esta noche se trabaja.»',
      ),
    },
  ] satisfies Shot[];
  // una banda che c'era già conosce il garage: solo la novità
  if (gang.nights > 0)
    return [
      {
        secs: 4,
        from: by(2.6, 0.2, 1.6),
        to: by(2.2, 0.6, 1.55),
        look: face,
        who: true,
        text: L(
          '«Ragazzi, da oggi si cambia. Gli amici si vedono coi conti in ordine.»',
          '“Kids, things change today. Good friends keep good accounts.”',
          '«Chavales, desde hoy cambia la cosa. Cuentas claras, amigos de verdad.»',
        ),
      },
      ...talk,
    ];
  return [
    {
      secs: 5.5,
      from: door.clone().add(v(26, 17, 34)),
      to: door.clone().add(v(12, 9, 24)),
      look: door.clone().add(v(4, 5, 0)),
      then: door,
      text: L(
        'Chișinău, 1996. Il lavoro non c’è, la luce va e viene.',
        'Chișinău, 1996. There’s no work, and the power comes and goes.',
        'Chișinău, 1996. No hay trabajo, y la luz va y viene.',
      ),
      sound: () => sfx.beep(),
    },
    {
      secs: 5,
      from: door.clone().add(v(1.4, 0.4, 8)),
      to: door.clone().add(v(0.3, 0.1, 1.6)),
      look: door.clone().add(v(0, -0.1, -5)),
      text: L(
        'Però c’è un garage, una macchina che parte quasi sempre, e lo Zio Tolea.',
        'But there’s a garage, a car that nearly always starts, and Uncle Tolea.',
        'Pero hay un garaje, un coche que arranca casi siempre, y el tío Tolea.',
      ),
    },
    {
      secs: 4.5,
      from: by(2.45, 0.2, 1.6),
      to: by(2.2, 0.6, 1.55),
      look: face,
      who: true,
      text: L(
        '«Il posto ve lo do io. La roba la compro io. Ma niente è gratis.»',
        '“I give you the place. I buy the stuff. But nothing is free.”',
        '«El sitio os lo doy yo. El botín lo compro yo. Pero nada es gratis.»',
      ),
    },
    ...talk,
  ];
}

/** done: si torna a giocare */
export function createIntro(camera: THREE.PerspectiveCamera, done: () => void) {
  const box = document.getElementById('intro')!;
  const line = box.querySelector('p')!;
  let list: Shot[] = [];
  let i = 0;
  let t = 0;
  const at = new THREE.Vector3();
  const show = () => {
    const s = list[i]!;
    line.textContent = s.text;
    line.classList.toggle('voice', !s.who);
    s.sound?.();
  };
  const stop = () => {
    if (!list.length) return false;
    list = [];
    box.classList.add('hidden');
    document.body.classList.remove('intro');
    return true;
  };
  const skip = (e: Event) => {
    if (!list.length) return;
    // Esc libera il mouse: ci pensa la pausa (main.ts)
    if (e instanceof KeyboardEvent && !['Space', 'Enter', 'KeyE'].includes(e.code)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    stop();
    done();
  };
  addEventListener('keydown', skip, true);
  return {
    get on() {
      return list.length > 0;
    },
    start(lobby: LobbyState) {
      list = shots(lobby);
      i = t = 0;
      box.classList.remove('hidden');
      document.body.classList.add('intro');
      show();
    },
    /** interrotta: si è aperta una schermata, o è cominciata la notte */
    stop,
    /** dopo il gioco, che ha già messo la telecamera negli occhi del giocatore */
    update(dt: number) {
      if (!list.length) return;
      t += dt;
      if (t >= list[i]!.secs) {
        t = 0;
        if (++i >= list.length) {
          stop();
          done();
          return;
        }
        show();
      }
      const s = list[i]!;
      const k = t / s.secs;
      const soft = k * k * (3 - 2 * k);
      camera.position.lerpVectors(s.from, s.to, soft);
      camera.lookAt(s.then ? at.lerpVectors(s.look, s.then, soft) : s.look);
    },
  };
}
