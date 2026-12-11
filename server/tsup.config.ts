import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  // shared è sorgente TS: va incluso nel bundle, non importato a runtime
  noExternal: ['@game/shared'],
  clean: true,
});
