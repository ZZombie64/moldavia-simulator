import type { RGB } from '../../../render/clay';
import { defineAssets, type AssetDef } from '../../kit';

// Navi, la città sull'acqua (docs/design.md, «Navi, la città sull'acqua»; docs/persone-nuove.md, «Navi, la città
// sull'acqua: modelli»), in Blender: le navi in blender/navi/navi.py, il molo, i ponti e le barche in
// blender/navi/molo.py, la roba di bordo e il contrabbando in blender/navi/roba.py, le persone in
// blender/persona/gente_navi.py. Solo i modelli: il quartiere nel gioco lo monta chi ci lavora. Le navi e le barche
// hanno l'origine al pelo dell'acqua e la prua a +x; le persone guardano -z.

/** i colori delle persone di Navi (slot di persone.py) */
const PEOPLE: Record<string, Record<string, RGB>> = {
  // maglione blu, pantaloni di tela, berretto di lana rosso
  barcaiolo: {
    pelle: [0.8, 0.58, 0.46],
    maglia: [0.18, 0.24, 0.4],
    sotto: [0.32, 0.3, 0.24],
    capelli: [0.55, 0.15, 0.12],
  },
  // giaccone cerato giallo, berretto di lana grigio
  pescatore: {
    pelle: [0.82, 0.6, 0.48],
    maglia: [0.85, 0.7, 0.2],
    sotto: [0.25, 0.27, 0.3],
    capelli: [0.4, 0.4, 0.4],
  },
  // la maglia a righe è bianca sotto le righe blu; la giacca da lavoro è scura
  'vecchio-marinaio': {
    pelle: [0.8, 0.58, 0.48],
    maglia: [0.92, 0.91, 0.87],
    sotto: [0.2, 0.2, 0.24],
    capelli: [0.82, 0.81, 0.78],
  },
  // la divisa blu scuro
  'capitano-porto': {
    pelle: [0.86, 0.64, 0.54],
    maglia: [0.12, 0.14, 0.24],
    sotto: [0.12, 0.14, 0.24],
    capelli: [0.6, 0.58, 0.56],
  },
  // il cappotto grigio scuro della guardia
  'guardia-porto': {
    pelle: [0.85, 0.65, 0.54],
    maglia: [0.22, 0.24, 0.26],
    sotto: [0.15, 0.16, 0.2],
    capelli: [0.18, 0.13, 0.09],
  },
  // la fufaika verde scuro, i pantaloni di cotone imbottito, il berretto di lana marrone
  'guardiano-ponte': {
    pelle: [0.82, 0.6, 0.5],
    maglia: [0.22, 0.27, 0.22],
    sotto: [0.25, 0.25, 0.24],
    capelli: [0.4, 0.3, 0.2],
  },
};

const person = (id: string, name: string): AssetDef => ({
  id,
  name,
  cat: 'persone',
  front: '-z',
  slots: PEOPLE[id],
  build: (k) => k.model(id),
});

export const NAVI = defineAssets([
  // ------------------------------------------------------------ le navi del porto, dove si ruba (flotta.py)
  {
    // 26 × 7, coperta a 1,4: la stiva (fondo a 0,06) divisa da una paratia, mezza sotto il telone, la scala a poppa e la
    // scaletta a prua; la casetta del marinaio (pezzo porta). Pezzo roba: quello che c'è dentro. Punti: stiva, porta,
    // cuccetta, sirena, passerella_s, passerella_d, scaletta
    id: 'chiatta',
    name: 'Chiatta arrugginita con la stiva e la casetta a poppa',
    cat: 'veicoli',
    build: (k) => k.model('chiatta'),
  },
  {
    // 14 × 5: cabina con due porte, timoneria a vetri di sopra, fumaiolo, copertoni. Punti: porta, timone, cuccetta,
    // passerella_s, passerella_d
    id: 'rimorchiatore',
    name: 'Rimorchiatore con la timoneria e la cabina',
    cat: 'veicoli',
    build: (k) => k.model('rimorchiatore'),
  },
  {
    // 28 × 6,5: il salone a finestroni con la biglietteria, le panche e il bar, porta a poppa e a prua; il ponte di sopra
    // con la timoneria. Punti: porta, salone, timone,
    // scala, passerella_s, passerella_d
    id: 'battello',
    name: 'Battello dei passeggeri col salone e il ponte di sopra',
    cat: 'veicoli',
    build: (k) => k.model('battello'),
  },
  {
    // 50 × 10, coperta a 2: il corridoio con 14 cabine, l'ufficio del commissario e la cambusa con la porta sul lago; sopra
    // il salone, a cui si sale da poppa e da prua, e la plancia. Punti: corridoio, commissario, cambusa, cabina…, plancia,
    // passerella_s, passerella_d
    id: 'nave-crociera',
    name: 'Nave da crociera del fiume, le cabine abitate',
    cat: 'veicoli',
    build: (k) => k.model('nave-crociera'),
  },
  {
    // 12 × 8, coperta a 0,8: la baracca di lamiera (pezzo porta), le reti ad asciugare. Punti: porta, branda,
    // passerella_s, passerella_d
    id: 'pontone',
    name: 'Pontone con la baracca e le reti',
    cat: 'veicoli',
    build: (k) => k.model('pontone'),
  },
  {
    // origine in cima, sul bordo della coperta; scende fino a 0,6 sotto l'acqua. Punti: acqua, bordo
    id: 'scaletta-bordo',
    name: 'Scaletta di ferro per risalire dall’acqua',
    cat: 'strada',
    build: (k) => k.model('scaletta-bordo'),
  },
  {
    // stessa origine della scaletta: ci si arrampica. Punti: acqua, bordo
    id: 'rete-bordo',
    name: 'Rete da carico appesa al fianco',
    cat: 'strada',
    build: (k) => k.model('rete-bordo'),
  },
  // ------------------------------------------------------------ il molo, i ponti, le barche (molo.py)
  {
    // 4,2 verso +x, perno sull'origine (pezzo passerella); alzata = su a 75°. Punto argano
    id: 'passerella',
    name: 'Passerella fra le navi (varianti: giù, alzata)',
    cat: 'strada',
    variants: ['giu', 'alzata'],
    build: (k) => k.model('passerella'),
  },
  {
    // dal bordo della coperta (origine) scende sul molo verso +x: lunga quanto serve a ogni nave
    id: 'passerella-molo',
    name: 'Passerella dalla nave al molo (varianti: nave, rimorchiatore, chiatta, battello, pontone)',
    cat: 'strada',
    variants: ['nave', 'rimorchiatore', 'chiatta', 'battello', 'pontone'],
    build: (k) => k.model('passerella-molo'),
  },
  {
    // pezzo manovella, gira attorno a z; il cavo esce verso +x. Punto manovella
    id: 'argano',
    name: 'Argano a mano della passerella',
    cat: 'strada',
    build: (k) => k.model('argano'),
  },
  {
    // la campata (pezzo ponte) lunga 18 verso +x, larga 7, perno sulla riva; su = alzata a 72°. Punto garitta
    id: 'ponte-levatoio',
    // fermo = solo la spalla coi piloni: la campata la muove il gioco (client/src/game/bridge.ts)
    name: 'Ponte levatoio di ferro coi piloni e la sbarra (varianti: giù, su, fermo)',
    cat: 'strada',
    variants: ['giu', 'su', 'fermo'],
    build(k) {
      if (k.variant !== 'fermo') {
        k.model('ponte-levatoio');
        // le toppe e la riga di mezzo della campata: qui e non nel modello, perché vogliono lo strato che sta sempre
        // davanti (a un centimetro dall'asfalto sfarfallavano). Girano con la campata
        const lay = { layer: 'decal', tag: 'ponte' } as const;
        if (k.variant === 'giu') {
          for (let i = 0; i < 8; i++) {
            const [x, z] = [1 + k.rnd() * 15, -2.9 + k.rnd() * 5.2];
            const [l, w] = [0.6 + k.rnd() * 0.9, 0.4 + k.rnd() * 0.6];
            k.block(x, x + l, 0.03, 0.04, z, z + w, [0.2, 0.2, 0.21], lay);
          }
          for (let x = 0.5; x < 17.5; x += 1.5)
            k.block(x, x + 0.8, 0.04, 0.05, -0.06, 0.06, [0.8, 0.78, 0.7], lay);
        }
        return;
      }
      k.model('ponte-levatoio', 'giu');
      const still = k.parts.filter((p) => p.tag !== 'ponte' && !(p.solid && p.pos[0] > 0));
      k.parts.splice(0, k.parts.length, ...still);
    },
  },
  {
    // 2 × 2, porta a +x (pezzo porta), la leva del ponte (pezzo leva), luce_lampada. Punti: leva, sgabello, porta
    id: 'garitta-ponte',
    name: 'Garitta del guardiano del ponte',
    cat: 'strada',
    build: (k) => k.model('garitta-ponte'),
  },
  {
    // 5 × 5, l'ufficio in basso (pezzo porta), la scala di ferro fuori, il ballatoio a 11, la lanterna col faro
    // (pezzo faro, luce_faro). Punti: porta, cassaforte, ballatoio, faro
    id: 'torre-capitano',
    name: 'Torre del capitano del porto col faro (varianti: acceso, spento)',
    cat: 'strada',
    variants: ['acceso', 'spento'],
    build: (k) => k.model('torre-capitano'),
  },
  {
    // 16 × 8, la serranda a +x (pezzo serranda, sale), la porticina (pezzo porticina), la rampa di carico.
    // Punti: serranda, porticina
    id: 'magazzino-molo',
    name: 'Magazzino di mattoni del molo (varianti: chiuso, aperto)',
    cat: 'strada',
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('magazzino-molo'),
  },
  {
    // 10 verso +x, largo 2, a 0,6 sull'acqua. Punti: barca_s, barca_d, scaletta
    id: 'pontile',
    name: 'Pontile di legno sui pali',
    cat: 'strada',
    build: (k) => k.model('pontile'),
  },
  {
    // pezzi remo_s e remo_d (perno sugli scalmi). Punti: posto, prua
    id: 'barca-remi',
    name: 'Barca di legno a remi',
    cat: 'veicoli',
    build: (k) => k.model('barca-remi'),
  },
  {
    // il fuoribordo a poppa (-x). Punti: guida, posto, motore
    id: 'barca-motore',
    name: 'Barca di lamiera col fuoribordo',
    cat: 'veicoli',
    build: (k) => k.model('barca-motore'),
  },
  {
    // la consolle a vetri, il faro che gira sul tetto (pezzo faro, luce_faro). Punti: guida, faro
    id: 'lancia-guardia',
    name: 'Lancia a motore della guardia del porto (varianti: faro acceso, spento)',
    cat: 'veicoli',
    variants: ['faro-acceso', 'faro-spento'],
    build: (k) => k.model('lancia-guardia'),
  },
  {
    // pezzo manovella. Punto manovella
    id: 'sirena',
    name: 'Sirena di bordo a manovella',
    cat: 'strada',
    build: (k) => k.model('sirena'),
  },
  {
    // 20 × 20, origine al centro al pelo dell'acqua; si ripete. Niente urti
    id: 'acqua-fiume',
    name: 'Acqua del fiume, un pezzo che si ripete',
    cat: 'strada',
    build: (k) => k.model('acqua-fiume'),
  },
  // ------------------------------------------------------------ la roba di bordo e il contrabbando (roba.py)
  {
    id: 'oblo',
    name: 'Oblò d’ottone svitato',
    cat: 'bottino',
    build: (k) => k.model('oblo'),
  },
  {
    // origine sulla staffa, contro il muro
    id: 'campana-bordo',
    name: 'Campana di bordo d’ottone',
    cat: 'bottino',
    build: (k) => k.model('campana-bordo'),
  },
  {
    id: 'bussola',
    name: 'Bussola nella chiesuola d’ottone',
    cat: 'bottino',
    build: (k) => k.model('bussola'),
  },
  {
    id: 'timone',
    name: 'Ruota del timone di legno',
    cat: 'bottino',
    build: (k) => k.model('timone'),
  },
  {
    id: 'cassa-sigarette',
    name: 'Cassa di stecche di sigarette (varianti: chiusa, aperta)',
    cat: 'bottino',
    variants: ['chiusa', 'aperta'],
    build: (k) => k.model('cassa-sigarette'),
  },
  {
    id: 'cassa-vodka',
    name: 'Cassa di vodka nella paglia (varianti: chiusa, aperta)',
    cat: 'bottino',
    variants: ['chiusa', 'aperta'],
    build: (k) => k.model('cassa-vodka'),
  },
  {
    // 2 × 1,4 sul bancale. Punto telone (dove si tira)
    id: 'telone-contrabbando',
    name: 'Casse di contrabbando sotto il telone (varianti: coperto, scoperto)',
    cat: 'bottino',
    variants: ['coperto', 'scoperto'],
    build: (k) => k.model('telone-contrabbando'),
  },
  {
    id: 'caviale',
    name: 'Caviale (varianti: vasetto, latta)',
    cat: 'bottino',
    variants: ['vasetto', 'latta'],
    build: (k) => k.model('caviale'),
  },
  {
    // appeso: origine sul gancio
    id: 'storione',
    name: 'Storione affumicato appeso',
    cat: 'bottino',
    build: (k) => k.model('storione'),
  },
  {
    // sul cavalletto; punto presa
    id: 'motore-fuoribordo',
    name: 'Motore fuoribordo sul cavalletto',
    cat: 'bottino',
    build: (k) => k.model('motore-fuoribordo'),
  },
  {
    id: 'ancora',
    name: 'Ancora col ceppo e la catena',
    cat: 'strada',
    build: (k) => k.model('ancora'),
  },
  {
    // appeso: origine sul gancio, davanti +x
    id: 'salvagente',
    name: 'Salvagente a strisce bianche e rosse',
    cat: 'strada',
    build: (k) => k.model('salvagente'),
  },
  {
    id: 'rete-pesca',
    name: 'Rete da pesca ammucchiata coi sugheri',
    cat: 'strada',
    build: (k) => k.model('rete-pesca'),
  },
  // ------------------------------------------------------------ chi ci abita (gente_navi.py)
  person('barcaiolo', 'Barcaiolo col berretto di lana e gli stivali'),
  person('pescatore', 'Pescatore col giaccone cerato e la canna'),
  person('vecchio-marinaio', 'Vecchio marinaio con la maglia a righe e la pipa'),
  person('capitano-porto', 'Capitano del porto in divisa'),
  person('guardia-porto', 'Guardia del porto con la fascia e la torcia'),
  person('guardiano-ponte', 'Guardiano del ponte levatoio col thermos'),
]);
