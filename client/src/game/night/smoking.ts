import * as THREE from 'three';
import type { PlayerState } from '@game/shared';
import { assetMesh } from '../../assets';
import { sfx } from '../../audio/sfx';
import type { Player } from '../../characters/player';
import type { createRemotePlayers } from '../../characters/remotePlayers';
import type { GunFx } from '../../combat/gunfx';
import type { GangCar } from '../../vehicles/car';

/** Le sigarette: una dura un minuto, si accorcia, e chi fuma ogni tanto butta fuori il fumo (tutti lo vedono). */
export function createSmoking(n: {
  selfId: string;
  camera: THREE.Camera;
  player: Player;
  gunfx: GunFx;
  car: GangCar;
  remotes: ReturnType<typeof createRemotePlayers>;
  others(): PlayerState[];
  down(): boolean;
  /** preso, o chiuso nell'armadio: si butta */
  out(): boolean;
  /** accesa, ma non la si vede davanti agli occhi */
  covered(): boolean;
}) {
  const { selfId, camera, player, gunfx, car, remotes } = n;
  const SMOKE_TIME = 60;
  const cig = assetMesh('sigaretta', { fine: true });
  // all'angolo della bocca: spunta in basso, anche in macchina e con l'arma in mano
  cig.group.position.set(0.022, -0.132, -0.15);
  cig.group.rotation.set(0.14, -0.1, 0);
  cig.group.visible = false;
  camera.add(cig.group);
  let smokeLeft = 0;
  let drag = 0;
  /** prossima boccata di ognuno (id → secondi) */
  const puffIn = new Map<string, number>();
  const light = (on: boolean) => {
    if (on === smokeLeft > 0) return;
    smokeLeft = on ? SMOKE_TIME : 0;
    cig.group.visible = on;
    drag = 1.2;
    if (on) sfx.lighter();
  };
  const exhale = (at: THREE.Vector3, yaw: number, pitch = 0) => {
    const dir = new THREE.Vector3(
      -Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    );
    // un soffio lungo: parte stretto, si ferma a un metro e resta lì a sfilacciarsi
    for (let i = 0; i < 6; i++)
      gunfx.smoke.puff(at.clone().addScaledVector(dir, 0.08 + i * 0.05), {
        from: 0.05,
        to: 0.32 + i * 0.06,
        life: 1.8 + i * 0.35,
        vel: dir
          .clone()
          .multiplyScalar(1.7 - i * 0.2)
          .add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 0.2,
              (Math.random() - 0.3) * 0.15,
              (Math.random() - 0.5) * 0.2,
            ),
          ),
        thick: 0.34,
        drag: 2.2,
        lift: 0.07,
      });
  };
  /** ogni fotogramma, in tutti gli stati: la mia si consuma, e chiunque fumi ogni tanto butta fuori il fumo */
  const updateSmokes = (dt: number) => {
    drag = Math.max(0, drag - dt);
    if (smokeLeft > 0) {
      smokeLeft -= dt;
      // si accorcia fumandola
      cig.group.scale.set(0.8, 0.8, 0.8 * (0.55 + 0.45 * (smokeLeft / SMOKE_TIME)));
      cig.tags['brace']!.scale.setScalar(drag > 0 ? 1.5 : 1);
      cig.group.visible = !n.covered();
      if (smokeLeft <= 0 || n.out()) light(false);
    }
    const who: { id: string; at: () => THREE.Vector3 | null; yaw: number; pitch?: number }[] = [];
    if (smokeLeft > 0 && !n.down())
      who.push({
        id: selfId,
        at: () => camera.position.clone().setY(camera.position.y - 0.12),
        yaw: player.yaw,
        pitch: player.pitch,
      });
    for (const p of n.others()) {
      if (!p.smoke || p.id === selfId || p.arrested || p.down || p.hidden) continue;
      const seat = car.seatOf(p.id);
      who.push({
        id: p.id,
        at: () => (seat >= 0 ? car.mouth(seat) : remotes.mouth(p.id)),
        yaw: seat >= 0 ? car.yaw - Math.PI / 2 : p.yaw,
      });
    }
    for (const w of who) {
      const left = (puffIn.get(w.id) ?? 1.4) - dt;
      puffIn.set(w.id, left > 0 ? left : 4 + Math.random() * 2.5);
      if (left > 0) continue;
      if (w.id === selfId) drag = 0.5;
      // dentro la macchina il fumo resta nell'abitacolo: lì è la nebbia (car.smoke), non gli sbuffi
      const inCar = car.seatOf(w.id) >= 0;
      const at = inCar && player.riding ? null : w.at();
      if (at) exhale(at, w.yaw, w.pitch);
    }
    for (const id of puffIn.keys()) if (!who.some((w) => w.id === id)) puffIn.delete(id);
  };
  return {
    get lit() {
      return smokeLeft > 0;
    },
    light,
    update: updateSmokes,
    dispose: () => camera.remove(cig.group),
  };
}
