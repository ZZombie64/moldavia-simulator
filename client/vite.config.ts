import { defineConfig, loadEnv } from 'vite';
import { modelli } from './modelli';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', '');
  const serverPort = env.SERVER_PORT || '3001';

  return {
    plugins: [modelli()],
    envDir: '..', // .env nella root del monorepo
    build: {
      // il gioco, e la pagina dell'antenna che si apre nel browser
      rollupOptions: { input: ['index.html', 'antenna.html'] },
      chunkSizeWarningLimit: 1000, // three.js da solo pesa ~600 kB
    },
    server: {
      port: 5173,
      // il tunnel (cloudflared) espone Vite: Discord lo carica in iframe da lì
      allowedHosts: ['.trycloudflare.com'],
      proxy: {
        '/api': { target: `http://localhost:${serverPort}`, ws: true },
      },
    },
  };
});
