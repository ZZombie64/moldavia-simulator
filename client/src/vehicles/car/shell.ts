import * as THREE from 'three';
import { type CarKind, type PartSlot, paintOn } from '@game/shared';
import { assetMesh } from '../../assets';
import { SEDAN_PARTS } from '../../assets/catalog/veicoli/veicoli';
import type { RGB } from '../../render/clay';
import { BODY_Y } from './data';
import { CARS } from './kinds';
import { createVanArt } from './vanArt';

/** un pezzo della libreria (berlina, motore, ruota…), con le parti in tinta del colore della vernice */
export const piece = (id: string, variant?: string, paint?: RGB) => ({
  ...assetMesh(id, { variant, colors: paint && { carrozzeria: paint } }),
  id,
  variant,
});

export type Piece = ReturnType<typeof piece>;

/** la ruota di un mezzo: quella di serie della berlina è una variante, le altre no */
export const rimOf = (kind: CarKind, look: string) => {
  const { bare, model } = CARS[kind];
  const rim = look || 'serie';
  return piece(model.wheel, bare && rim === 'serie' ? undefined : rim);
};

/** stesso pezzo, altra vernice: si copiano solo i colori, le mesh sono uguali e restano dove sono */
export function repaint(p: Piece, meshes: THREE.Mesh[], paint: RGB) {
  const fresh = meshesOf(piece(p.id, p.variant, paint).group);
  meshes.forEach((mesh, i) =>
    mesh.geometry.setAttribute('color', fresh[i]!.geometry.getAttribute('color')),
  );
}

/** il colore della carrozzeria per una vernice (la 0 è quella con cui il mezzo è nato) */
export const paintColor = (paint: number, kind: CarKind = 'berlina') => paintOn(paint, kind).color;

/** un mezzo coi pezzi montati sopra */
export interface Shell {
  kind: CarKind;
  m: Piece;
  /** le mesh da riverniciare, prese prima che ci si attacchino gli altri pezzi */
  meshes: THREE.Mesh[];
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
  const m = piece(CARS.berlina.model.body, CARS.berlina.model.variant, paintColor(0));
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
  /** i portelloni del furgone: due ante coi cardini di lato, l'anta sinistra per prima */
  const doors: THREE.Object3D[] = [];
  /** qui si attacca la roba nel baule: si vede con tutte le scocche */
  const ground = new THREE.Group();
  ground.position.y = -BODY_Y;
  g.add(ground);
  const sedanShell: Shell = {
    kind: 'berlina',
    m,
    meshes: bodyMeshes,
    paint: 0,
    fitted: new Map(),
  };
  /** le scocche già fatte: l'auto della fuga e il furgone si caricano quando servono */
  const shells: Partial<Record<CarKind, Shell>> = { berlina: sedanShell };
  let plates: THREE.Object3D | null = null;
  let now = sedanShell;
  let art: ReturnType<typeof createVanArt> | null = null;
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
    const p = piece(id, look, paintColor(sh.paint, sh.kind));
    if (at) p.group.position.copy(sh.m.anchors[at]!);
    if (sh.kind === 'fuga' && slot === 'motore') {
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
      const color = paintColor(next, now.kind);
      repaint(now.m, now.meshes, color);
      for (const f of now.fitted.values()) repaint(f.piece, f.meshes, color);
      rust.group.visible = sedanShell.paint === 0;
    },
    setMattress(on: boolean) {
      bed.group.visible = on;
    },
    setCar(kind: CarKind) {
      if (!shells[kind]) {
        const f = piece(CARS[kind].model.body, CARS[kind].model.variant, paintColor(0, kind));
        f.group.position.y = -BODY_Y;
        shells[kind] = { kind, m: f, meshes: meshesOf(f.group), paint: 0, fitted: new Map() };
        g.add(f.group);
        // il portellone (lunotto compreso) e il cofano si alzano come quelli della berlina; il furgone ha due ante
        const second = f.tags['baule-2'];
        if (second) doors.push(f.tags.baule!, second);
        else lids.push(f.tags.baule!);
        hood.push(f.tags.cofano!);
      }
      now = shells[kind]!;
      for (const s of Object.values(shells)) s.m.group.visible = s === now;
    },
    get kind() {
      return now.kind;
    },
    /** gli scaffali di Ponchutov nel vano del furgone (shared/src/van.ts) */
    setShelves(on: boolean) {
      if (shells.furgone)
        fit(shells.furgone, 'scaffali', on ? 'scaffali' : '', CARS.furgone.model.kit);
    },
    /** il disegno sui fianchi del furgone (shared/src/vanArt.ts) */
    setArt(drawing: string) {
      if (!shells.furgone || (!art && !drawing)) return;
      if (!art) shells.furgone.m.group.add((art = createVanArt()).group);
      art.set(drawing);
    },
    /** le lamiere di Ponchutov, saldate sull'auto della fuga (shared/src/extras.ts) */
    setPlates(on: boolean) {
      if (on && !plates && shells.fuga)
        shells.fuga.m.group.add((plates = piece('lamiere-fuga').group));
      if (plates) plates.visible = on;
    },
    /** i pezzi del mezzo di adesso, se non è la berlina: leva, pedali, vetri… coi suoi stessi nomi */
    get own() {
      return now === sedanShell ? null : now.m.tags;
    },
    /** i punti del modello che si vede adesso (scarico, specchietti…) */
    get spots() {
      return now.m.anchors;
    },
    /** il modello che si vede adesso, con l'origine a terra */
    get shown() {
      return now.m.group;
    },
    /** come si vedono i pezzi nella carrozzeria: motore, marmitta, scocca (ruote e molle stanno fuori) */
    setLooks(looks: Record<PartSlot, string>) {
      const { bare, model } = CARS[now.kind];
      fit(now, 'motore', looks.motore || 'serie', 'motore', 'motore');
      fit(now, 'marmitta', looks.marmitta || (bare ? '' : 'bucata'), 'marmitta', 'scarico');
      for (const slot of ['spoiler', 'minigonne', 'paraurti', 'paraurti-dietro', 'presa'] as const)
        fit(now, slot, looks[slot], model.kit);
      // i paraurti sportivi prendono il posto di quelli di serie, le altre marmitte quello del tubo di fabbrica
      const { tags } = now.m;
      tags['paraurti-davanti']!.visible = !looks.paraurti;
      tags['paraurti-dietro']!.visible = !looks['paraurti-dietro'];
      if (bare) tags['scarico-serie']!.visible = !looks.marmitta;
    },
    /** i pezzi della berlina, anche quando si usa l'altra */
    sedan: t,
    hood,
    lids,
    doors,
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
