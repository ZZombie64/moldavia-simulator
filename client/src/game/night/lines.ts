import {
  ITEMS,
  itemValue,
  L,
  bodyOfKey,
  picker,
  tl,
  TOOLS,
  TOOL_USES,
  usesLeft,
  type Gear,
  type ToolId,
  type ItemKind,
  type Role,
  type ShotHit,
} from '@game/shared';

// Le frasi e i conti piccoli della notte: niente stato, si leggono e basta.

export const SHOUTS = tl(
  [
    'Un vicino: «Chi è là?!»',
    'Una finestra si accende. «Vasea, sei tu?»',
    'Dal terzo piano: «Chiamo la milizia, eh!»',
    'Un cane abbaia, poi un uomo: «Zitto, Bobik!»',
    'Una nonna: «Ladri! Ladri! ...o è il gatto?»',
  ],
  [
    'A neighbour: “Who’s there?!”',
    'A window lights up. “Vasea, is that you?”',
    'From the third floor: “I’m calling the police, you know!”',
    'A dog barks, then a man: “Quiet, Bobik!”',
    'A granny: “Thieves! Thieves! ...or is it the cat?”',
  ],
  [
    'Un vecino: «¡¿Quién anda ahí?!»',
    'Se enciende una ventana. «Vasea, ¿eres tú?»',
    'Desde el tercer piso: «¡Que llamo a la milicia!»',
    'Ladra un perro y luego un hombre: «¡Calla, Bobik!»',
    'Una abuela: «¡Ladrones! ¡Ladrones! ...¿o es el gato?»',
  ],
);
export const SHOT_LINES: Record<ShotHit['who'] | 'tanti', string> = tl(
  {
    dog: 'Un guaito, e poi silenzio.',
    resident: 'Morto. Domani la milizia mette i sigilli.',
    walker: 'Era solo un passante. Era.',
    kid: 'Puff. Sparito nel fumo rosso.',
    lyingKid: 'Puff. Sparito nel fumo rosso.',
    player: 'Era uno dei nostri!',
    cop: 'Milizia a terra!',
    stray: 'Un guaito nel buio. Povero randagio.',
    guest: 'Un invitato a terra. La festa è finita.',
    banca: 'Giù.',
    porter: 'Giù dalla sedia. Da lì non chiama più nessuno.',
    office: "Giù, all'ufficio NAVI. Gli altri urlano.",
    tanti: 'Giù tutti. Come birilli.',
  },
  {
    dog: 'A yelp, then silence.',
    resident: 'Dead. Tomorrow the police seal the place.',
    walker: 'Just a passer-by. Was.',
    kid: 'Poof. Gone in a puff of red smoke.',
    lyingKid: 'Poof. Gone in a puff of red smoke.',
    player: 'That was one of ours!',
    cop: 'Officer down!',
    stray: 'A yelp in the dark. Poor stray.',
    guest: 'A guest goes down. The party’s over.',
    banca: 'Down.',
    porter: 'Out of the chair. Nobody calls from there any more.',
    office: 'Down, at the NAVI office. The others scream.',
    tanti: 'Everybody down. Like skittles.',
  },
  {
    dog: 'Un gañido y luego silencio.',
    resident: 'Muerto. Mañana la milicia pone los precintos.',
    walker: 'Solo pasaba por ahí. Pasaba.',
    kid: 'Puf. Desaparecido en una nube de humo rojo.',
    lyingKid: 'Puf. Desaparecido en una nube de humo rojo.',
    player: '¡Era de los nuestros!',
    cop: '¡Miliciano al suelo!',
    stray: 'Un gañido en la oscuridad. Pobre perro callejero.',
    guest: 'Un invitado al suelo. Se acabó la fiesta.',
    banca: 'Al suelo.',
    porter: 'Fuera de la silla. Desde ahí ya no llama nadie.',
    office: 'Al suelo, en la oficina NAVI. Los demás gritan.',
    tanti: 'Todos al suelo. Como bolos.',
  },
);
const LIFT_LINES: Record<string, string> = tl(
  {
    casa: 'sollevalo',
    cane: 'solleva il cane',
    randagio: 'solleva il randagio',
    passante: 'solleva il passante',
    milite: 'solleva il miliziano',
    compagno: 'solleva il compagno',
    bimbo: 'prendi in braccio il bambino',
    neonato: 'prendi il bambino dalla culla',
  },
  {
    casa: 'lift them',
    cane: 'lift the dog',
    randagio: 'lift the stray',
    passante: 'lift the passer-by',
    milite: 'lift the officer',
    compagno: 'lift your mate',
    bimbo: 'pick up the kid',
    neonato: 'take the baby from the cot',
  },
  {
    casa: 'levántalo',
    cane: 'levanta al perro',
    randagio: 'levanta al perro callejero',
    passante: 'levanta al peatón',
    milite: 'levanta al miliciano',
    compagno: 'levanta a tu colega',
    bimbo: 'coge en brazos al niño',
    neonato: 'coge al bebé de la cuna',
  },
);
export const liftLine = (key: string) =>
  LIFT_LINES[bodyOfKey(key).kind] ?? L('sollevalo', 'lift them', 'levántalo');
export const DAY_DOORS = tl(
  [
    'Di giorno no: la signora del terzo piano vede tutto.',
    'C’è qualcuno in casa: si sente la radio.',
    'Un bambino ti fissa dalle scale. Meglio stanotte.',
  ],
  [
    'Not by day: the lady on the third floor sees everything.',
    'Someone’s home: you can hear the radio.',
    'A kid is staring at you from the stairs. Better tonight.',
  ],
  [
    'De día no: la señora del tercero lo ve todo.',
    'Hay alguien en casa: se oye la radio.',
    'Un niño te mira fijamente desde la escalera. Mejor esta noche.',
  ],
);
export const pickLine = (a: string[]) => a[Math.floor(Math.random() * a.length)]!;

/** quanto vale, se vale qualcosa: il trapano del caveau non si vende */
export const worth = (id: string, k: ItemKind) =>
  ITEMS[k].value ? ` (${itemValue(id, k)} lei)` : '';

/** « · piede di porco 5/12»: quanti usi restano all'attrezzo che si sta per adoperare; vuoto se non serve o non si consuma */
export function usesNote(gear: Gear, tool: ToolId) {
  const left = gear.equip.includes(tool) ? usesLeft(gear, tool) : null;
  return left === null ? '' : ` · ${TOOLS[tool].name.toLowerCase()} ${left}/${TOOL_USES[tool]}`;
}

/** Secondi per scassinare una serratura (livello 0, 1, 2) secondo il ruolo. */
export function lockTime(
  lock: number,
  role: Role | null,
  picks: number,
  crowbar: boolean,
  gear: Gear,
) {
  const base = [0.5, 4, 9][lock] ?? 4;
  // lo Scassinatore è veloce come una volta solo con gli attrezzi dell'esercito (Prigozhin, Phil 16 dicembre)
  const roleMul =
    role === 'scassinatore'
      ? picker(gear).lock
      : role === 'forte'
        ? lock === 2
          ? 0.55
          : 0.85
        : role === 'fred'
          ? 1.4
          : 1;
  // il piede di porco aiuta con le porte blindate
  return base * roleMul * ([1, 0.8, 0.65, 0.5][picks] ?? 1) * (crowbar && lock === 2 ? 0.65 : 1);
}
