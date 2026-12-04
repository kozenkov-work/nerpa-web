import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import path from 'path'
import documentation from './scripts/documentation.js';

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [preact(), documentation()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    },
    extensions: ['.js', '.jsx']
  }
});
