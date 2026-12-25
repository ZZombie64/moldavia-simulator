import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { lot } from '../spiazzo';
import { PLACES } from './plan';

// Gli angoli del quartiere che erano rimasti prato (Phil, 25 dicembre: «guarda se ci sono parti vuote»): lo
// sfasciacarrozze dietro all'1, il luna park chiuso dietro al 6, il cortile dietro al 5, la spiaggetta sul lago, gli
// orti di sotto oltre il fosso, il noceto a ovest. Il posto e quanto è grande stanno in pianta.json («luoghi»): da lì il
// terreno si spiana, gli alberi a caso girano al largo e la cartina li disegna. Qui solo i modelli; niente si muove.

const E = 0,
  N = Math.PI / 2,
  W = Math.PI,
  S = -Math.PI / 2;

const SAND: RGB = [0.62, 0.54, 0.38];
const CINDER: RGB = [0.34, 0.31, 0.28];

const place = (name: string) => {
  const p = PLACES.find((q) => q.name === name);
  if (!p) throw new Error(`in pianta.json manca il posto «${name}»`);
  return { x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2 };
};

export function buildAngoli(ctx: BuildContext, rnd: () => number) {
  /** le cose piccole: da lontano non si disegnano */
  const near: BuildContext = ctx.detail ? { ...ctx, clay: ctx.detail } : ctx;
  const to =
    (c: BuildContext) =>
    (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}, up = 0) =>
      stampAsset(c, id, x, ctx.heightAt(x, z) + up, z, yaw, { rnd, ...o });
  const put = to(ctx);
  const small = to(near);
  /** una fila di pezzi lunghi `step` da a a b; `skip`: dove si passa */
  const row = (
    id: string,
    [ax, az]: [number, number],
    [bx, bz]: [number, number],
    step: number,
    variant: () => string,
    skip: (x: number, z: number) => boolean = () => false,
  ) => {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / step);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const [x, z] = [ax + (bx - ax) * t, az + (bz - az) * t];
      if (!skip(x, z)) put(id, x, z, Math.atan2(bx - ax, bz - az), { variant: variant() });
    }
  };
  const planks = () => (rnd() < 0.25 ? 'rotto' : 'dritto');
  const RUST: RGB[] = [
    [0.5, 0.3, 0.22],
    [0.42, 0.44, 0.4],
    [0.3, 0.38, 0.48],
    [0.62, 0.56, 0.42],
  ];

  // --- lo sfasciacarrozze: le berline che la strada non vuole più
  {
    const { x0, x1, z0, z1 } = place('Sfasciacarrozze');
    /** una carcassa: la berlina senza ruote con la ruggine sopra, seduta per terra o su un'altra */
    const wreck = (x: number, z: number, yaw: number, c: number, up = 0) => {
      put('berlina', x, z, yaw, { variant: 'banda', colors: { carrozzeria: RUST[c]! } }, up - 0.2);
      put('berlina-scassata', x, z, yaw, {}, up - 0.2);
    };
    row(
      'muro-cemento',
      [x0, z1],
      [x1, z1],
      3,
      () => (rnd() < 0.4 ? 'scritto' : 'intero'),
      (x) => Math.abs(x + 150) < 4.5,
    );
    row('recinzione-rete', [x0, z0], [x0, z1], 4, () => (rnd() < 0.3 ? 'bucata' : 'intera'));
    wreck(-140.5, -179, 0.12, 0);
    wreck(-140.7, -179.2, 0.2, 2, 1.12);
    wreck(-146.5, -178.6, 1.4, 1);
    wreck(-156.2, -179.4, -0.1, 3);
    wreck(-156, -179.2, 0.08, 0, 1.12);
    wreck(-174, -166.5, 0.5, 2);
    put('macchina-mattoni', -162.8, -178.4, 1.3);
    put('macchina-mattoni', -138.6, -166.4, W + 0.2);
    put('auto-telo', -169, -179, N);
    put('container', -125.5, -180.2, E, { variant: 'ruggine' });
    put('baracca-cantiere', -124.6, -170.5, W);
    small('griglia-bidone', -131.4, -172.6, 0.4);
    small('divano-sfondato', -131.2, -169.4, S, { colors: { stoffa: [0.4, 0.3, 0.2] } });
    // il tè del guardiano, per terra accanto al fuoco
    small('bollitore', -130.2, -171.4, 1.2);
    small('barattolo', -130.6, -171);
    put('cuccia', -130.6, -165, W);
    put('lampione-cortile', -145, -163.4, N, { variant: 'cappello' });
    for (const [x, z] of [
      [-150.6, -179.6],
      [-165.2, -170.4],
      [-177.4, -176],
      [-134.2, -180.6],
      [-160.4, -165.2],
    ] as const)
      put('mucchio-rottami', x, z, rnd() * 6);
    for (const [x, z] of [
      [-152, -176.4],
      [-153, -177.2],
      [-168.4, -165.4],
      [-133.4, -176.6],
      [-178, -171],
    ] as const)
      small('gomme', x, z, rnd() * 6);
    small('tanica', -143.4, -174.8, 1);
    for (const [x, z] of [
      [-147, -170.6],
      [-162, -172.4],
    ] as const)
      stampAsset(ctx, 'macchie-olio', x, ctx.heightAt(x, z) + 0.02, z, rnd() * 6, { rnd });
  }

  // --- il luna park: chiuso dal 1991, nessuno è mai venuto a riprenderselo
  {
    const { x0, z0, z1 } = place('Luna park chiuso');
    row('steccato-villetta', [x0, z0], [x0, z1], 2, planks, (_, z) => Math.abs(z + 146) < 2.6);
    row('steccato-villetta', [x0, z1], [x0 + 46, z1], 2, planks);
    put('cancello', x0, -147.4, 0.5, { variant: 'scardinato' });
    put('edicola', x0 + 3.6, -150.4, S, { variant: 'chiusa' });
    small('bacheca-manifesti', x0 + 1.4, -143, E);
    lot(ctx.decal, [x0 + 1, 176, -148, -144], 0.03, CINDER, 'terra');
    lot(ctx.decal, [153, 157, -166, -148], 0.03, CINDER, 'terra');
    // la giostra grande, dentro al suo giro di cordoli
    const [gx, gz] = [145, -161];
    put('giostra-girevole', gx, gz, 0.4, { scale: 2.1 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      put('cordolo', gx + Math.cos(a) * 4.5, gz + Math.sin(a) * 4.5, -a, {
        variant: rnd() < 0.3 ? 'rotto' : rnd() < 0.25 ? 'interrato' : 'sano',
      });
    }
    // il tendone dell'autoscontro, con le lampadine spente
    put('tendone', 156, -174, E, { variant: 'spente' });
    for (const [x, z, yaw, c] of [
      [153.2, -174.6, 0.6, 0],
      [158.4, -173.2, 2.4, 2],
    ] as const)
      put('barca-remi', x, z, yaw, { scale: 0.62, colors: { vernice: RUST[c]! } }, 0.12);
    put('razzo-giochi', 166, -160.5, N);
    put('castello-scivolo', 172, -172, W);
    // il tiro a segno: si vincevano i cigni
    put('banco-mercato', 163.5, -150.6, S);
    for (const [x, z, yaw] of [
      [168, -151, 2],
      [170, -152.4, 2.4],
      [172.2, -153.2, 2.2],
    ] as const)
      small('cigno-copertone', x, z, yaw);
    small('panchina', 150.4, -152.6, 0.7, { variant: 'ribaltata' });
    small('panchina', 159.4, -163.6, 2.2, { variant: 'ribaltata' });
    small('panchina', 150.6, -166.8, N);
    small('cestino', 152, -149.6, 0, { variant: 'bruciato' });
    small('cestino', 159.4, -149.8, 0, { variant: 'traboccante' });
    put('lampione-cortile', 152, -156, E, { variant: 'spento' });
    put('lampione-cortile', 159, -168.6, W, { variant: 'senza-testa' });
    put('container', 175.4, -161, N, { variant: 'verde' });
    put('cumulo-macerie', 139, -175, 0.8);
    put('albero', 138.4, -168.4, 1, { variant: 'spoglio' });
    put('albero', 164.6, -178, 2, { variant: 'spoglio' });
    put('albero', 176.6, -145.4, 0, { variant: 'salice' });
    small('gomme', 148.2, -175.6);
  }

  // --- dietro al 5: i box del palazzo e il posto dove si gioca a domino fino a tardi
  {
    const TIN: RGB[] = [
      [0.34, 0.42, 0.4],
      [0.5, 0.3, 0.22],
      [0.3, 0.38, 0.5],
      [0.5, 0.48, 0.4],
    ];
    TIN.forEach((lamiera, i) =>
      put('box-lamiera', -7 + i * 3.4, -179.4, S, { colors: { lamiera } }),
    );
    stampAsset(ctx, 'macchie-olio', -2, ctx.heightAt(-2, -173) + 0.02, -173, 1, { rnd });
    put('altalena', 11, -178.6, N);
    put('pergola', 20, -176, E);
    put('tavolo-domino', 25.6, -175.6, 0.1);
    small('panchina', 16.2, -172, S);
    put('lampione-cortile', 28.6, -171.4, S, { variant: 'cappello' });
    put('stendipanni', 35, -173, N);
    put('stendipanni', 35, -176.4, N);
    put('battitappeti', 42, -175, 0);
    put('orto', 49, -179.6);
    put('serra', 49, -174, E);
    small('bidone-pioggia', 45, -177);
    // l'orto ha il suo cancelletto: le galline del vicino entrano lo stesso
    row('steccato-villetta', [44, -176.6], [54, -176.6], 2, planks, (x) => Math.abs(x - 47) < 1);
    put('cancello', 46.8, -176.6, N, { variant: 'pedonale' });
    small('gallina', 46.2, -171.8, 1, { variant: 'rossa' });
    small('gallina', 44.4, -173.4, 3.4, { variant: 'nera' });
  }

  // --- la spiaggetta: il mare di chi non ha il mare
  {
    const { z0, z1 } = place('Spiaggetta');
    lot(ctx.decal, [178.5, 189.6, z0 + 2, z1 - 2], 0.03, SAND, 'terra');
    // il pontile ha l'origine a riva e corre verso il largo
    stampAsset(ctx, 'pontile', 195.4, -1.2, 100, E, { rnd });
    put('barca-remi', 186.4, 88.6, 0.5);
    put('barca-remi', 186.6, 94.6, -0.2);
    put('lampione-cortile', 185, 104.4, E, { variant: 'cappello' });
    // appeso al palo: origine sul gancio
    stampAsset(near, 'salvagente', 185.12, ctx.heightAt(185, 104.4) + 1.75, 104.4, E, { rnd });
    put('tavolino-ombrellone', 182, 97, 0.6);
    put('tavolino-ombrellone', 183, 112, 1.6);
    small('panchina', 179.4, 104, E);
    small('panchina', 179.8, 89.8, E, { variant: 'cemento' });
    small('panchina', 181.6, 117.6, 0.8, { variant: 'ribaltata' });
    small('vestiti-terra', 185.4, 109.2, 0.5);
    small('cassetta-frutta', 181.6, 109.8, 0.4, { variant: 'angurie' });
    small('griglia-bidone', 176.2, 97.6, E);
    small('lattine-sparse', 178, 95.4, 1);
    small('cestino', 178.8, 101.6, 0, { variant: 'traboccante' });
    put('capanno', 173, 110, E, { variant: 'aperto' });
    put('latrina', 172.6, 119, E);
    for (const [x, z] of [
      [174, 82],
      [184.6, 80.6],
      [186, 119],
      [174.4, 89.4],
    ] as const)
      put('albero', x, z, rnd() * 6, { variant: 'salice' });
  }

  // --- gli orti di sotto, oltre il fosso: ci si arriva solo dal ponte della strada
  {
    const { x0, x1, z0 } = place('Orti di sotto');
    row('steccato-villetta', [x0, z0], [x1, z0], 2, planks, (x) => Math.abs(x + 49) < 1.2);
    put('cancello', -49, z0, N, { variant: 'pedonale' });
    for (const x of [-69, -60, -36]) for (const z of [177.6, 183]) put('orto', x, z);
    put('capanno', -53, 183.4, N, { variant: 'aperto' });
    put('serra', -44.6, 183, E);
    put('pozzo', -45, 177.2);
    put('latrina', -30.6, 184.6, W);
    small('bidone-pioggia', -55.4, 180.6);
    small('catasta-legna', -49, 184.6, N);
    small('panchina', -53.6, 176.6, S, { variant: 'cemento' });
    put('forno-cortile', -41, 184.8, N);
  }

  // --- il noceto: le noci sono di tutti, cioè di chi arriva prima
  {
    const { x0, x1, z0, z1 } = place('Noceto');
    for (let x = x0 + 3; x < x1; x += 7)
      for (let z = z0 + 3; z < z1; z += 7.4)
        if (rnd() < 0.88) put('noce', x + rnd(), z + rnd(), rnd() * 6);
    small('carretto-mano', -172.6, -115.4, 0.6);
    small('cassetta-frutta', -174.4, -114.6, 0.2, { variant: 'uva' });
    small('panchina', -165.4, -108, W, { variant: 'cemento' });
  }
}
