import {
  TICK_RATE,
  WS_PATH,
  trapKey,
  L,
  pick,
  type ClientMessage,
  type Held,
  type ItemKind,
  type LobbyState,
  type ServerMessage,
  type Vec3,
  type ElevatorState,
  type WorldState,
} from '@game/shared';
import type { Weapon, Work } from '@game/shared';
import { missed } from './missed';
import type { Session } from './session';

type Handler = (msg: ServerMessage) => void;

/** senza notizie dal server per questo tempo (ms) la linea è caduta, anche se il browser non se n'è accorto */
const SILENT_MS = 6000;
/** per quanto si prova a rientrare: meno di quanto il server tiene il posto (AWAY_MS) */
const RETRY_MS = 45_000;
/** il server ha chiuso apposta: aperto in un'altra scheda, o entrata rifiutata. Non si riprova */
const ON_PURPOSE = [4000, 4001];

export interface Net {
  selfId: string;
  /** per le richieste HTTP (caricare una cassetta) */
  key: string;
  /** la partita in cui si è */
  room: string;
  lobby: LobbyState;
  world: WorldState;
  /** l'ascensore del palazzo 19: l'ultimo viaggio e quando è arrivato il messaggio (secondi, performance.now) */
  elevator: { state: ElevatorState; at: number };
  send(msg: ClientMessage): void;
  sendMove(pos: Vec3, yaw: number, carry: ItemKind | null, held?: Held, look?: MoveLook): void;
  /** riceve ogni messaggio del server (dopo il benvenuto) */
  on(handler: Handler): () => void;
  onClose(cb: () => void): void;
  /** si esce apposta: si chiude e non si riprova; poi arriva onClose */
  leave(): void;
  /** la linea va e viene: 'off' mentre si riprova, 'back' rientrati nella stessa partita, 'new' in un'altra fase */
  onLine(cb: (how: 'off' | 'back' | 'new') => void): void;
}

/** il resto che gli altri devono sapere di me */
export interface MoveLook {
  crouch?: boolean;
  torch?: boolean;
  hidden?: boolean;
  down?: boolean;
  weapon?: Weapon;
  pitch?: number;
  reload?: boolean;
  smoke?: boolean;
  work?: Work;
  sit?: number;
  lift?: Vec3;
}

/** scelto alla porta (ui/doorScreen.ts): in che partita si entra, o quale dei propri salvataggi si ospita */
export type Choice = { game: string } | { host: number };

/** Si collega alla stanza e risolve al benvenuto del server (o fallisce con il suo messaggio). */
export function connect(session: Session, how?: Choice): Promise<Net> {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  let ws: WebSocket;
  const send = (m: ClientMessage) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(m));
  };
  const handlers = new Set<Handler>();
  let closeCb: () => void = () => {};
  let lineCb: (how: 'off' | 'back' | 'new') => void = () => {};
  /** quando è arrivato l'ultimo messaggio */
  let heard = 0;
  /** da quando si prova a rientrare (0: la linea c'è) */
  let lostAt = 0;
  let watch: ReturnType<typeof setInterval> | undefined;
  let quiet = 0;
  let lastMove = 0;
  let net: Net | undefined;
  /** uscito apposta: non si riprova più */
  let left = false;

  return new Promise((resolve, reject) => {
    const end = () => {
      clearInterval(watch);
      closeCb();
    };
    /** la linea è caduta: si riprova da soli, il gioco resta aperto */
    const lost = (old: WebSocket) => {
      if (old !== ws) return;
      old.onclose = old.onmessage = old.onopen = null;
      old.close();
      // un secondo di pausa fra un tentativo e l'altro: intanto non conta come silenzio
      heard = Date.now();
      quiet = 0;
      if (!lostAt) {
        lostAt = Date.now();
        lineCb('off');
      }
      if (Date.now() - lostAt > RETRY_MS) return end();
      setTimeout(open, 1000);
    };
    const open = () => {
      if (left) return;
      const sock = (ws = new WebSocket(`${proto}://${location.host}${WS_PATH}`));
      heard = Date.now();
      sock.onopen = hello;
      sock.onmessage = receive;
      sock.onclose = (e) => {
        if (!net)
          return reject(
            new Error(
              e.reason
                ? L(
                    `connessione rifiutata (${e.reason})`,
                    `connection refused (${e.reason})`,
                    `conexión rechazada (${e.reason})`,
                  )
                : L(
                    `connessione chiusa (${e.code})`,
                    `connection closed (${e.code})`,
                    `conexión cerrada (${e.code})`,
                  ),
            ),
          );
        if (ON_PURPOSE.includes(e.code)) end();
        else lost(sock);
      };
    };
    const hello = () =>
      send({
        t: 'join',
        // caduta la linea si torna proprio in quella partita
        room: net?.room ?? session.room,
        ...(net ? {} : how),
        gang: session.gang,
        accessToken: session.accessToken,
        mockUser: session.mode === 'mock' ? session.user : undefined,
        resume: net?.key,
      });
    /** rientrati: se è ancora la stessa partita si recupera quello che ci si è persi, se no si ricomincia da lì */
    const again = (n: Net, msg: Extract<ServerMessage, { t: 'welcome' }>) => {
      const role = n.lobby.players.find((p) => p.id === n.selfId)?.role;
      const same = msg.lobby.phase === n.lobby.phase && msg.world.lootSeed === n.world.lootSeed;
      const was = { ...n.world };
      n.key = msg.key;
      n.room = msg.room;
      if (same) {
        // lo stesso oggetto: chi lo tiene da parte (items/loot.ts) vede subito quello nuovo
        for (const k of Object.keys(was))
          delete (n.world as Partial<WorldState>)[k as keyof WorldState];
        Object.assign(n.world, msg.world);
      } else n.world = msg.world;
      lostAt = 0;
      lineCb(same ? 'back' : 'new');
      if (same) for (const m of missed(msg.world, was, n.selfId)) for (const h of handlers) h(m);
      n.lobby = msg.lobby;
      for (const h of handlers) h({ t: 'lobby', lobby: msg.lobby });
      // di giorno il posto non si tiene: si richiede il ruolo di prima
      if (role && msg.lobby.phase === 'lobby') send({ t: 'role', role });
    };
    const receive = (e: MessageEvent) => {
      heard = Date.now();
      const msg = JSON.parse(e.data as string) as ServerMessage;
      if (msg.t === 'welcome' && net) return again(net, msg);
      if (msg.t === 'welcome') {
        watch = setInterval(() => {
          // due volte di fila: se era il computer a essere fermo, intanto arrivano i messaggi in coda
          quiet = Date.now() - heard > SILENT_MS ? quiet + 1 : 0;
          if (quiet > 1) lost(ws);
        }, 1000);
        net = {
          selfId: msg.selfId,
          key: msg.key,
          room: msg.room,
          lobby: msg.lobby,
          world: msg.world,
          elevator: { state: { from: 0, to: 0, t: 999 }, at: performance.now() / 1000 },
          send,
          sendMove(pos, yaw, carry, held, look) {
            const now = performance.now();
            if (now - lastMove < 1000 / TICK_RATE) return;
            lastMove = now;
            send({ t: 'move', pos, yaw, carry, held, ...look });
          },
          on(h) {
            handlers.add(h);
            return () => handlers.delete(h);
          },
          leave() {
            ws.onclose = ws.onmessage = ws.onopen = null;
            ws.close();
            left = true;
            end();
          },
          onClose: (cb) => (closeCb = cb),
          onLine: (cb) => (lineCb = cb),
        };
        resolve(net);
        return;
      }
      if (!net) {
        if (msg.t === 'error') reject(new Error(pick(msg.message)));
        return;
      }
      // stato locale sempre allineato, prima di avvisare gli altri moduli
      switch (msg.t) {
        case 'lobby':
          net.lobby = msg.lobby;
          break;
        case 'world':
          net.world = msg.world;
          break;
        case 'elevator':
          net.elevator = { state: msg.elevator, at: performance.now() / 1000 };
          break;
        case 'door': {
          const shut = (net.world.shut ??= []);
          if (!net.world.openDoors.includes(msg.door)) {
            net.world.openDoors.push(msg.door);
            if (msg.quiet) shut.push(msg.door);
          } else if (shut.includes(msg.door)) shut.splice(shut.indexOf(msg.door), 1);
          break;
        }
        case 'shut':
          (net.world.shut ??= []).push(msg.door);
          (net.world.unlocked ??= []).push(msg.door);
          break;
        case 'unlocked':
          (net.world.unlocked ??= []).push(msg.door);
          break;
        case 'heist':
          if (net.world.heist) net.world.heist = msg.heist;
          break;
        case 'partyCaos':
          net.world.partyCaos ??= msg.by;
          if (!net.world.partyWanted?.includes(msg.by)) (net.world.partyWanted ??= []).push(msg.by);
          if (msg.panic) net.world.partyPanic = true;
          break;
        case 'partyCalm':
          net.world.partyCaos = undefined;
          break;
        case 'heard':
          ((net.world.heard ??= {})[msg.bi] ??= []).push(msg.noise);
          break;
        case 'siren':
          net.world.siren = msg.at;
          break;
        case 'gate':
          if (!net.world.gates?.includes(msg.apt)) (net.world.gates ??= []).push(msg.apt);
          break;
        case 'barricade':
          if (!net.world.barricades?.includes(msg.bi)) (net.world.barricades ??= []).push(msg.bi);
          break;
        case 'item':
          if (msg.state) net.world.items[msg.item] = msg.state;
          else delete net.world.items[msg.item];
          break;
        case 'stashValue':
          net.world.stashValue = msg.value;
          break;
        case 'resident':
          if (msg.level) net.world.residents[msg.apt] = msg.level;
          else delete net.world.residents[msg.apt];
          break;
        case 'trap': {
          const key = trapKey(msg.apt, msg.n);
          if (!net.world.sprung.includes(key)) net.world.sprung.push(key);
          break;
        }
        case 'rmode':
          if (msg.state) net.world.rmode[msg.apt] = msg.state;
          else delete net.world.rmode[msg.apt];
          break;
        case 'disarmed': {
          const key = trapKey(msg.apt, msg.n);
          if (!net.world.disarmed.includes(key)) net.world.disarmed.push(key);
          break;
        }
        case 'opened': {
          const key = `${msg.apt}:${msg.secret}`;
          if (!net.world.opened.includes(key)) net.world.opened.push(key);
          break;
        }
        case 'rummaged': {
          const key = `${msg.apt}:m${msg.n}`;
          if (!net.world.opened.includes(key)) net.world.opened.push(key);
          break;
        }
        case 'phone':
          if (!net.world.phones.includes(msg.apt)) net.world.phones.push(msg.apt);
          break;
        case 'tank':
          net.world.tanks ??= [];
          if (!net.world.tanks.includes(msg.apt)) net.world.tanks.push(msg.apt);
          break;
        case 'body':
          if (msg.state) net.world.bodies[msg.body] = msg.state;
          else delete net.world.bodies[msg.body];
          break;
      }
      for (const h of handlers) h(msg);
    };
    open();
  });
}
