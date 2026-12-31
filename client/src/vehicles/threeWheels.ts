// La carrozzetta: quello che ha di suo una moto col sidecar a destra (+z), sopra la guida di glide.ts [proposta].
// - Girando a destra il peso va in fuori e la ruota del sidecar si stacca da terra: si può tenere su e guidare su due ruote,
//   mollando ricade. Più è alta meno curva regge, e così non si ribalta mai. Con l'oro dentro sta più giù.
// - Girando a sinistra il sidecar è un puntello: tiene tanto e col gas scoda.
// - Il gas tira verso il sidecar (la ruota che resta indietro), il freno dall'altra parte.
// - La sua ruota sente il terreno per conto suo: su un cordolo si alza solo lei.
// Solo numeri: chi la disegna legge `tilt` (sidecar.ts), e il server lo passa agli altri.

export interface SideTune {
  /** il baricentro: quanto verso il sidecar (m), quanto lo sposta un carico, quanto è alto */
  over: number;
  load: number;
  high: number;
  /** chi guida si sporge dalla parte che si alza: quanto sposta il peso per ogni radiante */
  hang: number;
  /** a che angolo (rad) la curva è ormai solo quella che la tiene in equilibrio, e l'angolo che non si passa mai */
  poise: number;
  most: number;
  /** quanto tira il gas verso il sidecar, e il freno dall'altra parte (rad/s per ogni m/s²) */
  drag: number;
  /** dove tocca la sua ruota: x avanti, z a destra (m) */
  wheel: { x: number; z: number };
  /** quanto col gas scoda in più girando a sinistra, e quanta velocità si mangiano le gomme in curva (parte di quella di lato) */
  tail: number;
  scrub: number;
}

export const SIDECAR: SideTune = {
  over: 0.42,
  load: 0.012,
  high: 0.52,
  hang: 0.5,
  poise: 0.3,
  most: 0.5,
  drag: 0.008,
  wheel: { x: -0.3, z: 1.15 },
  tail: 0.22,
  scrub: 0.14,
};
const G = 9.81;
/** quanto è pigra a ruotare (1/m), e quanto smorza (1/s) */
const LAZY = 1.7;
const DAMP = 4;

export class ThreeWheels {
  /** quanto è alzato il sidecar rispetto all'orizzonte (rad), e quanto in fretta */
  tilt = 0;
  private rate = 0;
  /** il terreno sotto la sua ruota, visto dalla moto (rad): la sospensione lo addolcisce */
  private floor = 0;
  /** i carichi nella barchetta */
  loads = 0;

  constructor(
    readonly tune: SideTune,
    /** la ruota è ricaduta: quanto forte (m/s) */
    private readonly landed: (speed: number) => void,
  ) {}

  reset() {
    this.tilt = this.rate = this.floor = 0;
  }

  /** quanto la ruota è staccata da terra (rad) */
  get lift() {
    return Math.max(0, this.tilt - this.floor);
  }

  /** l'accelerazione di lato che la tiene in equilibrio a quest'angolo (m/s²) */
  private get balance() {
    const { over, load, high, hang } = this.tune;
    const c = over + load * this.loads + hang * this.lift;
    const [s, k] = [Math.sin(this.tilt), Math.cos(this.tilt)];
    return (G * Math.max(0.05, c * k - high * s)) / (high * k + c * s);
  }

  /** quanta curva regge (m/s²): a destra sempre meno man mano che si alza, a sinistra tutta */
  corner(right: boolean, all: number) {
    if (!right) return all;
    // conta anche quanto in fretta sale: chi guida la sente partire e allarga
    const t = Math.max(0, Math.min(1, (this.lift + this.rate * 0.22) / this.tune.poise));
    return all + (Math.min(all, this.balance * 0.9) - all) * t;
  }

  /**
   * Un passo. `side`: quanto preme di lato (m/s², + girando a sinistra) · `ground`: quanto è più alto il terreno sotto la
   * ruota del sidecar rispetto alla linea della moto (m) · `air`: la moto è per aria
   */
  step(dt: number, side: number, ground: number, air: boolean) {
    const { wheel, most, over, load, high, hang } = this.tune;
    const slope = Math.max(-0.35, Math.min(0.35, Math.atan2(ground, wheel.z)));
    const was = this.floor;
    this.floor += (slope - was) * Math.min(1, dt * 16);
    if (air) this.rate *= Math.exp(-1.5 * dt);
    else {
      const c = over + load * this.loads + hang * this.lift;
      const [s, k] = [Math.sin(this.tilt), Math.cos(this.tilt)];
      const turn = -side * (high * k + c * s) - G * (c * k - high * s);
      this.rate += (LAZY * turn - DAMP * this.rate) * dt;
    }
    this.tilt += this.rate * dt;
    if (this.tilt <= this.floor) {
      // a terra: segue il terreno; un cordolo preso forte la fa saltellare, ma poco
      const push = Math.min(1.2, (this.floor - was) / Math.max(dt, 1e-3));
      const down = -this.rate * wheel.z;
      if (down > 0.5) this.landed(down);
      this.tilt = this.floor;
      this.rate = Math.max(down > 0.8 ? -this.rate * 0.2 : 0, push * 0.5);
    }
    if (this.tilt > most) {
      this.tilt = most;
      this.rate = Math.min(0, this.rate);
    }
  }
}
