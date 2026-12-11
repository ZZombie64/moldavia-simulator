/** Impostazioni locali del giocatore, salvate nel browser. */
export const settings = {
  sensitivity: 1,
  fov: 75,
  brightness: 1,
};

const KEY = 'settings-v1';
try {
  Object.assign(settings, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
} catch {
  // impostazioni corrotte: si usano quelle predefinite
}

export function saveSettings() {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
