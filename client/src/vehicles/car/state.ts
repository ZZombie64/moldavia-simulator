import type RAPIER from '@dimforge/rapier3d-compat';
import { type CarStats, type ClientMessage, NO_PARTS, carStats } from '@game/shared';
import type { Hit } from '../wreck';
import { IDLE, REST } from './data';
import { MOST_SEATS } from './kinds';
import type { Wheels } from './wheels';

/** La macchina com'è adesso: quello che i suoi pezzi (corpo, guida, aspetto, abitacolo, suoni) leggono e cambiano. */
export class CarNow {
  // ---- il corpo fisico: si ricrea quando cambia chi guida (dinamico per chi guida, cinematico per gli altri),
  // perché cambiare il tipo a un corpo già nel mondo lo lasciava fermo
  body!: RAPIER.RigidBody;
  collider!: RAPIER.Collider;
  wheels!: Wheels;
  lidCollider!: RAPIER.Collider;
  roofCollider!: RAPIER.Collider;

  // ---- com'è messa
  /** i numeri dei pezzi montati */
  stats: CarStats = carStats(NO_PARTS);
  /** le gomme forate, nella fuga dalla banca */
  flat = false;
  /** la fuga dalla banca: quanto tira ancora (1: sana, 0: ferma) */
  pull = 1;
  /** tira il furgone di Navi con la corda (vehicles/gangVan.ts) */
  towing = false;
  /** i kg di roba nel vano (solo il furgone li sente) */
  load = 0;
  /** l'altezza scelta con K e J (solo l'auto della fuga): -1 bassa, 0 normale, 1 alta; e dove è arrivata, in metri */
  ride = 0;
  rideNow = 0;
  /** il materasso sul tetto (ci si sale sopra: il collisore del tetto sta più su) */
  mattress = true;
  /** di quanto la alza il ponte del garage (solo da ferma e vuota) */
  raised = 0;
  trunkOpen = false;
  /** quanto resta alzato il coperchio chiuso, se la roba sporge (rad) */
  ajar = 0;
  lidAngle = 0;
  /** il cofano: aperto in officina, per guardare il motore */
  hoodOpen = false;
  hoodAngle = 0;

  // ---- chi c'è
  selfId = '';
  send: (m: ClientMessage) => void = () => {};
  seats: (string | null)[] = Array<string | null>(MOST_SEATS).fill(null);
  /** guido io: la simula questo client */
  driving = false;
  /** guido io e il gioco è attivo: i tasti arrivano alla macchina */
  controls = false;
  /** sono seduto e il gioco è attivo: manovella e radio rispondono */
  seated = false;
  /** visuale da fuori: anche il mio pupazzo sta seduto al suo posto */
  showSelf = false;
  /** le mani tengono un'arma fuori dal finestrino (le disegna characters/viewmodel.ts): il mio corpo seduto sta senza braccia */
  armed = false;
  /** la banda ha i mirini montati sulle 9mm */
  optics = false;
  /** chi ha appena toccato la radio (il posto), per la sua mano; -1 nessuno */
  tuner = -1;
  /** al volante ci sono io e sono l'Autista */
  ace = false;

  // ---- al volante
  steer = 0;
  throttle = 0;
  /** cambio manuale: -1 retromarcia, 0 folle, 1–4 */
  gear = 0;
  rpm = IDLE;
  /** pedale del gas (scende e sale piano) e frizione (giù in cambiata e quando slitta) */
  gas = 0;
  clutch = 0;
  braking = false;
  /** freno a mano tirato (SPAZIO) */
  handPulled = false;
  /** fari spenti (L) */
  dark = false;
  /** quanto strisciano le gomme adesso (0: niente) */
  skidding = 0;

  // ---- quello che è successo: lo raccoglie game/night.ts
  honks = 0;
  crashes = 0;
  lastCrash = 0;
  /** le botte appena prese, da far vedere (vehicles/wreck.ts) */
  hits: Hit[] = [];

  // ---- dentro
  /** -1 su, 1 giù, 0 fermo */
  cranking = 0;
  /** il mio finestrino: lo decido io finché il server non mi ha raggiunto */
  myWindowAt = 0;
  /** la stazione alla radio */
  station = 0;
  /** la banda ha già portato a casa un colpo: c'è una stazione in più */
  won = false;
  song: { id: string; t: number; file?: string; at: number } | null = null;
  /** orologio del server: le stazioni con una canzone vera vanno a tempo per tutti */
  clockSkew = 0;
  /** 0..1: quanto fumo c'è */
  smoke = 0;
  /** fine della sgasata dell'officina (ms) */
  revUntil = 0;
}

/** Quello che fa chi guida quando non sono io, dagli snapshot. */
export class FarDriver {
  throttle = 0;
  steer = 0;
  hand = false;
  dark = false;
  horn = false;
  gear = 0;
  rpm = IDLE;
  /** l'ultima cambiata (ms) */
  shiftAt = 0;
  /** quanto è lunga ogni molla */
  susp = [REST - 0.1, REST - 0.1, REST - 0.1, REST - 0.1];
}
