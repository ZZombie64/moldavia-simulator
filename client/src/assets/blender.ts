import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { addModel } from './models';

// Tutti i modelli fatti in Blender: basta mettere il .glb in blender/<id>/. Il pupazzo ha le ossa e il suo
// caricatore (pupazzo.ts).
const files = import.meta.glob<string>(
  ['../../../blender/*/*.glb', '!../../../blender/pupazzo/*.glb'],
  { query: '?url', import: 'default', eager: true },
);

/** Da chiamare all'avvio, prima di costruire qualunque asset. */
export async function loadModels() {
  const loader = new GLTFLoader();
  await Promise.all(
    Object.entries(files).map(async ([path, url]) => {
      const file = path.split('/').pop()!.replace('.glb', '');
      addModel(file, (await loader.loadAsync(url)).scene);
    }),
  );
}
