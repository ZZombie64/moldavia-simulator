import {
  CASHIER_NAME,
  CLERK_NAME,
  DEPOT_SIZE,
  DEALER_NAME,
  L,
  MARKET_NAME,
  MECHANIC_NAME,
  extraLeft,
  garageOf,
  ITEMS,
  filippPays,
} from '@game/shared';
import { toast } from '../../../ui/screens';
import type { NightParts } from '../parts';
import type { Actions } from './types';

/** Quello che si fa alla base e nei negozi: lavagne, banco, Zio Tolea, armadio, garage. */
export function baseActions(n: NightParts, sit: (i: number) => void) {
  const {
    d,
    net,
    garage,
    inv,
    grab,
    sendPlace,
    market,
    clothes,
    booth,
    arms,
    openPanel,
    isDay,
    canClose,
    player,
    wardrobe,
    loot,
    heist,
  } = n;
  /** ho in mano o in una borsa un samovar da dare a Ponchutov */
  const samovar = () =>
    [...inv.all(), ...(grab.held ? [grab.held.id] : [])].some(
      (id) => loot.kindOf(id) === 'samovar',
    );
  return {
    stash: {
      prompt() {
        return inv.count()
          ? L(
              `E · deposita tutto (${inv.value()} lei)`,
              `E · drop off everything (${inv.value()} lei)`,
              `E · deja todo en el depósito (${inv.value()} lei)`,
            )
          : L(
              'Banco della banda: qui si deposita la roba',
              'Gang counter: drop off the stuff here',
              'Mostrador de la banda: aquí se deja el botín',
            );
      },
      press() {
        const ids = [...inv.all(), ...(grab.held ? [grab.held.id] : [])];
        if (!ids.length)
          return toast(
            L(
              'Non hai niente da depositare',
              'You have nothing to drop off',
              'No tienes nada que dejar',
            ),
          );
        // la posizione prima del deposito: il server controlla che si sia davvero alla base
        sendPlace();
        net.send({ t: 'stash', items: ids });
      },
    },
    depot: {
      prompt() {
        const { gang } = net.lobby;
        const n = `${gang.depot?.length ?? 0}/${DEPOT_SIZE[garageOf(gang)]}`;
        if (isDay && grab.held)
          return L(
            'E · rimetti nella stash',
            'E · put it back in the stash',
            'E · devuélvelo al alijo',
          );
        return isDay
          ? L(
              `Stash (${n}): la roba pesante si porta allo Sputnik, che paga di più`,
              `Stash (${n}): take the heavy stuff to the Sputnik, they pay more`,
              `Alijo (${n}): lo pesado se lleva al Sputnik, que paga más`,
            )
          : L(
              `Stash (${n}): all’alba la roba pesante finisce qui`,
              `Stash (${n}): at dawn the heavy stuff ends up here`,
              `Alijo (${n}): al amanecer lo pesado acaba aquí`,
            );
      },
      hands() {
        if (!isDay || !grab.held) return false;
        sendPlace();
        net.send({ t: 'stash', items: [grab.held.id] });
        return true;
      },
    },
    board: {
      prompt() {
        if (isDay)
          return L(
            'E · lavagna: chi fa cosa stanotte, mappa e soffiate',
            'E · blackboard: who does what tonight, map and tips',
            'E · pizarra: quién hace qué esta noche, mapa y chivatazos',
          );
        return canClose()
          ? L(
              'E · chiudi la notte (tutti alla base)',
              'E · end the night (everyone at the base)',
              'E · cierra la noche (todos en la base)',
            )
          : L(
              'Lavagna: il capo chiude la notte da qui',
              'Blackboard: the boss ends the night from here',
              'Pizarra: el jefe cierra la noche desde aquí',
            );
      },
      press() {
        if (isDay) return d.openPanel('lobby');
        if (!canClose())
          return toast(
            L(
              'Solo il capo può chiudere la notte',
              'Only the boss can end the night',
              'Solo el jefe puede cerrar la noche',
            ),
          );
        sendPlace();
        net.send({ t: 'endNight' });
      },
    },
    shop: {
      prompt() {
        return isDay
          ? L(
              'E · lo Zio Tolea, il ricettatore: compra per la banda',
              'E · Uncle Tolea, the fence: buy for the gang',
              'E · el tío Tolea, el perista: compra para la banda',
            )
          : L('Lo Zio Tolea dorme', 'Uncle Tolea is asleep', 'El tío Tolea duerme');
      },
      press() {
        if (!isDay)
          return toast(
            L(
              'Lo Zio Tolea russa. Si compra di giorno.',
              'Uncle Tolea is snoring. You buy during the day.',
              'El tío Tolea ronca. Se compra de día.',
            ),
          );
        return d.openPanel('shop-screen');
      },
    },
    trophies: {
      prompt() {
        return isDay
          ? L(
              'E · la bacheca dei trofei della banda',
              'E · the gang’s trophy board',
              'E · el tablón de trofeos de la banda',
            )
          : L('La bacheca dei trofei', 'The trophy board', 'El tablón de trofeos');
      },
      press() {
        if (isDay) d.openPanel('trophy-screen');
      },
    },
    heistBoard: {
      prompt() {
        return isDay
          ? L(
              'E · la lavagna del colpo in banca',
              'E · the bank heist board',
              'E · la pizarra del golpe al banco',
            )
          : L(
              'La lavagna del colpo: se ne parla di giorno',
              'The heist board: talk about it by day',
              'La pizarra del golpe: se habla de eso de día',
            );
      },
      press() {
        if (isDay) d.openPanel('heist-screen');
      },
    },
    wardrobe: {
      prompt() {
        return L(
          'E · armadio: vestiti, borse, attrezzi, armi',
          'E · wardrobe: clothes, bags, tools, weapons',
          'E · armario: ropa, bolsas, herramientas, armas',
        );
      },
      press() {
        return openPanel(wardrobe, () => wardrobe?.open(player.feet, player.yaw));
      },
    },
    market: {
      // la roba della stash: si vende tenendola in mano
      early() {
        if (!isDay || !grab.held) return false;
        sendPlace();
        net.send({ t: 'depotSell', item: grab.held.id });
        return true;
      },
      prompt() {
        if (isDay && grab.held) {
          const { id, kind } = grab.held;
          return L(
            `E · vendi a ${CASHIER_NAME}: ${ITEMS[kind].name} (${filippPays(id, net.lobby.gang)} lei)`,
            `E · sell to ${CASHIER_NAME}: ${ITEMS[kind].name} (${filippPays(id, net.lobby.gang)} lei)`,
            `E · vende a ${CASHIER_NAME}: ${ITEMS[kind].name} (${filippPays(id, net.lobby.gang)} lei)`,
          );
        }
        return isDay
          ? L(
              `E · ${CASHIER_NAME}, il cassiere dello ${MARKET_NAME}: fai la spesa`,
              `E · ${CASHIER_NAME}, the ${MARKET_NAME} cashier: do some shopping`,
              `E · ${CASHIER_NAME}, el cajero del ${MARKET_NAME}: haz la compra`,
            )
          : L('Lo Sputnik è chiuso', 'The Sputnik is shut', 'El Sputnik está cerrado');
      },
      press() {
        if (!isDay)
          return toast(
            L(
              'Lo Sputnik è chiuso. Filipp riapre di giorno.',
              'The Sputnik is shut. Filipp opens again by day.',
              'El Sputnik está cerrado. Filipp vuelve a abrir de día.',
            ),
          );
        return openPanel(market, () => market?.show());
      },
    },
    clothes: {
      prompt() {
        return isDay
          ? L(
              `E · ${CLERK_NAME}, il commesso: compra i vestiti`,
              `E · ${CLERK_NAME}, the shop assistant: buy clothes`,
              `E · ${CLERK_NAME}, el dependiente: compra ropa`,
            )
          : L(
              'Il negozio di vestiti è chiuso',
              'The clothes shop is shut',
              'La tienda de ropa está cerrada',
            );
      },
      press() {
        if (!isDay)
          return toast(
            L(
              'Il negozio di vestiti è chiuso. Franciscu riapre di giorno.',
              'The clothes shop is shut. Franciscu opens again by day.',
              'La tienda de ropa está cerrada. Franciscu vuelve a abrir de día.',
            ),
          );
        return openPanel(clothes, () => clothes?.show());
      },
    },
    booth: {
      prompt() {
        return booth?.busy()
          ? L('Camerino occupato', 'The fitting room is taken', 'El probador está ocupado')
          : L(
              'E · camerino: cambiati i vestiti',
              'E · fitting room: change your clothes',
              'E · probador: cámbiate de ropa',
            );
      },
      press() {
        if (!booth) return;
        if (booth.busy())
          return toast(
            L(
              'C’è già qualcuno che si cambia. Aspetta che esca.',
              'Someone is already changing in there. Wait till they come out.',
              'Ya hay alguien cambiándose. Espera a que salga.',
            ),
          );
        // si entra: gli altri vedono tirarsi la tenda. Chiudendo ci si ritrova faccia al negozio
        const { x, y, z } = booth.spot;
        return openPanel(wardrobe, () => {
          player.teleport(x, y, z, 0, 0);
          sendPlace();
          wardrobe?.open(booth.spot, Math.PI, true);
        });
      },
    },
    arms: {
      prompt() {
        return isDay
          ? L(
              `E · ${DEALER_NAME}: compra le armi`,
              `E · ${DEALER_NAME}: buy weapons`,
              `E · ${DEALER_NAME}: compra armas`,
            )
          : L(
              `${DEALER_NAME} di notte non vende`,
              `${DEALER_NAME} doesn’t sell at night`,
              `${DEALER_NAME} no vende de noche`,
            );
      },
      press() {
        if (!isDay)
          return toast(
            L(
              `${DEALER_NAME} di notte non vende: torna di giorno.`,
              `${DEALER_NAME} doesn’t sell at night: come back by day.`,
              `${DEALER_NAME} no vende de noche: vuelve de día.`,
            ),
          );
        return openPanel(arms, () => arms?.show());
      },
    },
    mechanic: {
      prompt() {
        if (isDay)
          return L(
            `E · ${MECHANIC_NAME}, il meccanico: pezzi, auto, moto e furgone`,
            `E · ${MECHANIC_NAME}, the mechanic: parts, cars, bike and van`,
            `E · ${MECHANIC_NAME}, el mecánico: piezas, coches, moto y furgoneta`,
          );
        if (heist) return MECHANIC_NAME;
        if (!extraLeft(net.lobby.gang.heist?.extras, 'lamiere'))
          return L(
            `${MECHANIC_NAME}: «Le lamiere sono pronte. Non fatevi sparare»`,
            `${MECHANIC_NAME}: “The plates are ready. Try not to get shot”`,
            `${MECHANIC_NAME}: «Las chapas están listas. Que no os disparen»`,
          );
        return samovar()
          ? L(
              `E · dai il samovar a ${MECHANIC_NAME}: lamiere gratis per il colpo`,
              `E · give ${MECHANIC_NAME} the samovar: free plates for the heist`,
              `E · dale el samovar a ${MECHANIC_NAME}: chapas gratis para el golpe`,
            )
          : L(
              `${MECHANIC_NAME}: «Di notte non vendo. Ma per un samovar ti saldo le lamiere gratis»`,
              `${MECHANIC_NAME}: “I don’t sell at night. But for a samovar I’ll weld you plates for free”`,
              `${MECHANIC_NAME}: «De noche no vendo. Pero por un samovar te sueldo las chapas gratis»`,
            );
      },
      press() {
        sendPlace();
        if (isDay)
          return openPanel(garage.workshop, () => garage.workshop.open(player.feet, 'ponchutov'));
        if (samovar()) net.send({ t: 'extra', buy: 'lamiere' });
      },
    },
    garage: {
      prompt(f) {
        return garage.prompt(f.device);
      },
      press(f) {
        // prima la posizione: il server controlla che si sia davvero lì
        sendPlace();
        const panel = garage.use(f.device);
        if (panel === 'workshop')
          openPanel(garage.workshop, () => garage.workshop.open(player.feet));
        if (panel === 'billiards') openPanel(garage.billiards, () => garage.billiards.open());
        if (panel === 'tv') openPanel(garage.remote, () => garage.remote.open());
        if (typeof panel === 'object') sit(panel.sit);
        return;
      },
    },
  } satisfies Partial<Actions>;
}
