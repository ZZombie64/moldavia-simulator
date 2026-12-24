import { ITEMS, type ItemKind } from '@game/shared';
import { assetMesh } from '../assets';

// Modellini del bottino: stanno nella libreria (assets/catalog/oggetti/bottino.ts), qui solo la scala.

/** Modellino di un oggetto. `inPlace`: com'è nell'appartamento (tappeto appeso, pelliccia sulla gruccia). */
export function makeItemModel(kind: ItemKind, inPlace = false) {
  const placed = inPlace && (kind === 'tappeto' || kind === 'pelliccia');
  const g = assetMesh(`bottino-${kind}`, {
    variant: placed ? 'in-posto' : undefined,
    fine: true,
  }).group;
  // gli oggetti piccoli si gonfiano un po': più leggibili e più "pupazzo"
  // (Phil, 15 dicembre: «un pelo più grandi», da 1,8 a 2,1)
  // (il fucile da caccia è già lungo un metro: solo un po')
  if (kind === 'fucileCaccia') g.scale.setScalar(1.2);
  else if (!ITEMS[kind].hands && kind !== 'pelliccia') g.scale.setScalar(2.1);
  return g;
}

/** Altezza del punto in cui il modellino si afferra (per l'interazione). */
export function itemCenterY(kind: ItemKind) {
  return ITEMS[kind].hands ? 0.25 : 0.06;
}
