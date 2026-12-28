import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH: caminho onde a ferramenta mora (definido no netlify.toml).
export default defineConfig({ base: process.env.BASE_PATH || '/', plugins: [react()] });
