import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build is one self-contained HTML file: it opens straight from disk.
export default defineConfig({
  plugins: [viteSingleFile()],
  server: { port: 5187, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
});
