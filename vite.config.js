import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/finsight-wealth-tracker/',
  plugins: [react()],
});
