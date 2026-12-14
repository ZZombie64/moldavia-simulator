import { NO_OUTFIT, OUTFIT, type Outfit, type Role } from '@game/shared';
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

export function suitColor(role: Role | null, outfit?: Outfit): RGB {
  const c = outfit ? OUTFIT.jacket[outfit.jacket]?.color : undefined;
  if (c) return c;
  return role ? ROLE_COLOR[role] : NO_ROLE;
}

/** colori degli slot e n (cappello + accessorio) del pupazzo, per ruolo e vestiti dell'armadio */
export function puppetLook(role: Role | null, outfit: Outfit = NO_OUTFIT) {
  return {
    colors: {
      tuta: suitColor(role, outfit),
      pelle: SKIN,
      pantaloni: OUTFIT.pants[outfit.pants]?.color ?? OUTFIT.pants[0]!.color!,
      scarpe: OUTFIT.shoes[outfit.shoes]?.color ?? OUTFIT.shoes[0]!.color!,
    } as Record<string, RGB>,
    n: (outfit.hat % 10) + (outfit.extra % 10) * 10,
  };
}
export type PuppetLook = ReturnType<typeof puppetLook>;

/** Pupazzo di plastilina in tuta (libreria: pupazzo). Senza testa per il proprio corpo visto in prima persona. */
export function makePuppet(role: Role | null, withHead = true, outfit?: Outfit) {
  return makePuppetRig(role, withHead, outfit).group;
}

/** Il pupazzo con i pezzi che si muovono (tags: busto, testa, braccia, gambe) per characters/wobble.ts. */
export function makePuppetRig(role: Role | null, withHead = true, outfit?: Outfit) {
  const rig = assetMesh('pupazzo', {
    ...puppetLook(role, outfit),
    variant: withHead ? 'intero' : 'senza-testa',
  });
  // lo stinco segue la coscia: il suo perno (il ginocchio) si conta da quello dell'anca
  for (const side of ['s', 'd']) {
    const thigh = rig.tags[`gamba-${side}`],
      shin = rig.tags[`stinco-${side}`];
    if (!thigh || !shin) continue;
    // prima la scarpa allo stinco, poi lo stinco alla coscia: ogni perno si conta da quello sopra
    const foot = rig.tags[`scarpa-${side}`]!;
    foot.position.sub(shin.position);
    shin.add(foot);
    shin.position.sub(thigh.position);
    thigh.add(shin);
  }
  return rig;
}

/** Seduto (gambe piegate, mani in grembo): i compagni in macchina. */
export function makeSeatedPuppet(role: Role | null, outfit?: Outfit) {
  return assetMesh('pupazzo', { ...puppetLook(role, outfit), variant: 'seduto' }).group;
}
