import {
  CLEAN_WEEKS,
  L,
  WEEK_NIGHTS,
  quotaDue,
  quotaOf,
  type LobbyState,
  type NightSummary,
} from '@game/shared';

// La quota della settimana (shared/src/quota.ts) sullo schermo: il foglio in cima al bancone, dove si versa, e la riga nel
// resoconto dell'alba.

const nights = (n: number) =>
  n === 1
    ? L('manca una notte', 'one night left', 'queda una noche')
    : L(`mancano ${n} notti`, `${n} nights left`, `quedan ${n} noches`);

export function renderQuota(box: HTMLElement, lobby: LobbyState, pay: (amount: number) => void) {
  const q = quotaOf(lobby.gang);
  const due = quotaDue(q, lobby.players.length);
  const left = Math.max(0, due - q.paid);
  const last = q.night >= WEEK_NIGHTS;
  const when = last
    ? L(
        'ULTIMO GIORNO: si paga prima di uscire',
        'LAST DAY: pay before you head out',
        'ÚLTIMO DÍA: se paga antes de salir',
      )
    : nights(WEEK_NIGHTS - q.night);
  const warned = q.warned
    ? `<p class="warned">${L(
        `AVVISO: un’altra settimana mancata e la banda è finita. Pagate di fila: ${q.streak} su ${CLEAN_WEEKS}, poi si toglie`,
        `WARNING: miss another week and the gang is done. Paid in a row: ${q.streak} of ${CLEAN_WEEKS}, then it’s lifted`,
        `AVISO: otra semana fallida y se acabó la banda. Pagadas seguidas: ${q.streak} de ${CLEAN_WEEKS}, y se retira`,
      )}</p>`
    : '';
  box.innerHTML =
    `<div class="what"><b>${L('LA QUOTA', 'THE QUOTA', 'LA CUOTA')} · ${L('SETTIMANA', 'WEEK', 'SEMANA')} ${q.week + 1}</b>` +
    `<span class="${last && left ? 'now' : ''}">${when}</span></div>` +
    `<div class="track"><i style="width:${Math.min(100, (q.paid / due) * 100)}%"></i><em>${q.paid} / ${due} lei</em></div>${warned}`;
  const row = document.createElement('div');
  row.className = 'pay';
  if (left) {
    for (const n of [50, 200, left]) {
      if (n > left || (n === left && row.querySelector(`[data-n="${n}"]`))) continue;
      const b = document.createElement('button');
      b.dataset.n = `${n}`;
      b.textContent =
        n === left
          ? L(`VERSA TUTTO (${n})`, `PAY IT ALL (${n})`, `PAGAR TODO (${n})`)
          : L(`VERSA ${n}`, `PAY ${n}`, `PAGAR ${n}`);
      b.disabled = lobby.gang.money < n;
      b.onclick = () => pay(n);
      row.append(b);
    }
    const note = document.createElement('small');
    note.textContent = L(
      'Quello che si versa non torna indietro',
      'What you pay in doesn’t come back',
      'Lo que se paga no vuelve',
    );
    row.append(note);
  } else {
    const ok = document.createElement('strong');
    ok.textContent = L(
      '✔ PAGATA PER QUESTA SETTIMANA',
      '✔ PAID FOR THIS WEEK',
      '✔ PAGADA POR ESTA SEMANA',
    );
    row.append(ok);
  }
  box.append(row);
}

/** la riga nel resoconto dell'alba */
export function quotaLine({ quota: q }: NightSummary) {
  if (!q) return '';
  const left = Math.max(0, q.due - q.paid);
  const name = L('Quota della settimana', 'This week’s quota', 'Cuota de la semana');
  const line = (text: string, bad: boolean) =>
    `<p class="${bad ? 'lost' : 'quota-ok'}">${text}</p>`;
  if (q.end === 'pagata' || q.end === 'tolto')
    return line(
      `${name}: ${L('pagata', 'paid', 'pagada')} · ${q.due} lei${q.end === 'tolto' ? L('. L’avviso è tolto', '. The warning is lifted', '. Se retira el aviso') : ''}`,
      false,
    );
  if (q.end === 'avviso')
    return line(
      L(
        `Quota mancata: ${q.paid} lei su ${q.due}. È il primo avviso: alla prossima la banda è finita.`,
        `Quota missed: ${q.paid} lei out of ${q.due}. That’s your warning: miss another and the gang is done.`,
        `Cuota fallida: ${q.paid} lei de ${q.due}. Es el primer aviso: a la próxima se acabó la banda.`,
      ),
      true,
    );
  if (q.end === 'fine')
    return line(
      L(
        `Seconda quota mancata: ${q.paid} lei su ${q.due}.`,
        `Second quota missed: ${q.paid} lei out of ${q.due}.`,
        `Segunda cuota fallida: ${q.paid} lei de ${q.due}.`,
      ),
      true,
    );
  if (!left) return line(`${name}: ${L('già pagata', 'already paid', 'ya pagada')}`, false);
  return line(
    `${name}: ${q.paid} / ${q.due} lei · ${
      q.left
        ? nights(q.left)
        : L(
            'si paga OGGI, dallo Zio Tolea',
            'pay TODAY, at Uncle Tolea’s',
            'se paga HOY, donde el tío Tolea',
          )
    }`,
    !q.left,
  );
}
