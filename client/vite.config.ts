import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', '');
  const serverPort = env.SERVER_PORT || '3001';

  return {
    envDir: '..', // .env nella root del monorepo
    build: {
      chunkSizeWarningLimit: 1000, // three.js da solo pesa ~600 kB
      // i modelli piccoli restano file: dentro Discord un indirizzo data: può essere bloccato
      assetsInlineLimit: (file) => (file.endsWith('.glb') ? false : undefined),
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
