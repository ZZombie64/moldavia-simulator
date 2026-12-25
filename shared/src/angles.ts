/** un angolo riportato fra -π e π: la strada più corta da un verso all'altro */
export const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
