import { defineConfig, loadEnv } from 'vite';
import { scriptReader } from './tools/script-reader.js';

export default defineConfig(({ mode }) => ({
  root: '.',
  plugins: [scriptReader(loadEnv(mode, process.cwd(), 'SCRIPT_PATH').SCRIPT_PATH)],
  server: {
    port: 5173, open: true,
    // A custom deny list replaces Vite's defaults. Keep those alongside local scripts.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/script/**'] },
  },
  build: { outDir: 'dist', sourcemap: true },
}));
