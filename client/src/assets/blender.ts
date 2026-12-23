import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { modelFiles } from './modelFiles';
import { addModel } from './models';

// Tutti i modelli fatti in Blender: basta mettere il .glb in blender/<id>/. Il pupazzo ha le ossa e il suo
// caricatore (pupazzo.ts).

/** Da chiamare all'avvio, prima di costruire qualunque asset. */
export async function loadModels() {
  const loader = new GLTFLoader();
  await Promise.all(
    (await modelFiles()).map(async ([file, data]) => {
      addModel(file, (await loader.parseAsync(data, '')).scene);
    }),
  );
}
