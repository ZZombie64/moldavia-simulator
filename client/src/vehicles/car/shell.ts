import * as THREE from 'three';
import { CAR_PAINTS, GETAWAY_PAINT, type PartSlot } from '@game/shared';
import { assetMesh } from '../../assets';
import { SEDAN_PARTS } from '../../assets/catalog/veicoli/veicoli';
import type { RGB } from '../../render/clay';
import { BODY_Y } from './data';

/** un pezzo della libreria (berlina, motore, ruota…), con le parti in tinta del colore della vernice */
export const piece = (id: string, variant?: string, paint?: RGB) => ({
  ...assetMesh(id, { variant, colors: paint && { carrozzeria: paint } }),
  id,
  variant,
});

export type Piece = ReturnType<typeof piece>;

/** stesso pezzo, altra vernice: si copiano solo i colori, le mesh sono uguali e restano dove sono */
export function repaint(p: Piece, meshes: THREE.Mesh[], paint: RGB) {
  const fresh = meshesOf(piece(p.id, p.variant, paint).group);
  meshes.forEach((mesh, i) =>
    mesh.geometry.setAttribute('color', fresh[i]!.geometry.getAttribute('color')),
  );
}

/** il colore della carrozzeria per una vernice (la 0: la berlina scassata, opaca, o il rosso dell'auto della fuga) */
export const paintColor = (paint: number, fuga = false) =>
  fuga && paint === 0 ? GETAWAY_PAINT.color : (CAR_PAINTS[paint] ?? CAR_PAINTS[0]!).color;

/** una scocca coi pezzi montati sopra: la berlina o l'auto della fuga */
export interface Shell {
  m: Piece;
  /** le mesh da riverniciare, prese prima che ci si attacchino gli altri pezzi */
  meshes: THREE.Mesh[];
  fuga: boolean;
  paint: number;
  /** i pezzi montati adesso, per posto: il modello e il nome di com'è */
  fitted: Map<string, { look: string; piece: Piece; meshes: THREE.Mesh[] }>;
}

/**
 * La berlina della banda viene da Blender (blender/berlina/, come gli altri modelli: catalogo e assetMesh), centrata
 * come il corpo fisico. Sopra, pezzi a parte: la ruggine (finché non la si rivernicia), il materasso, il motore nel vano, la marmitta e i pezzi
 * della scocca comprati. Le parti in tinta (anche quelle dei pezzi) prendono la vernice.
 */
export function buildBody() {
  const m = piece('berlina', 'banda', paintColor(0));
  m.group.position.y = -BODY_Y;
  // le mesh da riverniciare: prese adesso, prima che ci si attacchino gli altri pezzi e la roba del baule
  const bodyMeshes = meshesOf(m.group);
  const g = new THREE.Group();
  g.add(m.group);
  const t = m.tags;
  const rust = piece('berlina-scassata');
  const bed = piece('materasso-tetto');
  m.group.add(rust.group, bed.group);
  /** cofano e coperchio del baule: girano insieme alle parti degli altri pezzi che ci stanno sopra */
  const hood = [t.cofano!, rust.tags.cofano!];
  const lids = [t.baule!, rust.tags.baule!];
  /** qui si attacca la roba nel baule: si vede con tutte e due le scocche */
  const ground = new THREE.Group();
  ground.position.y = -BODY_Y;
  g.add(ground);
  const sedanShell: Shell = {
    m,
    meshes: bodyMeshes,
    fuga: false,
    paint: 0,
    fitted: new Map(),
  };
  /** l'auto della fuga (blender/auto-fuga/): stessi assi davanti, posti e strumenti; si carica quando serve */
  let getaway: Shell | null = null;
  let plates: THREE.Object3D | null = null;
  let now = sedanShell;
  /** monta (o toglie, con look '') un pezzo del file su un punto della scocca */
  const fit = (sh: Shell, slot: string, look: string, id: string, at?: string) => {
    const { fitted } = sh;
    const was = fitted.get(slot);
    if ((was?.look ?? '') === look) return;
    if (was) {
      was.piece.group.removeFromParent();
      for (const list of [hood, lids])
        for (const o of Object.values(was.piece.tags)) {
          const i = list.indexOf(o);
          if (i >= 0) list.splice(i, 1);
        }
      fitted.delete(slot);
    }
    if (!look) return;
    const p = piece(id, look, paintColor(sh.paint, sh.fuga));
    if (at) p.group.position.copy(sh.m.anchors[at]!);
    if (sh.fuga && slot === 'motore') {
      // il suo vano è più basso, e il motore ci sta di traverso
      p.group.rotation.y = Math.PI / 2;
      p.group.scale.setScalar(0.86);
    }
    sh.m.group.add(p.group);
    if (p.tags.cofano) hood.push(p.tags.cofano);
    if (p.tags.baule) lids.push(p.tags.baule);
    fitted.set(slot, { look, piece: p, meshes: meshesOf(p.group) });
  };
  fit(sedanShell, 'motore', 'serie', 'motore', 'motore');
  // di partenza è bucata (shared/src/carParts.ts)
  fit(sedanShell, 'marmitta', 'bucata', 'marmitta', 'scarico');
  return {
    g,
    /**
     * le parti in tinta di un altro colore (anche quelle dei pezzi della scocca), sull'auto che si vede. La 0 della
     * berlina è la macchina scassata: ruggine sopra; tutte le altre sono pulite, di un colore solo
     */
    setPaint(next: number) {
      if (now.paint === next) return;
      now.paint = next;
      const color = paintColor(next, now.fuga);
      repaint(now.m, now.meshes, color);
      for (const f of now.fitted.values()) repaint(f.piece, f.meshes, color);
      rust.group.visible = sedanShell.paint === 0;
    },
    setMattress(on: boolean) {
      bed.group.visible = on;
    },
    setGetaway(on: boolean) {
      if (on && !getaway) {
        const f = piece('auto-fuga', undefined, paintColor(0, true));
        f.group.position.y = -BODY_Y;
        getaway = { m: f, meshes: meshesOf(f.group), fuga: true, paint: 0, fitted: new Map() };
        g.add(f.group);
        // il portellone (lunotto compreso) e il cofano si alzano come quelli della berlina
        lids.push(f.tags.baule!);
        hood.push(f.tags.cofano!);
      }
      now = on ? getaway! : sedanShell;
      if (getaway) getaway.m.group.visible = on;
      m.group.visible = !on;
    },
    /** le lamiere di Ponchutov, saldate sull'auto della fuga (shared/src/extras.ts) */
    setPlates(on: boolean) {
      if (on && !plates && getaway) getaway.m.group.add((plates = piece('lamiere-fuga').group));
      if (plates) plates.visible = on;
    },
    get getaway() {
      return now.fuga ? now.m.tags : null;
    },
    /** il modello che si vede adesso, con l'origine a terra */
    get shown() {
      return now.m.group;
    },
    /** come si vedono i pezzi nella carrozzeria: motore, marmitta, scocca (ruote e molle stanno fuori) */
    setLooks(looks: Record<PartSlot, string>) {
      const { fuga } = now;
      fit(now, 'motore', looks.motore || 'serie', 'motore', 'motore');
      fit(now, 'marmitta', looks.marmitta || (fuga ? '' : 'bucata'), 'marmitta', 'scarico');
      for (const slot of ['spoiler', 'minigonne', 'paraurti', 'paraurti-dietro', 'presa'] as const)
        fit(now, slot, looks[slot], fuga ? 'auto-fuga-kit' : 'pezzo-scocca');
      // i paraurti sportivi prendono il posto di quelli di serie, le altre marmitte quello del tubo di fabbrica
      const { tags } = now.m;
      tags['paraurti-davanti']!.visible = !looks.paraurti;
      tags['paraurti-dietro']!.visible = !looks['paraurti-dietro'];
      if (fuga) tags['scarico-serie']!.visible = !looks.marmitta;
    },
    /** i pezzi della berlina, anche quando si usa l'altra */
    sedan: t,
    hood,
    lids,
    /** il modello, con l'origine a terra: ci si attacca la roba nel baule */
    ground,
    anchors: m.anchors,
    lamps: t.fari!,
    stops: t.stop!,
    glass: [0, 1, 2, 3].map((i) => t[`vetro-${i}`]!),
    cranks: [0, 1, 2, 3].map((i) => t[`manovella-${i}`]!),
    radioLight: t['radio-luce']!,
    lever: t[SEDAN_PARTS.lever]!,
    handbrake: t[SEDAN_PARTS.handbrake]!,
    pedals: SEDAN_PARTS.pedals.map((p) => t[p]!),
    tach: t[SEDAN_PARTS.tach]!,
    speedo: t[SEDAN_PARTS.speedo]!,
    gearSigns: SEDAN_PARTS.gears.map((g) => ({ name: g.slice(-1), obj: t[g]! })),
  };
}

export function meshesOf(root: THREE.Object3D) {
  const list: THREE.Mesh[] = [];
  root.traverse((o) => o instanceof THREE.Mesh && list.push(o));
  return list;
}
