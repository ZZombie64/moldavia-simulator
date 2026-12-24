// Le schermate a schede (impostazioni, comandi): i bottoni sopra e, sotto, la pagina di quella scelta. Si ridisegna
// da capo a ogni giro, così un cambio di lingua si vede subito.

export interface Tab {
  id: string;
  name: () => string;
  /** riempie la pagina */
  fill: (page: HTMLElement) => void;
}

export function createTabs(bar: HTMLElement, page: HTMLElement, tabs: Tab[]) {
  let on = tabs[0]!.id;
  const draw = () => {
    bar.replaceChildren(
      ...tabs.map((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = t.name();
        b.classList.toggle('on', t.id === on);
        b.setAttribute('aria-pressed', String(t.id === on));
        b.addEventListener('click', () => open(t.id));
        return b;
      }),
    );
    page.replaceChildren();
    tabs.find((t) => t.id === on)!.fill(page);
  };
  const open = (id: string) => {
    on = id;
    draw();
    page.scrollTop = 0;
    // il bottone premuto non c'è più: chi va coi tasti riparte da quello nuovo
    bar.querySelector<HTMLElement>('.on')?.focus();
  };
  return {
    draw,
    /** la scheda accanto (LB e RB del controller) */
    step(by: number) {
      const i = tabs.findIndex((t) => t.id === on);
      open(tabs[(i + by + tabs.length) % tabs.length]!.id);
    },
  };
}
