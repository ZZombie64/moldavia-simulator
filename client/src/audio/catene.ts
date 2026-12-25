// Le catene di nodi che finiscono col loro suono. Un nodo rimasto attaccato dopo la fine il browser continua a
// calcolarlo finché non passa a raccogliere la memoria: a raffiche se ne accumulano migliaia, il thread dell'audio non
// sta più dietro e il gioco resta muto. Quindi ogni sorgente, quando finisce, stacca i suoi nodi; l'ultima stacca anche
// l'uscita comune (volume, panorama, eco).

interface Chain {
  nodes: AudioNode[];
  sources: Set<AudioScheduledSourceNode>;
}
const chains = new WeakMap<AudioNode, Chain>();

/** head è dove si collegano le sorgenti; nodes tutto quello che va staccato con l'ultima (head compreso) */
export function chain<T extends AudioNode>(head: T, nodes: AudioNode[]): T {
  chains.set(head, { nodes, sources: new Set() });
  return head;
}

/** i nodi di un'uscita, per chi ci costruisce sopra la sua catena */
export const nodesOf = (head: AudioNode) => chains.get(head)?.nodes ?? [];

/** src suona in dest passando per own: alla fine si stacca tutto. Va chiamata prima di src.start */
export function feed(src: AudioScheduledSourceNode, own: AudioNode[], dest: AudioNode) {
  const to = chains.get(dest);
  to?.sources.add(src);
  src.onended = () => {
    src.disconnect();
    for (const n of own) n.disconnect();
    if (!to) return;
    to.sources.delete(src);
    if (!to.sources.size) for (const n of to.nodes) n.disconnect();
  };
}

/** zittisce subito un'uscita (il posto serve a un altro): sfuma in un attimo, senza schiocchi */
export function cut(head: AudioNode) {
  const to = chains.get(head);
  if (!to) return;
  const t = head.context.currentTime;
  if (head instanceof GainNode) head.gain.setTargetAtTime(0, t, 0.006);
  for (const s of to.sources) s.stop(t + 0.04);
}
