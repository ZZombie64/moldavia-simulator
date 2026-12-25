// Chi si sente quando si spara in tanti: un numero fisso di posti, e a chi vanno. Solo i conti, senza WebAudio, così si
// provano in Node (server/test/voci.test.ts); a zittire chi perde il posto ci pensa sfx.ts.

export interface Voice {
  /** quanto conta all'orecchio di chi ascolta (volume che arriva, per importanza) */
  weight: number;
  /** quando comincia (s, orologio dell'audio) e quanto dura */
  at: number;
  secs: number;
  /** chiamata se il posto passa a un altro */
  stop?: () => void;
}

/** quanto conta adesso: di uno sparo si sente l'attacco, la coda la coprono quelli dopo */
const strength = (v: Voice, now: number) =>
  v.weight * (1 - Math.max(0, now - v.at) / Math.max(0.01, v.secs));

export class Voices {
  private on: Voice[] = [];
  /** max: quanti insieme; merge: entro quanti secondi due colpi all'orecchio sono uno solo */
  constructor(
    private max: number,
    private merge = 0,
  ) {}

  get size() {
    return this.on.length;
  }

  /** Chiede un posto. null: non si suona, perché c'è già di più forte. own: i propri colpi non si accorpano mai. */
  admit(weight: number, now: number, at: number, secs: number, own = false): Voice | null {
    if (!(weight > 0)) return null;
    this.on = this.on.filter((v) => now < v.at + v.secs);
    if (!own && this.on.some((v) => Math.abs(v.at - at) < this.merge && v.weight >= weight))
      return null;
    if (this.on.length >= this.max) {
      const weak = this.on.reduce((a, b) => (strength(b, now) < strength(a, now) ? b : a));
      if (strength(weak, now) >= weight) return null;
      this.on.splice(this.on.indexOf(weak), 1);
      weak.stop?.();
    }
    const v: Voice = { weight, at, secs };
    this.on.push(v);
    return v;
  }
}
