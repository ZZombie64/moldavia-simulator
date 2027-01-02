import { gltfLoader, eachModel } from './modelFiles';
import { addModel } from './models';

// Tutti i modelli fatti in Blender: basta mettere il .glb in blender/<id>/. Il pupazzo ha le ossa e il suo
// caricatore (pupazzo.ts).

/** Da chiamare all'avvio, prima di costruire qualunque asset. */
export async function loadModels() {
  const loader = gltfLoader();
  await eachModel(async (file, data) => {
    addModel(file, (await loader.parseAsync(data, '')).scene);
  });
}
