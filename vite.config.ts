import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // Seamlessly compiles Tailwind v4 styles
  ],
  base: '/it-tracker/', // CRITICAL: Prevents the Electron white screen bug
});