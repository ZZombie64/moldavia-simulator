import * as THREE from 'three';
import { buildingOf, L, type DrawerFurniture, type ItemKind } from '@game/shared';
import { stampAsset } from '../assets';
import { clayDecal, clayMaterial } from '../render/clay';
import { StaticBatch } from '../world/batch';
import type { BuildContext } from '../world/context';
import type { ApartmentInfo } from '../world/apartments/apartment';
import type { Physics } from '../world/physics';

// I mobili da frugare (comodino, scrivania, valigia, toeletta…): quali ci sono lo dice la pianta
// (apartment.ts li mette in `apt.drawers`), la roba dentro rollApartment (`drawer` negli oggetti).
// Si aprono a mano, tenendo E; il server tiene quelli aperti ("aptId:mN") e solo allora la roba dentro si
// vede e si prende. Chiusi e aperti sono due varianti del modello (blender/<mobile>/).
// Si disegnano tutti i mobili di una casa insieme: una geometria per casa, rifatta quando se ne apre uno.

/**
 * dove sta la roba, a mobile aperto (davanti = +x): primo, secondo… oggetto. Dev'essere in vista da chi sta
 * in piedi lì davanti: dove il ripiano è basso e buio (mobile della TV, scarpiera) è finita per terra
 */
const INSIDE: Record<DrawerFurniture, [number, number, number][]> = {
  comodino: [
    [0.3, 0.41, -0.11],
    [0.3, 0.41, 0.11],
  ],
  scrivania: [
    [0.32, 0.47, 0.39],
    [0.54, 0.01, 0.42],
  ],
  valigia: [
    [0.14, 0.08, -0.12],
    [0.14, 0.08, 0.14],
  ],
  toeletta: [
    [0.36, 0.46, 0],
    [0.22, 0.5, -0.38],
  ],
  cassapanca: [
    [0, 0.45, -0.3],
    [0, 0.45, 0.3],
  ],
  cassettiera: [
    [0.31, 0.66, -0.3],
    [0.31, 0.66, 0.3],
  ],
  secretaire: [
    [0.28, 0.38, 0.05],
    [0.32, 0.35, -0.22],
  ],
  credenza: [
    [0.28, 0.72, 0],
    [0.34, 0.01, 0.42],
  ],
  'mobile-tv': [
    [0.4, 0.01, -0.25],
    [0.4, 0.01, 0.25],
  ],
  scarpiera: [
    [0.56, 0.01, -0.13],
    [0.56, 0.01, 0.13],
  ],
  // sul ripiano di sotto del pensile, fra i barattoli; sulla mensola dove c'erano le spezie
  pensile: [
    [0.0, 1.52, -0.28],
    [0.0, 1.52, 0.2],
  ],
  'mensola-spezie': [
    [0.1, 1.65, -0.12],
    [0.1, 1.65, 0.06],
  ],
  // nel cassetto tirato fuori, e sul piano fra le carte buttate all'aria
  'scrivania-bambino': [
    [0.43, 0.44, 0.35],
    [0.15, 0.66, 0.0],
  ],
  // nei due cassetti aperti
  'specchiera-ingresso': [
    [0.27, 0.62, -0.22],
    [0.24, 0.62, 0.22],
  ],
  // sullo sportello abbassato, accanto alla bottiglia stappata
  'mobile-bar': [
    [0.5, 0.664, -0.22],
    [0.4, 0.664, 0.08],
  ],
  // in fondo al pozzo, sopra i pacchi gelati (sotto non si vedeva né si prendeva)
  congelatore: [
    [0, 0.66, -0.2],
    [0, 0.66, 0.2],
  ],
  // nel cassetto dei chiodi, e sul banco
  'banco-sgabuzzino': [
    [0.44, 0.68, -0.2],
    [0.05, 0.86, 0.2],
  ],
  // nel cassetto delle posate; il ripiano sotto è basso e buio: per terra davanti
  'base-cucina': [
    [0.39, 0.67, -0.15],
    [0.5, 0.01, -0.3],
  ],
  // nella cenere del cassetto tirato fuori, e per terra davanti
  // i nascondigli delle villette (catalog/casa/nascondigli.ts): sul materasso, nella scatola, nel buco del muro
  'materasso-nonna': [
    [-0.12, 0.57, -0.1],
    [-0.12, 0.57, 0.12],
  ],
  'scatola-bottoni': [
    [0, 0.05, -0.03],
    [0, 0.05, 0.04],
  ],
  'icona-nascondiglio': [
    [0.05, 1.7, -0.04],
    [0.05, 1.7, 0.05],
  ],
  'stufa-mattoni': [
    [0.72, 0.26, 0],
    [0.85, 0.01, 0.3],
  ],
};
/**
 * Che roba ha senso in certi mobili: nel congelatore non ci finiscono calzini e walkman (Phil, 17 dicembre). Il
 * server tira la roba dei cassetti senza sapere che mobili ci sono; il client la sposta nel primo mobile della casa
 * dove sta bene (drawerFor), uguale per tutti perché la pianta è la stessa.
 */
const DRAWER_FITS: Partial<Record<DrawerFurniture, readonly ItemKind[]>> = {
  congelatore: ['caviale', 'vodka', 'banconote'],
  pensile: ['caviale', 'vodka', 'cognac', 'banconote'],
  'mensola-spezie': ['caviale', 'banconote', 'anello', 'orologio'],
  'base-cucina': ['caviale', 'vodka', 'cognac', 'banconote'],
  'mobile-bar': ['cognac', 'vodka', 'caviale', 'banconote', 'orologio'],
  // sotto la cenere ci si nascondono i soldi e l'oro di famiglia
  'stufa-mattoni': ['banconote', 'anello', 'collana', 'orologio'],
  // gli altri nascondigli delle villette: solo soldi e oro (ci finisce quello che dice shared/items.ts, `stash`)
  'materasso-nonna': ['banconote', 'anello', 'collana', 'orologio'],
  'scatola-bottoni': ['banconote', 'anello', 'collana'],
  'icona-nascondiglio': ['banconote', 'anello', 'collana'],
};
/** roba che sta solo nei mobili della cucina (e nel mobile bar) */
const KITCHEN_ONLY: readonly ItemKind[] = ['caviale'];
const fits = (id: DrawerFurniture, kind: ItemKind) =>
  DRAWER_FITS[id]?.includes(kind) ?? !KITCHEN_ONLY.includes(kind);

/** dove si guarda per frugarci (davanti al mobile, all'altezza dei cassetti) */
const HANDLE: Record<DrawerFurniture, [number, number, number]> = {
  comodino: [0.26, 0.44, 0],
  scrivania: [0.3, 0.55, 0.39],
  valigia: [0.1, 0.3, 0],
  toeletta: [0.2, 0.4, 0],
  cassapanca: [0.24, 0.4, 0],
  cassettiera: [0.25, 0.6, 0],
  secretaire: [0.2, 0.4, 0],
  credenza: [0.25, 0.6, 0],
  'mobile-tv': [0.27, 0.35, 0],
  scarpiera: [0.15, 0.3, 0],
  pensile: [0.2, 1.65, 0],
  'mensola-spezie': [0.12, 1.6, 0],
  'scrivania-bambino': [0.3, 0.5, 0.35],
  'specchiera-ingresso': [0.2, 0.68, 0],
  'mobile-bar': [0.22, 0.9, 0],
  congelatore: [0.3, 0.8, 0],
  'banco-sgabuzzino': [0.3, 0.75, -0.2],
  'base-cucina': [0.26, 0.7, 0],
  'stufa-mattoni': [0.5, 0.25, 0],
  'materasso-nonna': [0.15, 0.48, 0],
  'scatola-bottoni': [0, 0.06, 0],
  'icona-nascondiglio': [0.12, 1.78, 0],
};
/** il nome nel suggerimento: «fruga nel comodino» */
export const DRAWER_NAME: Record<DrawerFurniture, () => string> = {
  comodino: () => L('nel comodino', 'the bedside table', 'la mesilla'),
  scrivania: () => L('nella scrivania', 'the desk', 'el escritorio'),
  valigia: () => L('nella valigia', 'the suitcase', 'la maleta'),
  toeletta: () => L('nella toeletta', 'the dressing table', 'el tocador'),
  cassapanca: () => L('nella cassapanca', 'the chest', 'el arcón'),
  cassettiera: () => L('nella cassettiera', 'the chest of drawers', 'la cómoda'),
  secretaire: () => L('nel secrétaire', 'the writing desk', 'el secreter'),
  credenza: () => L('nella credenza', 'the sideboard', 'el aparador'),
  'mobile-tv': () => L('nel mobile della TV', 'the TV cabinet', 'el mueble de la tele'),
  scarpiera: () => L('nella scarpiera', 'the shoe cabinet', 'el zapatero'),
  pensile: () => L('nel pensile', 'the kitchen cupboard', 'el armario de cocina'),
  'mensola-spezie': () =>
    L('sulla mensola delle spezie', 'the spice shelf', 'el estante de las especias'),
  'scrivania-bambino': () =>
    L('nella scrivania del bambino', 'the child’s desk', 'el escritorio del niño'),
  'specchiera-ingresso': () =>
    L('nella specchiera', 'the hall mirror cabinet', 'el mueble del espejo'),
  'mobile-bar': () => L('nel mobile bar', 'the drinks cabinet', 'el mueble bar'),
  congelatore: () => L('nel congelatore', 'the chest freezer', 'el congelador'),
  'banco-sgabuzzino': () => L('nel banco da lavoro', 'the workbench', 'el banco de trabajo'),
  'base-cucina': () =>
    L('nel mobile della cucina', 'the kitchen cabinet', 'el mueble de la cocina'),
  'stufa-mattoni': () =>
    L('nella cenere della stufa', 'the stove’s ash drawer', 'la ceniza de la estufa'),
  'materasso-nonna': () =>
    L('nel materasso della nonna', 'granny’s mattress', 'el colchón de la abuela'),
  'scatola-bottoni': () =>
    L('nella scatola dei bottoni', 'the button tin', 'la caja de los botones'),
  'icona-nascondiglio': () => L('dietro l’icona', 'behind the icon', 'detrás del icono'),
};

const UP = new THREE.Vector3(0, 1, 0);
const local = (at: { pos: THREE.Vector3; yaw: number }, p: [number, number, number]) =>
  new THREE.Vector3(...p).applyAxisAngle(UP, at.yaw).add(at.pos);

/** il mobile n della casa (gli oggetti con `drawer` ci finiscono dentro così) */
export const drawerOf = (apt: ApartmentInfo, drawer: number) =>
  apt.drawers.length ? drawer % apt.drawers.length : -1;

/**
 * Il mobile dove va davvero un oggetto: quello tirato dal server se ci sta bene, se no il primo dopo di lui dove ha
 * senso (DRAWER_FITS); se in casa non ce n'è nessuno, resta quello tirato.
 */
export function drawerFor(apt: ApartmentInfo, drawer: number, kind: ItemKind) {
  const n = drawerOf(apt, drawer);
  const len = apt.drawers.length;
  for (let i = 0; i < len; i++) {
    const m = (n + i) % len;
    if (fits(apt.drawers[m]!.id as DrawerFurniture, kind)) return m;
  }
  return n;
}

/** posizione nel mondo del k-esimo oggetto dentro il mobile n, aperto */
export function drawerSpot(apt: ApartmentInfo, n: number, k: number) {
  const d = apt.drawers[n]!;
  const list = INSIDE[d.id as DrawerFurniture];
  return local(d, list[k % list.length]!);
}

/** la variante del modello: chiuso o aperto (il comodino ha anche la lampada accesa o spenta) */
const variantOf = (d: ApartmentInfo['drawers'][number], open: boolean) =>
  d.id === 'comodino'
    ? `${d.opts.variant ?? 'spento'}${open ? '-aperto' : ''}`
    : d.id === 'stufa-mattoni'
      ? open
        ? 'aperta'
        : 'chiusa'
      : open
        ? 'aperto'
        : 'chiuso';

// come l'arredo dentro i palazzi (world/city/city.ts): plastilina ferma
const IN = { amp: 0.007, freq: 3 };
const mats = {
  clay: clayMaterial({ vertexColors: true, ...IN }),
  glow: clayMaterial({ vertexColors: true, unlit: true, ...IN }),
  decal: clayDecal({ vertexColors: true, ...IN }),
};
const drop = (g: THREE.Object3D) => {
  g.removeFromParent();
  g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
};
/** i collisori sono già cotti nella casa: qui non se ne fanno */
const noPhys = { box: () => null, still: () => null } as unknown as Physics;

export type Drawers = ReturnType<typeof createDrawers>;

export function createDrawers(
  scene: THREE.Scene,
  apartments: ApartmentInfo[],
  isOpen: (building: number) => boolean,
) {
  const homes = apartments.map((apt) => ({
    apt,
    open: apt.drawers.map(() => false),
    group: new THREE.Group(),
  }));
  const build = (h: (typeof homes)[number]) => {
    drop(h.group);
    const ctx: BuildContext = {
      clay: new StaticBatch(),
      glow: new StaticBatch(),
      decal: new StaticBatch(),
      phys: noPhys,
      lights: [],
      heightAt: () => 0,
    };
    h.apt.drawers.forEach((d, i) =>
      stampAsset(ctx, d.id, d.pos.x, d.pos.y, d.pos.z, d.yaw, {
        ...d.opts,
        variant: variantOf(d, h.open[i]!),
      }),
    );
    const g = new THREE.Group();
    g.add(ctx.clay.build(mats.clay), ctx.glow.build(mats.glow), ctx.decal.build(mats.decal));
    g.visible = isOpen(buildingOf(h.apt.id));
    scene.add(g);
    h.group = g;
  };
  for (const h of homes) build(h);
  const byId = new Map(homes.map((h) => [h.apt.id, h]));

  return {
    /** i mobili ancora chiusi delle case aperte, col punto in cui si guarda */
    closed() {
      return homes.flatMap((h) =>
        !h.group.visible
          ? []
          : h.apt.drawers.flatMap((d, n) =>
              h.open[n]
                ? []
                : [
                    {
                      apt: h.apt.id,
                      n,
                      id: d.id as DrawerFurniture,
                      point: local(d, HANDLE[d.id as DrawerFurniture]),
                    },
                  ],
            ),
      );
    },
    /** il server dice che il mobile n è stato frugato: si apre, e torna il punto (per il suono) */
    open(apt: string, n: number) {
      const h = byId.get(apt);
      if (!h || h.open[n] !== false) return;
      h.open[n] = true;
      build(h);
      return local(h.apt.drawers[n]!, HANDLE[h.apt.drawers[n]!.id as DrawerFurniture]);
    },
    /** nuova sessione (giorno o notte): tutti chiusi, poi aperti quelli che il server dice */
    reset(opened: string[]) {
      for (const h of homes)
        if (h.open.some((o) => o)) {
          h.open = h.open.map(() => false);
          build(h);
        }
      this.apply(opened);
    },
    /** quelli già aperti stanotte ("aptId:mN") */
    apply(opened: string[]) {
      for (const k of opened) {
        const m = /^(.+):m(\d+)$/.exec(k);
        if (m) this.open(m[1]!, Number(m[2]));
      }
    },
    /** sono cambiati i palazzi aperti */
    syncOpen() {
      for (const h of homes) h.group.visible = isOpen(buildingOf(h.apt.id));
    },
    /** per le prove */
    debug: () =>
      homes.flatMap((h) =>
        h.apt.drawers.map((d, n) => ({ apt: h.apt.id, n, id: d.id, open: h.open[n] })),
      ),
    dispose() {
      for (const h of homes) drop(h.group);
      homes.length = 0;
    },
  };
}
