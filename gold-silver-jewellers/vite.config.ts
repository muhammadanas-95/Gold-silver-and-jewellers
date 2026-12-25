import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

// Demo build: send the hard-coded local API addresses to the in-browser API in src/demo.ts.
const demoMode = {
  name: 'demo-mode',
  enforce: 'pre' as const,
  transform: (code: string, id: string) =>
    id.includes('/src/') ? code.replace(/http:\/\/(127\.0\.0\.1|localhost):8000/g, '') : null,
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [
      react({
        // Yeh line add karein taake React 17+ ka automatic transform force ho
        jsxRuntime: 'automatic',
      }), 
      tailwindcss(),
      env.VITE_DEMO === 'true' && demoMode
    ],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    // Production build ke liye source maps disable kar dein (optional, but good for speed)
    build: {
      sourcemap: false,
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});