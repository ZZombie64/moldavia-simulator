import { L, type BlameWhat, type NoiseCause, type ResidentKind } from '@game/shared';

// Di chi è la colpa (Phil, 16 dicembre): quando uno allerta i vicini, a tutti esce scritto chi è stato e cosa
// ha fatto («Phil ha rotto un acquario»). Lo decide il server (messaggio blame, room.ts); qui ci sono le frasi.

const WHO: Record<ResidentKind, () => string> = {
  nonna: () => L('la nonna', 'granny'),
  nonno: () => L('il nonno', 'grandpa'),
  ubriaco: () => L('l’ubriaco', 'the drunk'),
  padre: () => L('il padre', 'the father'),
  madre: () => L('la madre', 'the mother'),
};

const DID: Record<Exclude<BlameWhat, 'sveglia' | 'milizia' | 'festa'>, () => string> = {
  rumore: () => L('ha fatto troppo rumore', 'made too much noise'),
  passi: () => L('ha corso in casa', 'ran around indoors'),
  porta: () => L('ha forzato una porta', 'forced a door'),
  scasso: () => L('ha scassinato un posto chiuso', 'cracked something locked'),
  termosifone: () => L('ha staccato un termosifone', 'ripped a radiator off the wall'),
  cassetti: () => L('ha frugato nei cassetti', 'rummaged through the drawers'),
  telefono: () => L('ha spaccato un telefono', 'smashed a phone'),
  acquario: () => L('ha rotto un acquario', 'broke a fish tank'),
  sparo: () => L('ha sparato', 'fired a gun'),
  roba: () => L('ha sbattuto la roba in giro', 'banged the loot around'),
  caduta: () => L('è caduto con un gran botto', 'fell with a crash'),
  lancio: () => L('ha lanciato qualcuno', 'threw someone'),
  macchina: () => L('ha fatto rombare la macchina', 'revved the car'),
  motorino: () => L('ha fatto ronzare il motorino', 'buzzed around on the moped'),
  antifurto: () => L('ha fatto partire un antifurto', 'set off a car alarm'),
  ascensore: () => L('ha chiamato l’ascensore', 'called the lift'),
  barricata: () => L('ha sfondato una barricata', 'smashed through a barricade'),
  clacson: () => L('ha suonato il clacson', 'honked the horn'),
  incidente: () => L('si è schiantato', 'crashed'),
  botte: () => L('si è preso le botte dell’ubriaco', 'got beaten up by the drunk'),
  disarmo: () => L('ha armeggiato con una trappola', 'fiddled with a trap'),
  scotch: () => L('ha srotolato lo scotch', 'ripped off a strip of tape'),
  bottiglie: () => L('ha fatto cadere le bottiglie', 'knocked over the bottles'),
  barattoli: () => L('ha fatto rotolare i barattoli', 'sent the tin cans rolling'),
  parquet: () => L('ha fatto scricchiolare il parquet', 'made the floorboards creak'),
  topi: () => L('ha pestato una trappola per topi', 'stepped on a mousetrap'),
  cane: () => L('ha allertato un cane', 'set a dog off'),
  vetri: () => L('ha camminato sui vetri', 'walked on broken glass'),
  corrente: () => L('ha preso la scossa', 'got an electric shock'),
  tagliola: () => L('ha messo il piede in una tagliola', 'stepped in a bear trap'),
  mina: () => L('è saltato su una mina', 'stepped on a mine'),
};

/** la frase da scrivere a tutti: name è chi è stato */
export function blameText(name: string, what: BlameWhat, who?: ResidentKind) {
  if (what === 'milizia')
    return L(
      `Per colpa di ${name} i vicini hanno chiamato la milizia!`,
      `Thanks to ${name}, the neighbours called the militia!`,
    );
  if (what === 'festa')
    return L(
      `${name} ha fatto scoppiare la rissa alla festa di nozze!`,
      `${name} started a brawl at the wedding!`,
    );
  if (what === 'sveglia') {
    const w = who ? WHO[who]() : L('un vicino', 'a neighbour');
    return L(`${name} ha svegliato ${w}.`, `${name} woke up ${w}.`);
  }
  return L(
    `${name} ${DID[what]()}: i vicini sentono.`,
    `${name} ${DID[what]()}: the neighbours hear it.`,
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
