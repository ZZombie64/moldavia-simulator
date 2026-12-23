import * as THREE from 'three';
import { OUTFIT, fullOutfit, type Outfit, type Role } from '@game/shared';
import { pupazzoArm, pupazzoMesh } from '../assets/pupazzo';
import type { RGB } from '../render/clay';

export const ROLE_COLOR: Record<Role, RGB> = {
  autista: [0.13, 0.2, 0.52],
  scassinatore: [0.22, 0.22, 0.25],
  armato: [0.28, 0.34, 0.16],
  forte: [0.55, 0.12, 0.1],
  fred: [0.55, 0.42, 0.18],
};
const NO_ROLE: RGB = [0.4, 0.4, 0.4];

export function suitColor(role: Role | null, outfit?: Partial<Outfit>): RGB {
  const c = outfit?.jacket !== undefined ? OUTFIT.jacket[outfit.jacket]?.color : undefined;
  if (c) return c;
  return role ? ROLE_COLOR[role] : NO_ROLE;
}

/** i pezzi del pupazzo per accessorio, al viso, al collo e alle mani (stesso ordine di OUTFIT in shared) */
/** i cappelli fatti in Blender: gli altri sono in codice (pupazzo-accessori), e lì 3 = niente */
const ACC_HAT: Record<number, string> = { 10: 'Acc_Cusma', 11: 'Acc_Paglia' };
const NO_HAT = 3;
const ACC_EXTRA: string[][] = [
  [],
  ['Acc_Baffi'],
  ['Acc_Occhiali_Sole'],
  ['Acc_Catena'],
  ['Acc_Sigaretta'],
  ['Acc_Occhiali_Tondi'],
  ['Acc_Occhiali_Goccia'],
  ['Acc_Garofano'],
  ['Acc_Barba'],
];
const ACC_NECK: string[][] = [
  [],
  ['Acc_Cuffie'],
  ['Acc_Sciarpa'],
  ['Acc_Borsello'],
  ['Acc_Prosop'],
  ['Acc_Covrigi'],
];
const ACC_HANDS: string[][] = [
  [],
  ['Acc_Orologio'],
  ['Acc_Anelli'],
  ['Acc_Guanti'],
  ['Acc_Orologio', 'Acc_Anelli'],
  ['Acc_Bracciale'],
  ['Acc_Manopole'],
];

/** colori degli slot, pezzi da mostrare e n (cappello, accessorio, collo, mani) del pupazzo, per ruolo e vestiti */
export function puppetLook(role: Role | null, worn?: Partial<Outfit> | null) {
  const outfit = fullOutfit(worn);
  const jacket = OUTFIT.jacket[outfit.jacket] ?? OUTFIT.jacket[0]!;
  const shirt = OUTFIT.shirt[outfit.shirt] ?? OUTFIT.shirt[0]!;
  const shape = jacket.shape ?? 'tuta';
  const pants = OUTFIT.pants[outfit.pants] ?? OUTFIT.pants[0]!;
  const shoes = OUTFIT.shoes[outfit.shoes] ?? OUTFIT.shoes[0]!;
  const hat = ACC_HAT[outfit.hat];
  const big = (s: string) => s[0]!.toUpperCase() + s.slice(1);
  const wear: string[] = [];
  if (shape !== 'nessuna') wear.push(`Giacca_${big(shape)}`);
  if (pants.piece) wear.push(`Pantaloni_${big(pants.piece)}`);
  if (shoes.piece) wear.push(`Scarpe_${big(shoes.piece)}`);
  if (hat) wear.push(hat);
  // sotto un cappello i capelli sono rasi in alto: non spuntano (blender/pupazzo/vestiti/capelli.py)
  wear.push(outfit.hat === NO_HAT ? 'Acc_Capelli' : 'Acc_Capelli_Sotto');
  // il cappotto lungo: le falde che seguono le gambe, le tasche, i bottoni
  if (shape === 'cappotto')
    wear.push('Giacca_Cappotto_falde', 'Giacca_Cappotto_tasche', 'Giacca_Cappotto_bottoni');
  if (shape === 'navi')
    wear.push(
      'Giacca_Navi_scritta',
      'Giacca_Navi_bandiera',
      'Giacca_Navi_stemma',
      'Giacca_Navi_petto',
    );
  if (shirt.color) wear.push('Maglietta');
  else wear.push('Canottiera');
  // gli accessori: pezzi del pupazzo fatti in Blender (blender/pupazzo/vestiti/accessori.py)
  wear.push(
    ...(ACC_EXTRA[outfit.extra] ?? []),
    ...(ACC_NECK[outfit.neck] ?? []),
    ...(ACC_HANDS[outfit.hands] ?? []),
  );
  if (shirt.print) wear.push(`Stampa_${big(shirt.print)}`);
  const colors: Record<string, RGB> = {
    tuta: suitColor(role, outfit),
    pantaloni: pants.color!,
    scarpe: shoes.color!,
  };
  if (shirt.color) colors.maglietta = shirt.color;
  return {
    colors,
    wear,
    n:
      (hat ? NO_HAT : outfit.hat % 10) +
      (outfit.extra % 10) * 10 +
      (outfit.neck % 10) * 100 +
      (outfit.hands % 10) * 1000,
  };
}
export type PuppetLook = ReturnType<typeof puppetLook>;

/** Pupazzo di plastilina in tuta (assets/pupazzo.ts). Senza testa per il proprio corpo visto in prima persona. */
export function makePuppet(role: Role | null, withHead = true, outfit?: Outfit) {
  return makePuppetRig(role, withHead, outfit).group;
}

/** Il pupazzo con i pezzi che si muovono (tags: busto, testa, braccia, gambe) per characters/wobble.ts. */
export function makePuppetRig(role: Role | null, withHead = true, outfit?: Outfit) {
  return pupazzoMesh({ ...puppetLook(role, outfit), variant: withHead ? 'intero' : 'senza-testa' });
}

/** Seduto (gambe piegate, mani in grembo): i compagni in macchina. */
export function makeSeatedPuppet(role: Role | null, outfit?: Outfit) {
  return pupazzoMesh({ ...puppetLook(role, outfit), variant: 'seduto' });
}

/**
 * Rimpicciolisce un pupazzo seduto quanto basta a stare sotto un tetto, cappello compreso, e lo posa sul cuscino:
 * room è quanto c'è dal cuscino al cielo, most la grandezza che avrebbe se ci stesse
 */
export function fitSeated(pup: THREE.Object3D, seat: THREE.Vector3, room: number, most: number) {
  const tall = new THREE.Box3().setFromObject(pup).max.y - 0.5;
  const k = Math.min(most, (room - 0.03) / tall);
  pup.scale.setScalar(k);
  // il sedere del pupazzo è a mezzo metro
  pup.position.set(seat.x, seat.y - 0.5 * k, seat.z);
  pup.rotation.y = -Math.PI / 2;
}

/** Mano e manica in prima persona: side 1 destra, -1 sinistra. */
export function makeArm(side: 1 | -1, role: Role | null, outfit?: Outfit) {
  const look = puppetLook(role, outfit);
  return pupazzoArm(side, look.colors, look.wear);
}
