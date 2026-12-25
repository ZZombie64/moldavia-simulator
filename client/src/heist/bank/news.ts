import { type HeistState, L, PAGER, WHY_LINE, bankWorld, paneX, pick } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { type BankDeps, V } from './kit';
import type { Stage } from './stage';

/** Quello che è cambiato nel colpo, detto a chi gioca. */
export function createNews(d: BankDeps, stage: Stage) {
  const { st } = stage;

  /** quello che è cambiato, detto in una riga */
  const changes = (was: HeistState, next: HeistState) => {
    if (next.loud) return;
    for (const k of Object.keys(next.pagers))
      if (!was.pagers[k])
        d.toast(
          next.answered < PAGER.max
            ? L(
                `Fra poco le suona il cercapersone: tieni E lì accanto per rispondere (${next.answered + 1} di ${PAGER.max}).`,
                `Their pager is about to ring: hold E next to them to answer (${next.answered + 1} of ${PAGER.max}).`,
                `Pronto le sonará el busca: mantén E a su lado para contestar (${next.answered + 1} de ${PAGER.max}).`,
              )
            : L(
                'Il quarto cercapersone: la centrale non ci crede più. L’allarme sta per partire!',
                'The fourth pager: control won’t buy it anymore. The alarm is about to go off!',
                'El cuarto busca: la central ya no se lo cree. ¡La alarma está a punto de saltar!',
              ),
        );
    if (next.answered > was.answered)
      d.toast(
        next.answered < PAGER.max
          ? L(
              `«Tutto a posto.» La centrale ci ha creduto. Risposte rimaste: ${PAGER.max - next.answered}.`,
              `“All clear.” Control bought it. Answers left: ${PAGER.max - next.answered}.`,
              `«Todo en orden.» La central se lo ha creído. Respuestas que quedan: ${PAGER.max - next.answered}.`,
            )
          : L(
              '«Tutto a posto…» Hanno esitato. Un’altra guardia a terra, e suona tutto.',
              '“All clear…” They hesitated. One more guard down and the alarm goes off.',
              '«Todo en orden…» Han dudado. Un guardia más en el suelo y salta la alarma.',
            ),
      );
    if (next.wary > was.wary)
      d.toast(
        L(
          'Hanno trovato qualcosa che non torna: adesso stanno tutte più attente.',
          'They found something odd: they’re all more alert now.',
          'Han encontrado algo raro: ahora están todos más atentos.',
        ),
      );
    for (const i of next.panes)
      if (!was.panes.includes(i) && st.inside) {
        const p = st.inside.plan;
        const at = { x: paneX(p, i), y: 1.745, z: p.doors.find((q) => q.id === 'bancone')!.z };
        sfx.shatter(bankWorld(at), 0.9);
        d.gunfx.glass(V(bankWorld(at)), 1.88, 0.99);
      }
    if (next.camsBroken.length > was.camsBroken.length)
      d.toast(
        L(
          'Telecamera rotta: all’operatore va via lo schermo, e manderà qualcuno a vedere.',
          'Camera broken: the operator’s screen goes black, and they’ll send someone to look.',
          'Cámara rota: al operador se le va la imagen y mandará a alguien a mirar.',
        ),
      );
    if (was.camsOff && !next.camsOff)
      d.toast(
        L(
          'Le telecamere sono ripartite!',
          'The cameras are back on!',
          '¡Las cámaras vuelven a funcionar!',
        ),
      );
    if (next.card && !was.card)
      d.toast(
        L(
          'Avete la tessera del cancello.',
          'You have the gate card.',
          'Tenéis la tarjeta de la reja.',
        ),
      );
    if (next.notes.length > was.notes.length && !next.code)
      d.toast(
        L(
          'Mezzo codice: manca l’altro biglietto.',
          'Half the code: one more note to find.',
          'Medio código: falta la otra nota.',
        ),
      );
    next.levers.forEach((t, i) => {
      if (!!t !== !!was.levers[i] && st.inside) sfx.lever(bankWorld(st.inside.plan.leve[i]!));
    });
    if (next.beamsOff && !was.beamsOff)
      d.toast(L('I raggi sono spenti.', 'The beams are off.', 'Los rayos están apagados.'));
    else if (next.levers.some((t, i) => t && !was.levers[i]))
      d.toast(
        L(
          'Leva giù. L’altra entro 45 secondi, o risale.',
          'Lever down. The other one within 45 seconds, or it springs back.',
          'Palanca bajada. La otra en 45 segundos, o vuelve a subir.',
        ),
      );
    if (next.boxes.length > was.boxes.length)
      d.toast(
        next.bonus > was.bonus
          ? L(
              'C’era dell’oro: è un bonus, non occupa il borsone.',
              'There was gold in it: a bonus, it takes no room in your bag.',
              'Había oro: es un extra, no ocupa sitio en la bolsa.',
            )
          : L('Vuota: solo carte.', 'Empty: just papers.', 'Vacía: solo papeles.'),
      );
    if (next.event && next.event.what !== was.event?.what) {
      const what = next.event.what;
      if (what === 'telefono')
        d.toast(
          L(
            'Squilla un telefono negli uffici: se nessuno alza, verranno a vedere.',
            'A phone is ringing in the offices: if nobody picks up, they’ll come and check.',
            'Suena un teléfono en las oficinas: si nadie lo coge, vendrán a mirar.',
          ),
        );
      else if (what === 'ronda')
        d.toast(
          L(
            'La ronda: un milite entra dalla porta davanti. Nascondetevi finché non se ne va.',
            'The patrol: an officer is coming in through the front. Hide until they leave.',
            'La ronda: un miliciano entra por la puerta principal. Escondeos hasta que se vaya.',
          ),
        );
      else {
        sfx.lever(bankWorld({ x: 0, y: 2, z: 0 }));
        d.toast(
          L(
            'È andata via la luce! Telecamere cieche per quaranta secondi: adesso.',
            'The power is out! Cameras blind for forty seconds: now’s the time.',
            '¡Se ha ido la luz! Cámaras ciegas durante cuarenta segundos: ahora.',
          ),
        );
      }
    }
    if (was.event?.what === 'buio' && !next.event)
      d.toast(L('È tornata la luce.', 'The power is back.', 'Ha vuelto la luz.'));
  };

  /** quello che si dice anche ad allarme partito: allarme, telecamere, chiavi, trapano, ponte */
  const warnings = (was: HeistState, next: HeistState) => {
    if (next.loud && !was.loud) {
      sfx.siren(bankWorld({ x: 0, y: 3, z: 0 }));
      d.glitch(0.7);
      d.toast(
        `${next.why ? pick(WHY_LINE[next.why]) : ''}. ${L('L’allarme è partito!', 'The alarm is off!', '¡Ha saltado la alarma!')}`,
      );
    }
    if (next.alarmOff && !was.alarmOff)
      d.toast(
        L(
          'Allarme staccato: niente sirena, e la teca si può rompere.',
          'Alarm disconnected: no siren, and the case can be broken.',
          'Alarma desconectada: sin sirena, y ya se puede romper la vitrina.',
        ),
      );
    if (next.camsOff && !was.camsOff)
      d.toast(L('Telecamere spente.', 'Cameras off.', 'Cámaras apagadas.'));
    if (next.keys && !was.keys)
      d.toast(
        L(
          'Avete le chiavi della banca.',
          'You have the bank keys.',
          'Tenéis las llaves del banco.',
        ),
      );
    if (next.code && !was.code)
      d.toast(
        L(
          'Avete il codice del caveau.',
          'You have the vault code.',
          'Tenéis el código de la cámara acorazada.',
        ),
      );
    if (next.drill?.jam && !was.drill?.jam)
      d.toast(
        L('Il trapano si è inceppato!', 'The drill has jammed!', '¡El taladro se ha atascado!'),
      );
    // (l'auto distrutta per strada ha il suo avviso: escape.ts)
    if (!next.car && was.car && next.chase?.car !== 0 && next.chase?.old === was.chase?.old)
      d.toast(
        L(
          'L’auto è finita nel lago. Il bottino è sulla riva, dalla parte del quartiere: raccoglietelo.',
          'The car is in the lake. The loot is on the shore, on the neighbourhood side: pick it up.',
          'El coche ha acabado en el lago. El botín está en la orilla, del lado del barrio: recogedlo.',
        ),
      );
    if (next.bridge && !was.bridge)
      d.toast(
        L(
          'Il guardiano sta alzando il ponte! Saltatelo, oppure riabbassatelo dalla garitta.',
          'The keeper is raising the bridge! Jump it, or lower it again from the hut.',
          '¡El guarda está subiendo el puente! Saltadlo, o volved a bajarlo desde la garita.',
        ),
      );
    if (!next.bridge && was.bridge)
      d.toast(L('Il ponte scende.', 'The bridge is coming down.', 'El puente baja.'));
  };

  return { changes, warnings };
}

export type News = ReturnType<typeof createNews>;
