import * as THREE from 'three';
import { SHADED_LAMPS, clayShared } from './clay';
import type { PointLight } from './lights';
import { quality, within } from './quality';

// Le ombre. Mappe di profondità, disegnate con gli stessi materiali di plastilina (uPass: solo la sagoma, senza
// bitorzoli; vetri e cose accese non fanno ombra):
// - il sole o la luna, attorno a chi guarda, venti volte al secondo;
// - lo stesso, largo tre volte tanto e più grosso, ogni tanto: prima oltre i 50 metri le ombre finivano, e guidando si
//   vedevano spuntare;
// - i mezzi attorno a quello più vicino, con una mappa piccola e fitta a ogni fotogramma: nella grande restavano indietro
//   di un metro e mezzo, e la macchina in corsa si faceva ombra da sola. Chi sta qui non sta nella grande; chi si muove
//   non sta nemmeno nelle lampade, che si rifanno ancora più di rado (sotto ha comunque la sua chiazza, clay.ts, belly);
// - la torcia, che parte dalla mano e non dall'occhio, se no le sue ombre non si vedrebbero mai. Quando è spenta la
//   mappa passa al faro (o alla torcia di un altro) più vicino: così i fari non attraversano i palazzi;
// - le lampade ferme più vicine, sei facce per una in un foglio solo. La città è a blocchi grandi e ogni faccia costa
//   come mezza scena: si rifanno poche alla volta, spesso quelle che si guardano e di rado le altre.
// Prima non c'era niente di tutto questo e la luce passava attraverso muri e pavimenti.

/** metri coperti dall'ombra del sole, dal centro al bordo */
const SUN_HALF = 36;
const SUN_DEEP = 220;
/** e quella lontana: metri, punti per lato, ogni quanto, e dopo quanti metri fatti */
const FAR = { half: 130, deep: 420, map: 1024, every: 1.5, move: 14 };
/** lato di una faccia delle lampade, in punti */
const FACE = 256;
/** ogni quanto si rifà l'ombra del sole */
const SUN_EVERY = 1 / 20;
/** ogni quanto si rifà la faccia di una lampada: verso chi guarda o verso terra, e le altre */
const FACE_NEAR = 1 / 12;
const FACE_FAR = 0.8;
/** quanto ci mette una lampada nuova a prendere la sua ombra */
const FADE = 0.25;
/** la mappa dei mezzi: metri dal centro al bordo, e punti per lato */
const CAR_HALF = 9;
const CAR_MAP = 1024;
/** quanto resta «in moto» un mezzo appena fermato (s): se si rifacesse subito, l'ombra dei lampioni andrebbe e verrebbe */
const REST_AFTER = 0.6;

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
/** dove guarda ogni faccia e dov'è il suo alto: gli stessi che rifà lo shader (clay.ts, lampShade) */
const FACES: [dir: THREE.Vector3, up: THREE.Vector3][] = [
  [X, Y],
  [X.clone().negate(), Y],
  [Y, Z],
  [Y.clone().negate(), Z],
  [Z, Y],
  [Z.clone().negate(), Y],
];

function depthTarget(renderer: THREE.WebGLRenderer, w: number, h: number) {
  const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  // confronto fatto dalla scheda video, già ammorbidito fra quattro punti
  depth.compareFunction = THREE.LessEqualCompare;
  depth.minFilter = depth.magFilter = THREE.LinearFilter;
  const target = new THREE.WebGLRenderTarget(w, h, {
    depthTexture: depth,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
  // subito sulla scheda video: chi disegna la legge anche prima che ci sia un'ombra dentro (la torcia spenta)
  renderer.initRenderTarget(target);
  return target;
}

interface Slot {
  light: PointLight | null;
  pos: THREE.Vector3;
  /** quando si è disegnata ogni faccia (-1: mai) */
  at: number[];
  fade: number;
}

export function createShadows(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  /** i gruppi pieni di cose sparse: la scena e i passanti */
  let roots: THREE.Object3D[] = [scene];
  const u = clayShared;
  let sun: THREE.WebGLRenderTarget | null = null;
  let torch: THREE.WebGLRenderTarget | null = null;
  let lamps: THREE.WebGLRenderTarget | null = null;
  const sunCam = new THREE.OrthographicCamera(
    -SUN_HALF,
    SUN_HALF,
    SUN_HALF,
    -SUN_HALF,
    0,
    SUN_DEEP,
  );
  const carCam = new THREE.OrthographicCamera(-CAR_HALF, CAR_HALF, CAR_HALF, -CAR_HALF, 0, 60);
  let cars: THREE.WebGLRenderTarget | null = null;
  /** i mezzi (userData.vehicle): dov'erano, e da quanto non si muovono */
  const seen = new WeakMap<THREE.Object3D, { at: THREE.Vector3; still: number }>();
  /** quelli nella mappa piccola adesso, e quelli in moto */
  let own: THREE.Object3D[] = [];
  let moving: THREE.Object3D[] = [];
  const torchCam = new THREE.PerspectiveCamera(60, 1, 0.35, 20);
  // un filo più larga di 90°: il bordo sfumato non cerca punti fuori dalla faccia
  const faceCam = new THREE.PerspectiveCamera(
    THREE.MathUtils.radToDeg(2 * Math.atan(1 / 0.97)),
    1,
    0.3,
    20,
  );
  const slots: Slot[] = Array.from({ length: SHADED_LAMPS }, () => ({
    light: null,
    pos: new THREE.Vector3(),
    at: [-1, -1, -1, -1, -1, -1],
    fade: 0,
  }));
  /** da quanti fotogrammi una luce sta ferma: quelle che si muovono, e i lampi, non hanno ombra */
  const still = new WeakMap<PointLight, { x: number; y: number; z: number; n: number }>();
  let far: THREE.WebGLRenderTarget | null = null;
  const farCam = new THREE.OrthographicCamera(
    -FAR.half,
    FAR.half,
    FAR.half,
    -FAR.half,
    0,
    FAR.deep,
  );
  let farAt = -1;
  const farFrom = new THREE.Vector3();
  let clock = 0;
  let sunAt = -1;
  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const snap = new THREE.Vector3();
  const rot = new THREE.Matrix4();
  const back = new THREE.Matrix4();
  const toUv = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const ORIGIN = new THREE.Vector3();

  /** le mappe secondo la grafica scelta: quelle che non servono non occupano memoria */
  const fit = () => {
    const q = quality();
    if ((sun?.width ?? 0) !== q.sunMap) {
      sun?.dispose();
      sun = q.sunMap ? depthTarget(renderer, q.sunMap, q.sunMap) : null;
      sunAt = farAt = -1;
      if (!!far !== !!sun) {
        far?.dispose();
        far = sun ? depthTarget(renderer, FAR.map, FAR.map) : null;
      }
    }
    if (!!cars !== !!q.sunMap) {
      cars?.dispose();
      cars = q.sunMap ? depthTarget(renderer, CAR_MAP, CAR_MAP) : null;
    }
    if (!!torch !== q.torchShade) {
      torch?.dispose();
      torch = q.torchShade ? depthTarget(renderer, 512, 512) : null;
    }
    if (!!lamps !== q.lampShades > 0) {
      lamps?.dispose();
      lamps = q.lampShades ? depthTarget(renderer, FACE * 6, FACE * SHADED_LAMPS) : null;
      if (lamps) lamps.scissorTest = true;
      for (const s of slots) s.light = null;
    }
  };

  /** solo le cose che stanno entro la portata della luce: scorrerle tutte costava più che disegnarle */
  const draw = (
    target: THREE.WebGLRenderTarget,
    camera: THREE.Camera,
    at: THREE.Vector3,
    reach: number,
    skip: THREE.Object3D[] = [],
  ) => {
    const whole = within(roots, at, reach, skip);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    whole();
  };

  /** i mezzi che si vedono: quali stanno nella mappa piccola (attorno al più vicino) e quali si muovono */
  const watch = (cam: THREE.Vector3, dt: number) => {
    const all = roots.flatMap((r) => r.children).filter((o) => o.userData.vehicle && o.visible);
    moving = all.filter((o) => {
      const s = seen.get(o);
      if (!s) {
        seen.set(o, { at: o.position.clone(), still: REST_AFTER });
        return false;
      }
      s.still = s.at.distanceTo(o.position) > dt * 0.3 ? 0 : s.still + dt;
      s.at.copy(o.position);
      return s.still < REST_AFTER;
    });
    const first = all.sort((a, b) => a.position.distanceTo(cam) - b.position.distanceTo(cam))[0];
    const now =
      cars && first && first.position.distanceTo(cam) < SUN_HALF
        ? all.filter((o) => o.position.distanceTo(first.position) < CAR_HALF - 3.4)
        : [];
    // cambiati: la mappa grande va rifatta subito, se no uno ha due ombre o nessuna
    if (now.length !== own.length || now.some((o) => !own.includes(o))) sunAt = -1;
    own = now;
  };
  const drawCars = () => {
    dir.copy(u.uMoonDir.value).multiplyScalar(60).round().normalize();
    rot.lookAt(dir, ORIGIN, Y);
    carCam.position.copy(own[0]!.position).addScaledVector(dir, 40);
    carCam.quaternion.setFromRotationMatrix(rot);
    carCam.updateMatrixWorld();
    const all = scene.children;
    scene.children = own;
    renderer.setRenderTarget(cars);
    renderer.render(scene, carCam);
    scene.children = all;
    u.uCarMatrix.value
      .copy(toUv)
      .multiply(carCam.projectionMatrix)
      .multiply(carCam.matrixWorldInverse);
  };

  const drawSun = (at: THREE.Vector3, look: THREE.Vector3) => {
    // direzione a scatti: l'ombra gira un poco ogni tanto, invece di tremolare sempre
    dir.copy(u.uMoonDir.value).multiplyScalar(60).round().normalize();
    // più davanti che dietro a chi guarda
    v.copy(look)
      .setY(0)
      .normalize()
      .multiplyScalar(SUN_HALF * 0.5)
      .add(at);
    // il centro cade sempre su un punto intero della mappa: camminando i bordi non friggono
    rot.lookAt(dir, ORIGIN, Y);
    back.copy(rot).invert();
    const texel = (2 * SUN_HALF) / sun!.width;
    snap.copy(v).applyMatrix4(back);
    snap.x = Math.round(snap.x / texel) * texel;
    snap.y = Math.round(snap.y / texel) * texel;
    snap.applyMatrix4(rot);
    sunCam.position.copy(snap).addScaledVector(dir, SUN_DEEP * 0.6);
    sunCam.quaternion.setFromRotationMatrix(rot);
    sunCam.updateMatrixWorld();
    draw(sun!, sunCam, snap, SUN_HALF * 1.5, own);
    u.uSunMatrix.value
      .copy(toUv)
      .multiply(sunCam.projectionMatrix)
      .multiply(sunCam.matrixWorldInverse);
  };

  const drawFar = (at: THREE.Vector3, look: THREE.Vector3) => {
    dir.copy(u.uMoonDir.value).multiplyScalar(60).round().normalize();
    farAt = clock;
    farFrom.copy(at);
    v.copy(look).setY(0).normalize().multiplyScalar(45).add(at).setY(0);
    rot.lookAt(dir, ORIGIN, Y);
    farCam.position.copy(v).addScaledVector(dir, FAR.deep * 0.55);
    farCam.quaternion.setFromRotationMatrix(rot);
    farCam.updateMatrixWorld();
    draw(far!, farCam, v, FAR.half * 1.4, moving);
    u.uFarMatrix.value
      .copy(toUv)
      .multiply(farCam.projectionMatrix)
      .multiply(farCam.matrixWorldInverse);
  };

  /** la torcia in mano, o il faro che prende il suo posto */
  const drawTorch = (beam: PointLight | null) => {
    const from = beam?.pos ?? u.uSpotPos.value;
    const to = beam?.dir ?? u.uSpotDir.value;
    const half = Math.acos(beam?.cone ?? u.uSpotCos.value.y);
    torchCam.fov = THREE.MathUtils.radToDeg(half * 2) + 2;
    torchCam.far = beam?.range ?? u.uSpotRange.value;
    // il faro sta dentro il muso: la sua carrozzeria non conta
    torchCam.near = beam ? 0.9 : 0.35;
    torchCam.updateProjectionMatrix();
    torchCam.position.copy(from);
    torchCam.up.copy(Math.abs(to.y) > 0.98 ? Z : Y);
    torchCam.lookAt(v.copy(from).add(to));
    torchCam.updateMatrixWorld();
    draw(torch!, torchCam, from, torchCam.far);
    u.uTorchMatrix.value
      .copy(toUv)
      .multiply(torchCam.projectionMatrix)
      .multiply(torchCam.matrixWorldInverse);
  };

  const drawFace = (row: number, f: number) => {
    const s = slots[row]!;
    const [d, up] = FACES[f]!;
    faceCam.far = s.light!.range;
    faceCam.updateProjectionMatrix();
    faceCam.position.copy(s.pos);
    faceCam.up.copy(up);
    faceCam.lookAt(v.copy(s.pos).add(d));
    faceCam.updateMatrixWorld();
    lamps!.viewport.set(f * FACE, row * FACE, FACE, FACE);
    lamps!.scissor.copy(lamps!.viewport);
    draw(lamps!, faceCam, s.pos, faceCam.far, moving);
    s.at[f] = clock;
  };

  /** quanto preme rifare una faccia: le mai fatte, poi le vecchie, prima quelle verso chi guarda e verso terra */
  const urge = (s: Slot, f: number, cam: THREE.Vector3) => {
    if (s.at[f]! < 0) return 1e6 - s.pos.distanceTo(cam);
    const [d] = FACES[f]!;
    const near = v.copy(cam).sub(s.pos).normalize().dot(d) > 0.4 || f === 3;
    // non è ancora ora: 0. Oltre 1 è in ritardo
    const late = (clock - s.at[f]!) / (near ? FACE_NEAR : FACE_FAR);
    return late < 1 ? 0 : late;
  };

  return {
    fit,
    /**
     * Le lampade ferme fra quelle accese ora (`near`, dalla più vicina), poi le mappe. Va chiamata prima di
     * disegnare la scena, con le luci del fotogramma già passate allo shader (lights.ts). Qui si mettono a posto anche
     * le posizioni di tutta la scena, una volta sola: chi disegna dopo non le rifà (main.ts)
     */
    update(near: PointLight[], camera: THREE.Camera, dt: number, groups: THREE.Object3D[]) {
      roots = groups;
      clock += dt;
      scene.updateMatrixWorld();
      const q = quality();
      const cam = v.setFromMatrixPosition(camera.matrixWorld).clone();
      const look = camera.getWorldDirection(new THREE.Vector3());

      const good: PointLight[] = [];
      for (const l of near) {
        const p = still.get(l);
        if (!p || (p.x - l.pos.x) ** 2 + (p.y - l.pos.y) ** 2 + (p.z - l.pos.z) ** 2 > 1e-4)
          still.set(l, { x: l.pos.x, y: l.pos.y, z: l.pos.z, n: 0 });
        else if (++p.n > 15 && !l.loose && good.length < q.lampShades) good.push(l);
      }
      for (const s of slots)
        if (s.light && (!good.includes(s.light) || s.pos.distanceToSquared(s.light.pos) > 1e-4))
          s.light = null;
      for (const l of good) {
        if (slots.some((s) => s.light === l)) continue;
        const s = slots.find((x) => !x.light);
        if (!s) break;
        s.light = l;
        s.pos.copy(l.pos);
        s.at.fill(-1);
        s.fade = 0;
      }

      // sotto terra (il caveau) il cielo non arriva comunque
      const sunOn = !!sun && cam.y > -20;
      const mine = u.uSpotCol.value.x > 0;
      const beam = torch && !mine ? near.findIndex((l) => l.dir && l.col.x > 0.05) : -1;
      const torchOn = !!torch && (mine || beam >= 0);
      const faces: [number, number, number][] = [];
      if (lamps)
        slots.forEach((s, row) => {
          if (s.light)
            for (let f = 0; f < 6; f++) {
              const k = urge(s, f, cam);
              if (k) faces.push([k, row, f]);
            }
        });
      faces.sort((a, b) => b[0] - a[0]);

      watch(cam, dt);
      const carOn = sunOn && own.length > 0;
      if (sunOn || torchOn || faces.length) {
        // le mani, il fondale e il cielo non fanno ombra
        const hidden = scene.children.filter(
          (o) => o.visible && (o === camera || o.userData.backdrop),
        );
        for (const o of hidden) o.visible = false;
        const { uRough } = u;
        const rough = uRough.value;
        u.uPass.value = 1;
        // una mappa non si può leggere mentre la si disegna
        u.uSunMap.value =
          u.uFarMap.value =
          u.uTorchMap.value =
          u.uLampMap.value =
          u.uCarMap.value =
            null;
        const prev = renderer.getRenderTarget();
        if (sunOn && (sunAt < 0 || clock - sunAt >= SUN_EVERY)) {
          sunAt = clock;
          drawSun(cam, look);
        } else if (
          sunOn &&
          (farAt < 0 || clock - farAt >= FAR.every || farFrom.distanceTo(cam) > FAR.move)
        )
          // mai nello stesso fotogramma dell'altra: sarebbe uno scatto
          drawFar(cam, look);
        if (carOn) drawCars();
        if (torchOn) drawTorch(near[beam] ?? null);
        // una lampada appena arrivata le vuole tutte e sei: allora un po' più in fretta
        const n = faces[0] && faces[0][0] > 1e5 ? q.lampFaces * 2 : q.lampFaces;
        for (const [, row, f] of faces.slice(0, n)) drawFace(row, f);
        renderer.setRenderTarget(prev);
        u.uPass.value = 0;
        uRough.value = rough;
        for (const o of hidden) o.visible = true;
      }
      u.uSunMap.value = sun?.depthTexture ?? null;
      u.uFarMap.value = far?.depthTexture ?? null;
      u.uCarMap.value = cars?.depthTexture ?? null;
      u.uCarShade.value = carOn ? 1 : 0;
      u.uTorchMap.value = torch?.depthTexture ?? null;
      u.uLampMap.value = lamps?.depthTexture ?? null;
      u.uSunShade.value = sunOn ? 1 : 0;
      u.uTorchShade.value = torchOn ? 1 : 0;
      u.uBeam.value = beam;

      for (const s of slots)
        if (s.light && !s.at.includes(-1)) s.fade = Math.min(1, s.fade + dt / FADE);
      near.forEach((l, i) => {
        const row = slots.findIndex((s) => s.light === l);
        u.uPointRow.value[i] = Math.max(0, row);
        u.uPointShade.value[i] = row < 0 ? 0 : slots[row]!.fade;
      });
    },
    /** per le prove */
    slots,
  };
}
