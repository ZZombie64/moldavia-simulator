import type { ServerMessage } from '@game/shared';
import type { Body } from '../body';
import type { NightParts } from '../parts';
import type { Rides } from '../rides';
import { homeMessages } from './homes';
import { peopleMessages } from './people';
import { sessionMessages } from './session';
import { thingMessages } from './things';
import type { Handlers } from './types';

/** I messaggi del server durante una notte o un giorno: chi li ascolta sta nel file del suo argomento. */
export function createMessages(n: NightParts, body: Body, rides: Rides) {
  const handlers: Handlers = {
    ...sessionMessages(n, body, rides),
    ...homeMessages(n, body),
    ...thingMessages(n, rides),
    ...peopleMessages(n, body, rides),
  };
  return n.net.on((msg: ServerMessage) => {
    (handlers[msg.t] as ((msg: ServerMessage) => void) | undefined)?.(msg);
  });
}
