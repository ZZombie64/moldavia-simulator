import * as THREE from 'three';
import { L, mulberry32 } from '@game/shared';
import { assetMesh } from '../../assets';
import { sfx } from '../../audio/sfx';
import { perks } from '../../market/perks';
import { toast } from '../../ui/screens';
import { ease, type Animate } from './live';

/** il quadro con la sua applique: E cambia la stampa, che resta un po' a dondolare sul chiodo */
export const picture: Animate = ({ group }) => {
  const nail = new THREE.Group();
  nail.position.y = 1.86;
  const prints = ['paesaggio', 'natura-morta', 'ritratto'].map((variant) => {
    const { group: g } = assetMesh('quadro', { variant, rnd: mulberry32(1996) });
    g.position.y = -nail.position.y;
    nail.add(g);
    return g;
  });
  group.add(nail);
  let swing = 0;
  return {
    look: [0.05, 1.62, 0],
    prompt: () => L('E · cambia quadro', 'E · change the picture', 'E · cambia el cuadro'),
    update(t, dt, n) {
      swing = Math.max(0, swing - dt / 2.5);
      nail.rotation.x = Math.sin(t * 9) * 0.09 * swing * swing;
      prints.forEach((p, i) => (p.visible = i === n));
    },
    used(p) {
      swing = 1;
      sfx.place(p);
    },
  };
};

/** il ventilatore: piano, forte, spento. Rallenta e riparte come uno vero */
export const fan: Animate = ({ tags }) => {
  const [head, blades] = [tags['testa']!, tags['pale']!];
  // le pale stanno sulla testa: girano di qua e di là con lei
  blades.position.sub(head.position);
  head.add(blades);
  let speed = 0;
  let sweep = 0;
  return {
    look: [0.1, 1.13, 0],
    prompt: (n) =>
      n === 2
        ? L('E · accendi il ventilatore', 'E · turn on the fan', 'E · enciende el ventilador')
        : n === 1
          ? L('E · spegni il ventilatore', 'E · turn off the fan', 'E · apaga el ventilador')
          : L('E · ventilatore più forte', 'E · fan up a notch', 'E · ventilador más fuerte'),
    update(_, dt, n) {
      const want = [9, 23, 0][n] ?? 0;
      speed += (want - speed) * Math.min(1, dt * (want > speed ? 1.6 : 0.7));
      if (speed < 0.05 && !want) speed = 0;
      blades.rotation.x = (blades.rotation.x + speed * dt) % (Math.PI * 2);
      sweep += dt * 0.55 * Math.min(1, speed / 9);
      head.rotation.y = Math.sin(sweep) * 0.6;
    },
    used: () => sfx.pickClick(),
  };
};

/** quanto dura un bicchierino (s), e dopo quanti gira la testa se si va di fretta */
const POUR = 3.2;
const ENOUGH = 3;
/** il mobile bar: la bottiglia si alza, versa, e chi ha chiesto beve */
export const bar: Animate = ({ group }) => {
  const make = (variant: string) => {
    const { group: g } = assetMesh('cognac-garage', { variant });
    group.add(g);
    return g;
  };
  const [bottle, glass, drink] = [make('bottiglia'), make('bicchierino'), make('liquore')];
  const FLAP = 0.672;
  const [bx, gx, gz] = [0.42, 0.5, 0.06];
  glass.position.set(gx, FLAP, gz);
  drink.position.set(gx, FLAP, gz);
  let left = 0;
  let count = 0;
  let sober = 0;
  return {
    look: [0.4, 0.85, 0],
    prompt: () =>
      left > 0
        ? L('Un momento…', 'One moment…', 'Un momento…')
        : L('E · versati un cognac', 'E · pour yourself a brandy', 'E · sírvete un coñac'),
    update(_, dt) {
      left = Math.max(0, left - dt);
      sober = Math.max(0, sober - dt);
      if (!sober) count = 0;
      const t = POUR - left;
      const lift = left > 0 ? ease(Math.min(t / 0.45, (1.9 - t) / 0.4)) : 0;
      // il collo finisce sopra il bicchierino, la bottiglia si piega verso di lui
      bottle.position.set(bx + (gx - bx) * lift, FLAP + 0.14 * lift, -0.12 - 0.08 * lift);
      bottle.rotation.x = 1.75 * lift;
      const full = left > 0 ? Math.min(1, Math.max(0, (t - 0.55) / 0.9)) : 0;
      const gone = left > 0 ? 1 - Math.min(1, Math.max(0, (t - 2.1) / 0.5)) : 0;
      const level = full * gone;
      drink.visible = level > 0.02;
      drink.scale.y = Math.max(0.02, level);
      // si alza per il brindisi
      const up = left > 0 ? ease(Math.min((t - 1.8) / 0.35, (POUR - t) / 0.4)) : 0;
      for (const g of [glass, drink]) {
        g.position.set(gx + 0.05 * up, FLAP + 0.17 * up, gz);
        g.rotation.z = -0.5 * up * (1 - gone);
      }
    },
    used(p) {
      if (left > 0) return;
      left = POUR;
      sfx.pour(p);
    },
    mine() {
      if (left > 0) return;
      sober = 90;
      if (++count < ENOUGH)
        return toast(
          L(
            'Noroc! Cognac di Chișinău, scalda fino ai piedi.',
            'Noroc! Chișinău brandy, warms you down to your toes.',
            '¡Noroc! Coñac de Chișinău, calienta hasta los pies.',
          ),
        );
      count = 0;
      perks.tipsy(25);
      toast(
        L(
          'Il terzo di fila. La stanza comincia a girare.',
          'Third one in a row. The room starts to spin.',
          'El tercero seguido. La habitación empieza a dar vueltas.',
        ),
      );
    },
  };
};
