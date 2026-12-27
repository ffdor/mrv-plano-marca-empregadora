import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH permite publicar numa subpasta (ex.: GitHub Pages). No Netlify fica '/'.
export default defineConfig({ base: process.env.BASE_PATH || '/', plugins: [react()] });
