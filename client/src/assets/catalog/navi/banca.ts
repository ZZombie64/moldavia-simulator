import type { RGB } from '../../../render/clay';
import { defineAssets, type AssetDef } from '../../kit';

// Il colpo alla banca di Navi (docs/colpo-banca.md): quello che c'è dentro la banca, l'oro, le armi 9mm, gli attrezzi, la
// lavagna del garage, le guardie e l'assalto. Tutto in Blender (blender/banca/*.py, blender/gente/gente.py).
// Davanti +x; armi e guardie −z.

const model = (id: string, name: string, cat: AssetDef['cat'], variants?: string[]): AssetDef => ({
  id,
  name,
  cat,
  variants,
  build: (k) => k.model(id),
});
const gun = (id: string, name: string, variants?: string[]): AssetDef => ({
  ...model(id, name, 'garage', variants),
  front: '-z',
});

const SKIN: RGB[] = [
  [0.86, 0.66, 0.53],
  [0.8, 0.6, 0.47],
  [0.9, 0.71, 0.6],
];
const guard = (kind: string, name: string, capelli: RGB, maglia: RGB): AssetDef => ({
  id: `guardia-banca-${kind}`,
  name,
  cat: 'persone',
  front: '-z',
  build(k) {
    Object.assign(k.c, { capelli, maglia, sotto: [0.13, 0.14, 0.18] });
    k.c.pelle ??= k.pick(SKIN);
    k.model('guardia-banca', kind);
  },
});

export const BANCA = defineAssets([
  // municipio, chiesa e mercato (blender/navi/interni.py), messi da world/navi/interni.ts
  model(
    'iconostasi',
    'Iconostasi: porte regali, tre file di santi, la porticina aperta',
    'palazzo',
  ),
  model('candelabro-chiesa', 'Candelabro a sabbia con le candele accese', 'palazzo'),
  model('leggio-chiesa', 'Leggio col drappo e l’icona della festa', 'palazzo'),
  model('altare-chiesa', 'Altare col tabernacolo e il vangelo', 'palazzo'),
  model('banco-candele', 'Banco delle candele con la cassetta delle offerte', 'palazzo'),
  model('scrivania-sindaco', 'Scrivania del sindaco, con la lampada verde', 'soggiorno'),
  model('ritratto-sindaco', 'Ritratto del sindaco con la fascia (a muro)', 'soggiorno'),
  model('porta-caveau', 'Porta tonda del caveau: anta, volante e perni si muovono', 'palazzo'),
  model('porta-blindata', 'Porta di ferro con lo spioncino, l’anta gira', 'palazzo'),
  model('porta-corazzata', 'Porta corazzata del corridoio, da trapanare', 'palazzo'),
  model('lacrimogeno', 'Bomboletta di lacrimogeno', 'garage'),
  model(
    'grata-soffitto',
    'Grata di ventilazione del soffitto: il telaio, e la grata che cade',
    'palazzo',
    ['telaio', 'grata'],
  ),
  model('varco-muro', 'Muro fatto saltare: le crepe, il buco, un coccio', 'palazzo', [
    'aperto',
    'crepe',
    'coccio',
  ]),
  model('cancello-sbarre', 'Cancello interno a sbarre, l’anta gira', 'palazzo'),
  model('sportello-banca', 'Sportello della banca col vetro, un modulo di 2 m', 'soggiorno'),
  model(
    'vetro-sportello',
    'Vetro dello sportello rotto da uno sparo, e la scheggia che vola',
    'soggiorno',
    ['rottoa', 'rottob', 'rottoc', 'scheggia', 'oblo'],
  ),
  model('colonna-banca', 'Colonna di marmo dell’atrio', 'soggiorno'),
  model('paletto-cordone', 'Paletti d’ottone col cordone rosso', 'soggiorno'),
  model('banco-moduli', 'Tavolo alto dei moduli, con le penne', 'soggiorno'),
  model('tabellone-cambi', 'Tabellone dei cambi (a muro)', 'soggiorno'),
  // l'arredo (blender/banca/arredi.py), messo da heist/arredo.ts
  model('panca-banca', 'Panca d’attesa imbottita', 'soggiorno'),
  model('finestra-banca', 'Finestra con l’inferriata e le tende di velluto (a muro)', 'soggiorno'),
  model('orologio-banca', 'Orologio tondo (a muro)', 'soggiorno'),
  model('lampadario-banca', 'Lampadario d’ottone a otto globi', 'soggiorno'),
  model('mobile-cassa', 'Mobiletto degli impiegati, con la contabanconote', 'soggiorno'),
  model('sgabello-cassa', 'Sgabello dell’impiegato', 'soggiorno'),
  model('insegne-sportelli', 'Numeri dei sette sportelli, luminosi', 'soggiorno'),
  model('scaffale-archivio', 'Scaffalatura dell’archivio, coi faldoni', 'soggiorno'),
  model('scaffale-contanti', 'Scaffale del caveau: banconote, monete, sacchetti', 'soggiorno'),
  model('sacchi-monete', 'Sacchi di monete sul bancale', 'soggiorno'),
  model('tavolo-cassette', 'Tavolo dove si aprono le cassette', 'soggiorno'),
  model('armadietti-guardie', 'Armadietti delle guardie, uno aperto', 'soggiorno'),
  model('ritratto-fondatore', 'Ritratto del fondatore (a muro)', 'soggiorno'),
  model('libreria-direzione', 'Libreria di noce della direzione', 'soggiorno'),
  model('fotocopiatrice', 'Fotocopiatrice d’ufficio', 'soggiorno'),
  model('manifesti-banca', 'Tre manifesti della banca (a muro)', 'soggiorno'),
  model('antincendio-banca', 'Estintore e manichetta (a muro)', 'soggiorno'),
  model('tubi-banca', 'Condotto e tubi al soffitto, 4 m', 'soggiorno'),
  model('carrello-valori', 'Carrello dei portavalori', 'soggiorno'),
  model('tavolo-guardie', 'Tavolo delle guardie: tè, carte, radiolina', 'soggiorno'),
  model('palma-banca', 'Palma nel vaso di marmo', 'soggiorno'),
  model('telecamera-banca', 'Telecamera a muro, la testa gira; intera o rotta', 'palazzo', [
    '',
    'rotta',
  ]),
  model('quadro-allarme', 'Quadro dell’allarme coi fili (a muro)', 'palazzo'),
  model('sirena-allarme', 'Campana dell’allarme col lampeggiante (a muro)', 'palazzo'),
  model('tastierino', 'Tastierino del codice (a muro)', 'palazzo'),
  model('monitor-guardie', 'Parete di monitor delle guardie', 'soggiorno'),
  // la camera delle cassette (blender/banca/cassette.py)
  model(
    'cassette-sicurezza',
    'Parete di cassette numerate; «forzare» ha due nicchie',
    'soggiorno',
    ['a', 'b', 'c', 'forzare'],
  ),
  model('cancellata-cassette', 'Cancellata d’ottone e ferro, 8,7 m col varco', 'palazzo'),
  model('tavolo-consulta', 'Tavolo di consultazione delle cassette, con gli sgabelli', 'soggiorno'),
  model('lampada-consulta', 'Lampada a tre campane verdi (dal soffitto)', 'soggiorno'),
  model('banco-registro', 'Banco del registro, con la bacheca delle chiavi', 'soggiorno'),
  model('lingotto-oro', 'Lingotto d’oro', 'garage'),
  model('pila-lingotti', 'Carrello coi lingotti: pieno, a metà, pochi, vuoto', 'garage', [
    'piena',
    'meta',
    'poca',
    'vuota',
  ]),
  model('samovar-oro', 'Samovar d’oro col grappolo', 'garage'),
  model('teca-samovar', 'Teca del samovar, intera o rotta', 'garage', ['intera', 'rotta']),
  model('borsone', 'Borsone per i lingotti, vuoto o pieno', 'garage', ['vuoto', 'pieno']),
  gun('pistola9', 'Pistola 9mm: carrello, caricatore e grilletto si muovono'),
  gun('silenziatore9', 'Silenziatore del tornitore'),
  gun('freno9', 'Freno di bocca della pistola'),
  gun('frenomitra9', 'Freno di bocca della mitraglietta'),
  // i mirini del tornitore (blender/banca/mirini.py)
  gun('mirino9', 'Mirino a punto rosso della pistola'),
  gun('olografico9', 'Mirino olografico della mitraglietta'),
  gun('mitraglietta9', 'Mitraglietta 9mm dell’Armato'),
  model('munizioni9', 'Scatola di 9mm', 'garage'),
  model('sacco-cadavere', 'Sacco nero chiuso con dentro qualcuno', 'garage'),
  model('scatola-sacchi', 'Scatolone dei sacchi neri, aperto', 'garage'),
  model('trapano-caveau', 'Trapano da caveau sul treppiede: la punta gira', 'garage'),
  model('trapano-vecchio', 'Trapano da caveau vecchio e arrugginito', 'garage'),
  model('mazzo-chiavi', 'Mazzo di chiavi', 'garage'),
  model('biglietto-codice', 'Biglietto col codice del caveau', 'garage'),
  model('medicazione', 'Cassetta del pronto soccorso', 'garage'),
  // il colpo in silenzio (docs/colpo-silenzioso.md)
  model(
    'cassone-banca',
    'Cassone dei registri vecchi: ci sta un sacco, il coperchio si alza',
    'garage',
  ),
  model('leva-raggi', 'Leva a coltello dei raggi (a muro)', 'palazzo'),
  model('emettitore-raggi', 'Colonnina dei raggi, tre occhi rossi', 'palazzo'),
  model('tessera-banca', 'Tessera del cancello, col laccetto', 'garage'),
  model('cercapersone', 'Cercapersone delle guardie', 'garage'),
  model('armadio-elettrico', 'Armadio dei quadri elettrici', 'palazzo'),
  model('cassetta-banca', 'Sportello di una cassetta di sicurezza, chiuso o forzato', 'palazzo', [
    '',
    'aperta',
  ]),
  model('banco-conta', 'Banco dove si contano i soldi', 'soggiorno'),
  {
    id: 'auto-fuga',
    name: 'Auto della fuga: due volumi squadrata degli anni 80 (senza ruote né volante)',
    cat: 'veicoli',
    slots: { carrozzeria: [0.5, 0.1, 0.11] },
    build(k) {
      k.model('auto-fuga');
      k.model('sotto-mezzi', 'fuga');
    },
  },
  {
    // sopra l'auto della fuga, stesso sistema: "presa" sta sul cofano (tag "cofano"), "spoiler" sul portellone ("baule")
    id: 'auto-fuga-kit',
    name: "Kit sportivo dell'auto della fuga",
    cat: 'veicoli',
    slots: { carrozzeria: [0.5, 0.1, 0.11] },
    variants: ['spoiler', 'minigonne', 'paraurti', 'paraurti-dietro', 'presa'],
    build: (k) => k.model('auto-fuga-kit'),
  },
  model(
    'auto-fuga-ruota',
    "Ruota dell'auto della fuga: coppa di plastica, o cerchi in lega",
    'veicoli',
    ['', 'sportive', 'lega', 'corsa'],
  ),
  model('auto-fuga-volante', "Volante a una razza dell'auto della fuga", 'veicoli'),
  {
    ...model('van-armi', 'Furgone delle armi: FRIGO-SERVIS, con le casse dietro', 'veicoli'),
    build(k) {
      k.model('van-armi');
      k.model('sotto-mezzi', 'van-armi');
    },
  },
  model('van-armi-interni', 'Interni del furgone: cabina, paratia e casse', 'veicoli'),
  model('van-armi-quadro', 'Quadro del furgone, la lancetta gira', 'veicoli'),
  model('van-armi-volante', 'Volante del furgone', 'veicoli'),
  gun('tornitore', 'Il tornitore della fabbrica, coi silenziatori'),
  model('lavagna-colpo', 'Bacheca del colpo: una foto per ogni setup fatto', 'garage'),
  guard(
    'vecchio',
    'Guardia della banca: il vecchio con le chiavi',
    [0.7, 0.68, 0.64],
    [0.42, 0.52, 0.68],
  ),
  guard(
    'giovane',
    'Guardia della banca: il giovane con la torcia',
    [0.3, 0.2, 0.12],
    [0.42, 0.52, 0.68],
  ),
  guard('capo', 'Guardia della banca: il capo in giacca', [0.12, 0.09, 0.07], [0.14, 0.17, 0.27]),
  guard(
    'milite',
    'Milizia: la truppa che arriva con l’allarme',
    [0.18, 0.12, 0.08],
    [0.22, 0.23, 0.34],
  ),
  guard(
    'assalto',
    'Milizia: la squadra d’assalto, elmetto e corpetto',
    [0.18, 0.12, 0.08],
    [0.17, 0.19, 0.18],
  ),
  // l'assalto (blender/banca/assalto.py): le due guardie pesanti e le loro cose
  guard(
    'scudo',
    'Milizia: il milite pesante, visiera abbassata e protezioni',
    [0.18, 0.12, 0.08],
    [0.17, 0.18, 0.27],
  ),
  // a viso scoperto: la piastra del viso è `visiera-tank`, appesa al tag "testa"
  guard(
    'tank',
    'Milizia: il tank, corazza a piastre ed elmo integrale',
    [0.12, 0.09, 0.07],
    [0.13, 0.14, 0.13],
  ),
  // origine = il perno della testa: si aggiunge a tags.testa senza spostarla
  gun('visiera-tank', 'La piastra del viso del tank, che salta via'),
  // alto 1.15, largo 0.62; origine e punto "impugnatura" sulla maniglia, la faccia di fuori verso −z
  gun('scudo-antisommossa', 'Scudo antisommossa: intero, crepato, spaccato, e il coccio che vola', [
    'intero',
    'crepato',
    'rotto',
    'scheggia',
  ]),
  // tag "canne" (gira attorno a z), punti "bocca", "finestra" (i bossoli) e "mano" (la maniglia di sopra)
  gun('mitragliatrice-tank', 'Mitragliatrice a sei canne del tank'),
  // di traverso: larghi lungo z, si arriva da ±x
  model('blocco-pesante', 'Camion della milizia messo di traverso, 7 m', 'veicoli'),
  model('blocco-leggero', 'Transenne e cavalletto da sfondare, 5.6 m', 'veicoli', ['', 'rotto']),
  model('striscia-chiodata', 'Striscia chiodata, 5 m', 'veicoli'),
]);
