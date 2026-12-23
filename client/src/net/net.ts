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
import type { Weapon } from '@game/shared';
import type { Session } from './session';

type Handler = (msg: ServerMessage) => void;

export interface Net {
  selfId: string;
  /** per le richieste HTTP (caricare una cassetta) */
  key: string;
  lobby: LobbyState;
  world: WorldState;
  /** l'ascensore del palazzo 19: l'ultimo viaggio e quando è arrivato il messaggio (secondi, performance.now) */
  elevator: { state: ElevatorState; at: number };
  send(msg: ClientMessage): void;
  sendMove(pos: Vec3, yaw: number, carry: ItemKind | null, held?: Held, look?: MoveLook): void;
  /** riceve ogni messaggio del server (dopo il benvenuto) */
  on(handler: Handler): () => void;
  onClose(cb: () => void): void;
}

/** il resto che gli altri devono sapere di me */
export interface MoveLook {
  crouch?: boolean;
  torch?: boolean;
  hidden?: boolean;
  down?: boolean;
  weapon?: Weapon;
  smoke?: boolean;
  lift?: Vec3;
}

/** Si collega alla stanza e risolve al benvenuto del server (o fallisce con il suo messaggio). */
export function connect(session: Session): Promise<Net> {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${proto}://${location.host}${WS_PATH}`);
  const send = (m: ClientMessage) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(m));
  };
  const handlers = new Set<Handler>();
  let closeCb: () => void = () => {};
  let lastMove = 0;
  let net: Net | undefined;

  return new Promise((resolve, reject) => {
    ws.onopen = () =>
      send({
        t: 'join',
        room: session.room,
        gang: session.gang,
        accessToken: session.accessToken,
        mockUser: session.mode === 'mock' ? session.user : undefined,
      });
    ws.onclose = (e) => {
      if (net) closeCb();
      else
        reject(
          new Error(
            e.reason
              ? L(`connessione rifiutata (${e.reason})`, `connection refused (${e.reason})`)
              : L(`connessione chiusa (${e.code})`, `connection closed (${e.code})`),
          ),
        );
    };
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data as string) as ServerMessage;
      if (msg.t === 'welcome') {
        net = {
          selfId: msg.selfId,
          key: msg.key,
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
          onClose: (cb) => (closeCb = cb),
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
        case 'heist':
          if (net.world.heist) net.world.heist = msg.heist;
          break;
        case 'partyCaos':
          net.world.partyCaos = msg.by;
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
  });
}
