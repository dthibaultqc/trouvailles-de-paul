import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://trouvailles-de-paul.vercel.app',
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'directory',
  },
});
