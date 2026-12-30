import { L, type BlameWhat, type NoiseCause, type ResidentKind } from '@game/shared';

// Di chi è la colpa (Phil, 16 dicembre): quando uno allerta i vicini, a tutti esce scritto chi è stato e cosa
// ha fatto («Phil ha rotto un acquario»). Lo decide il server (messaggio blame, room.ts); qui ci sono le frasi.

const WHO: Record<ResidentKind, () => string> = {
  nonna: () => L('la nonna', 'granny', 'la abuela'),
  nonno: () => L('il nonno', 'grandpa', 'el abuelo'),
  ubriaco: () => L('l’ubriaco', 'the drunk', 'el borracho'),
  padre: () => L('il padre', 'the father', 'el padre'),
  madre: () => L('la madre', 'the mother', 'la madre'),
  operaio: () => L('l’operaio', 'the worker', 'el obrero'),
  figlio: () => L('il figlio', 'the son', 'el hijo'),
  moglie: () => L('la moglie', 'the wife', 'la mujer'),
};

const DID: Record<Exclude<BlameWhat, 'sveglia' | 'milizia' | 'festa'>, () => string> = {
  rumore: () => L('ha fatto troppo rumore', 'made too much noise', 'ha hecho demasiado ruido'),
  passi: () => L('ha corso in casa', 'ran around indoors', 'ha corrido por la casa'),
  porta: () => L('ha forzato una porta', 'forced a door', 'ha forzado una puerta'),
  scasso: () =>
    L(
      'ha scassinato un posto chiuso',
      'cracked something locked',
      'ha reventado algo cerrado con llave',
    ),
  termosifone: () =>
    L('ha staccato un termosifone', 'ripped a radiator off the wall', 'ha arrancado un radiador'),
  cassetti: () =>
    L('ha frugato nei cassetti', 'rummaged through the drawers', 'ha rebuscado en los cajones'),
  telefono: () => L('ha spaccato un telefono', 'smashed a phone', 'ha destrozado un teléfono'),
  acquario: () => L('ha rotto un acquario', 'broke a fish tank', 'ha roto un acuario'),
  sparo: () => L('ha sparato', 'fired a gun', 'ha disparado'),
  roba: () =>
    L('ha sbattuto la roba in giro', 'banged the loot around', 'ha ido golpeando el botín por ahí'),
  caduta: () =>
    L('è caduto con un gran botto', 'fell with a crash', 'se ha caído con gran estruendo'),
  lancio: () => L('ha lanciato qualcuno', 'threw someone', 'ha lanzado a alguien'),
  macchina: () =>
    L('ha fatto rombare la macchina', 'revved the car', 'ha dado acelerones con el coche'),
  motorino: () =>
    L(
      'ha fatto ronzare il motorino',
      'buzzed around on the scooter',
      'ha hecho zumbar el ciclomotor',
    ),
  barca: () => L('ha acceso il fuoribordo', 'started the outboard', 'ha arrancado el fueraborda'),
  antifurto: () =>
    L(
      'ha fatto partire un antifurto',
      'set off a car alarm',
      'ha hecho saltar la alarma de un coche',
    ),
  ascensore: () => L('ha chiamato l’ascensore', 'called the lift', 'ha llamado el ascensor'),
  barricata: () =>
    L('ha sfondato una barricata', 'smashed through a barricade', 'ha reventado una barricada'),
  clacson: () => L('ha suonato il clacson', 'honked the horn', 'ha tocado el claxon'),
  incidente: () => L('si è schiantato', 'crashed', 'se ha estrellado'),
  botte: () =>
    L('le ha prese di santa ragione', 'took a proper beating', 'se ha llevado una buena paliza'),
  disarmo: () =>
    L('ha armeggiato con una trappola', 'fiddled with a trap', 'ha toqueteado una trampa'),
  scotch: () =>
    L(
      'ha srotolato lo scotch',
      'ripped off a strip of tape',
      'ha desenrollado la cinta de embalar',
    ),
  bottiglie: () =>
    L('ha fatto cadere le bottiglie', 'knocked over the bottles', 'ha tirado las botellas'),
  barattoli: () =>
    L('ha fatto rotolare i barattoli', 'sent the tin cans rolling', 'ha hecho rodar las latas'),
  parquet: () =>
    L(
      'ha fatto scricchiolare il parquet',
      'made the floorboards creak',
      'ha hecho crujir el parqué',
    ),
  topi: () =>
    L('ha pestato una trappola per topi', 'stepped on a mousetrap', 'ha pisado una ratonera'),
  cane: () => L('ha allertato un cane', 'set a dog off', 'ha alertado a un perro'),
  vetri: () => L('ha camminato sui vetri', 'walked on broken glass', 'ha andado sobre cristales'),
  corrente: () => L('ha preso la scossa', 'got an electric shock', 'se ha llevado un calambrazo'),
  tagliola: () =>
    L('ha messo il piede in una tagliola', 'stepped in a bear trap', 'ha metido el pie en un cepo'),
  secchio: () =>
    L(
      'si è preso un secchio in testa',
      'took a bucket on the head',
      'se ha llevado un cubo en la cabeza',
    ),
  colla: () => L('ha pestato la colla', 'stepped in glue', 'ha pisado la cola'),
  biglie: () => L('è scivolato sulle biglie', 'slipped on marbles', 'ha resbalado con las canicas'),
  campanello: () =>
    L(
      'ha fatto suonare il campanello dello zerbino',
      'set off the doormat bell',
      'ha hecho sonar el timbre del felpudo',
    ),
  pappagallo: () =>
    L('ha fatto gridare il pappagallo', 'made the parrot scream', 'ha hecho gritar al loro'),
  mina: () => L('è saltato su una mina', 'stepped on a mine', 'ha pisado una mina'),
};

/** la frase da scrivere a tutti: name è chi è stato */
export function blameText(name: string, what: BlameWhat, who?: ResidentKind) {
  if (what === 'milizia')
    return L(
      `Per colpa di ${name} i vicini hanno chiamato la milizia!`,
      `Thanks to ${name}, the neighbours called the police!`,
      `¡Por culpa de ${name} los vecinos han llamado a la milicia!`,
    );
  if (what === 'festa')
    return L(
      `${name} ha fatto scoppiare la rissa alla festa di nozze!`,
      `${name} started a brawl at the wedding!`,
      `¡${name} ha montado una pelea en la boda!`,
    );
  if (what === 'sveglia') {
    const w = who ? WHO[who]() : L('un vicino', 'a neighbour', 'un vecino');
    return L(
      `${name} ha svegliato ${w}.`,
      `${name} woke up ${w}.`,
      `${name} ha despertado a ${w}.`,
    );
  }
  return L(
    `${name} ${DID[what]()}: i vicini sentono.`,
    `${name} ${DID[what]()}: the neighbours hear it.`,
    `${name} ${DID[what]()}: los vecinos lo oyen.`,
  );
}

/** il rumore di mezzo secondo diviso per causa: si manda col nome di quella che ne ha fatto di più */
export function createNoiseCauses() {
  let by = new Map<NoiseCause, number>();
  return {
    add(why: NoiseCause, amount: number) {
      by.set(why, (by.get(why) ?? 0) + amount);
    },
    /** la causa principale, e si ricomincia */
    take(): NoiseCause {
      let best: NoiseCause = 'rumore';
      let most = 0;
      for (const [k, v] of by) if (v > most) [best, most] = [k, v];
      by = new Map();
      return best;
    },
  };
}
