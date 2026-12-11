import {
  TICK_RATE,
  WS_PATH,
  type ClientMessage,
  type ItemKind,
  type LobbyState,
  type ServerMessage,
  type Vec3,
  type WorldState,
} from '@game/shared';
import type { Session } from './session';

type Handler = (msg: ServerMessage) => void;

export interface Net {
  selfId: string;
  lobby: LobbyState;
  world: WorldState;
  send(msg: ClientMessage): void;
  sendMove(pos: Vec3, yaw: number, carry: ItemKind | null): void;
  /** riceve ogni messaggio del server (dopo il benvenuto) */
  on(handler: Handler): () => void;
  onClose(cb: () => void): void;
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
            e.reason ? `connessione rifiutata (${e.reason})` : `connessione chiusa (${e.code})`,
          ),
        );
    };
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data as string) as ServerMessage;
      if (msg.t === 'welcome') {
        net = {
          selfId: msg.selfId,
          lobby: msg.lobby,
          world: msg.world,
          send,
          sendMove(pos, yaw, carry) {
            const now = performance.now();
            if (now - lastMove < 1000 / TICK_RATE) return;
            lastMove = now;
            send({ t: 'move', pos, yaw, carry });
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
        if (msg.t === 'error') reject(new Error(msg.message));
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
        case 'door':
          if (!net.world.openDoors.includes(msg.door)) net.world.openDoors.push(msg.door);
          break;
        case 'item':
          if (msg.state) net.world.items[msg.item] = msg.state;
          else delete net.world.items[msg.item];
          break;
        case 'stashValue':
          net.world.stashValue = msg.value;
      }
      for (const h of handlers) h(msg);
    };
  });
}
