import * as THREE from 'three';
import { MARKET, MARKET_CASHIER, mulberry32, hashSeed, CITY_SEED } from '@game/shared';
import { stampAsset } from '../../assets';
import { FIGURES } from '../../npc/acting';
import type { RGB } from '../../render/clay';
import { addLight, type BuildContext } from '../context';
import { lot } from '../spiazzo';

// Lo Sputnik, il minimarket sul viale accanto al palazzo della banda (posto in pianta.json e
// shared/src/market.ts). Come i negozi di paese di quegli anni: un padiglione basso di lamiera grigia
// ondulata, la fascia blu in alto con la falda inclinata, i pilastri blu agli angoli; tre vetrine coi
// cartelloni dipinti, la porta azzurra a destra con l'insegna rossa sopra, il pavimento rialzato con gli
// scalini davanti alla porta e la ringhiera rossa sul resto. Dentro: muri bianchi, pavimento di
// piastrelle cotto, banchi frigo col vetro, scaffali rossi pieni lungo i muri, le plafoniere, e la cassa
// con la bilancia dove sta Filipp Rotonov. Il 22 dicembre rifatto con più dettagli, uguale nell'aspetto e
// nella pianta (blender/sputnik/dettagli.py). Guscio e pezzi sono fatti in Blender (blender/sputnik/ e
// vicini, dal catalogo catalog/negozi/negozi.ts): qui si mettono al loro posto. Misure qui sotto e in
// blender/sputnik/sputnik.py: se cambiano, cambiano in tutti e due.

/** altezza del soffitto da terra */
const H = 3.4;
/** spessore dei muri */
const T = 0.25;
/** il pavimento è rialzato: due scalini da 10 cm e il gradino del portico */
const FL = 0.3;
/** la facciata è arretrata di 1,4 m dal filo della pianta: davanti ci stanno gradino e scalini */
const RECESS = 1.4;
/** la porta: centro e larghezza del passaggio. Dalla strada si guarda verso +z: -x è a destra */
const DOOR_X = -2.4;
const DOOR_W = 1.4;
const DOOR_H = 2.3;
/** le vetrine: dove, e che cartellone hanno */
const WINDOWS: [number, string][] = [
  [4.6, 'carne'],
  [0.9, 'prodotti'],
  [-5.3, 'gelati'],
];
const SILL = FL + 0.8;

const CONCRETE: RGB = [0.55, 0.54, 0.5];
const LAMP: RGB = [1, 0.97, 0.9];

/**
 * Costruisce lo Sputnik: `ctx` per il fuori, `inner` per il dentro (plastilina più ferma, come nelle
 * case). È aperto solo di giorno: in `day` quello che c'è solo da aperto (Filipp, le luci accese), in
 * `night` quello che c'è solo da chiuso (la porta sbarrata, le plafoniere spente); city.ts mostra l'uno o
 * l'altro e accende il collisore della porta. Restituisce dove guardare per parlare col cassiere e la porta.
 */
export function buildMarket(
  ctx: BuildContext,
  inner: BuildContext,
  day: BuildContext,
  night: BuildContext,
) {
  const X = (lx: number) => MARKET.x + lx;
  const Z = (lz: number) => MARKET.z + lz;
  const hw = MARKET.w / 2;
  const hd = MARKET.d / 2;
  /** filo esterno della facciata */
  const FZ = -hd + RECESS;
  const rnd = mulberry32(hashSeed(CITY_SEED, 'sputnik'));
  /** verso la strada (-z): il davanti degli asset (+x) gira di un quarto */
  const OUT = Math.PI / 2;
  // ---- il guscio, fatto in Blender (blender/sputnik/): fuori coi muri e i collisori, dentro (pavimento,
  // muri bianchi, retro dei cartelloni), e di notte la porta sbarrata con le plafoniere spente ----
  stampAsset(ctx, 'sputnik', X(0), 0, Z(0), 0, { variant: 'fuori' });
  stampAsset(inner, 'sputnik', X(0), 0, Z(0), 0, { variant: 'dentro' });
  stampAsset(night, 'sputnik', X(0), 0, Z(0), 0, { variant: 'chiuso' });

  // ---- vetrine, porta, insegna, ringhiere ----
  for (const [x, v] of WINDOWS)
    stampAsset(ctx, 'vetrina-sputnik', X(x), SILL, Z(FZ), OUT, { variant: v });
  stampAsset(ctx, 'porta-sputnik', X(DOOR_X), FL, Z(FZ), OUT);
  stampAsset(ctx, 'insegna-sputnik', X(DOOR_X), FL + 2.78, Z(FZ), OUT);
  for (const x of [5.85, 3.65, 1.45])
    stampAsset(ctx, 'ringhiera-rossa', X(x), FL, Z(FZ - 0.55), OUT, { variant: '2.2' });
  stampAsset(ctx, 'ringhiera-rossa', X(-hw + 0.1), 0.1, Z(FZ - 0.75), 0, { variant: '1.2' });

  // ---- le luci: plafoniere accese di giorno ----
  for (const x of [-4.5, -1.5, 1.5, 4.5])
    for (const z of [-0.8, 1.9]) stampAsset(day, 'plafoniera', X(x), H - 0.02, Z(z), 0);
  for (const x of [-3, 3]) addLight(day, X(x), H - 0.5, Z(0.6), LAMP, 1.2, 8);

  // ---- dentro: la cassa a destra di chi entra, Filipp dietro; banchi frigo in fila, scaffali ai muri ----
  const [cashX, , cashZ] = MARKET_CASHIER;
  // le persone guardano verso -z: girato di un quarto, Filipp guarda i clienti (+x)
  stampAsset(inner, 'cassa-bilancia', cashX + 1, FL, cashZ, 0);
  FIGURES.push({ id: 'filipp-rotonov', x: cashX, y: FL, z: cashZ, yaw: -Math.PI / 2, shop: true });
  const SHELF = T + 0.18;
  for (const x of [5.4, 3, 0.6, -1.8])
    stampAsset(inner, 'scaffale-alimentari', X(x), FL, Z(hd - SHELF), OUT, { rnd });
  for (const z of [-1, 1.4]) {
    stampAsset(inner, 'scaffale-alimentari', X(-hw + SHELF), FL, Z(z), 0, { rnd });
    stampAsset(inner, 'scaffale-alimentari', X(hw - SHELF), FL, Z(z), Math.PI, { rnd });
  }
  // sotto le due vetrine lontane dalla cassa, mobiletti bassi contro la facciata
  for (const x of [0.9, 4.6])
    stampAsset(inner, 'scaffale-alimentari', X(x), FL, Z(FZ + SHELF), -OUT, {
      variant: 'basso',
      rnd,
    });
  for (const x of [4, 2, 0]) stampAsset(inner, 'banco-frigo', X(x), FL, Z(2.4), OUT, { rnd });
  stampAsset(inner, 'frigo', X(-hw + 0.75), FL, Z(3.1), 0);
  for (const [x, v] of [
    [-1.7, 'angurie'],
    [-2.5, 'uva'],
  ] as const)
    stampAsset(inner, 'cassetta-frutta', X(x), FL, Z(2.4), 0, { variant: v, rnd });

  // ---- fuori: l'aiuola di sassi, le angurie, la bici di Filipp, il cassonetto sul retro ----
  lot(ctx.decal, [X(-hw), X(hw), Z(-hd - 4), Z(-hd)], 0.03, CONCRETE, 'lastre');
  stampAsset(ctx, 'aiuola-sassi', X(5), 0, Z(FZ - 1), -OUT, { rnd });
  stampAsset(ctx, 'gabbia-angurie', X(hw + 1.6), 0, Z(-1.2), Math.PI / 2, { rnd });
  stampAsset(ctx, 'bicicletta', X(-hw - 1), 0, Z(FZ - 0.9), OUT, {
    colors: { telaio: [0.6, 0.12, 0.1] },
  });
  stampAsset(ctx, 'cassonetto', X(hw + 1.2), 0, Z(hd - 1), Math.PI);

  return {
    /** la testa del cassiere: lì si guarda per comprare */
    cashier: new THREE.Vector3(cashX, FL + 1.5, cashZ),
    /** il collisore della porta chiusa: acceso solo di notte */
    door: ctx.phys.box(X(DOOR_X), FL + DOOR_H / 2, Z(FZ), DOOR_W / 2, DOOR_H / 2, 0.12),
  };
}
