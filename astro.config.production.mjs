import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()],
  site: 'https://thejumpuniverse.com',
  srcDir: './src/public-site',
  outDir: './dist-public',
});
