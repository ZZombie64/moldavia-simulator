import type { RGB } from '../../../render/clay';
import { defineAssets, type AssetDef } from '../../kit';

// Il colpo alla banca di Navi (docs/colpo-banca.md): quello che c'è dentro la banca, l'oro, le armi 9mm, gli attrezzi, la
// lavagna del garage e le tre guardie. Tutto in Blender (blender/banca/banca.py, blender/gente/gente.py).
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
  model('porta-caveau', 'Porta tonda del caveau: anta, volante e perni si muovono', 'palazzo'),
  model('porta-blindata', 'Porta di ferro con lo spioncino, l’anta gira', 'palazzo'),
  model('cancello-sbarre', 'Cancello interno a sbarre, l’anta gira', 'palazzo'),
  model('sportello-banca', 'Sportello della banca col vetro, un modulo di 2 m', 'soggiorno'),
  model('colonna-banca', 'Colonna di marmo dell’atrio', 'soggiorno'),
  model('paletto-cordone', 'Paletti d’ottone col cordone rosso', 'soggiorno'),
  model('banco-moduli', 'Tavolo alto dei moduli, con le penne', 'soggiorno'),
  model('tabellone-cambi', 'Tabellone dei cambi (a muro)', 'soggiorno'),
  model('telecamera-banca', 'Telecamera a muro, la testa gira; intera o rotta', 'palazzo', [
    '',
    'rotta',
  ]),
  model('quadro-allarme', 'Quadro dell’allarme coi fili (a muro)', 'palazzo'),
  model('sirena-allarme', 'Campana dell’allarme col lampeggiante (a muro)', 'palazzo'),
  model('tastierino', 'Tastierino del codice (a muro)', 'palazzo'),
  model('monitor-guardie', 'Parete di monitor delle guardie', 'soggiorno'),
  model('cassette-sicurezza', 'Parete di cassette di sicurezza', 'soggiorno'),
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
  gun('mitraglietta9', 'Mitraglietta 9mm dell’Armato'),
  model('munizioni9', 'Scatola di 9mm', 'garage'),
  model('sacco-cadavere', 'Sacco nero chiuso con dentro qualcuno', 'garage'),
  model('scatola-sacchi', 'Scatolone dei sacchi neri, aperto', 'garage'),
  model('trapano-caveau', 'Trapano da caveau sul treppiede: la punta gira', 'garage'),
  model('mazzo-chiavi', 'Mazzo di chiavi', 'garage'),
  model('biglietto-codice', 'Biglietto col codice del caveau', 'garage'),
  model('medicazione', 'Cassetta del pronto soccorso', 'garage'),
  {
    id: 'auto-fuga',
    name: 'Auto della fuga: due volumi squadrata degli anni 80 (senza ruote né volante)',
    cat: 'veicoli',
    slots: { carrozzeria: [0.5, 0.1, 0.11] },
    build: (k) => k.model('auto-fuga'),
  },
  model('auto-fuga-ruota', "Ruota dell'auto della fuga, con la coppa di plastica", 'veicoli'),
  model('auto-fuga-volante', "Volante a una razza dell'auto della fuga", 'veicoli'),
  model('van-armi', 'Furgone delle armi: FRIGO-SERVIS, con le casse dietro', 'veicoli'),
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
]);
