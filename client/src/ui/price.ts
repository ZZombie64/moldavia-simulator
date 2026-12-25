/** il cartellino di una cosa ancora bloccata: il prezzo si vede sempre, sotto c'è cosa manca */
export const priceAndLock = (price: number, lock: string) =>
  `${price} lei<em class="why">${lock}</em>`;
