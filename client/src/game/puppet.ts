import type { Role } from '@game/shared';
import { assetMesh } from '../assets';
import type { RGB } from '../render/clay';

export const ROLE_COLOR: Record<Role, RGB> = {
  autista: [0.13, 0.2, 0.52],
  scassinatore: [0.22, 0.22, 0.25],
  armato: [0.28, 0.34, 0.16],
  forte: [0.55, 0.12, 0.1],
  fred: [0.55, 0.42, 0.18],
};
export const SKIN: RGB = [0.88, 0.66, 0.52];
const NO_ROLE: RGB = [0.4, 0.4, 0.4];

export function suitColor(role: Role | null): RGB {
  return role ? ROLE_COLOR[role] : NO_ROLE;
}

/** Pupazzo di plastilina in tuta (libreria: pupazzo). Senza testa per il proprio corpo visto in prima persona. */
export function makePuppet(role: Role | null, withHead = true) {
  return makePuppetRig(role, withHead).group;
}

/** Il pupazzo con i pezzi che si muovono (tags: busto, testa, mani, piedi) per game/wobble.ts. */
export function makePuppetRig(role: Role | null, withHead = true) {
  return assetMesh('pupazzo', {
    colors: { tuta: suitColor(role), pelle: SKIN },
    variant: withHead ? 'intero' : 'senza-testa',
  });
}
