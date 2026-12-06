import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';

// Detect deployment target: GitHub Pages needs /portfolio/ base, Netlify uses root
const isGitHubPages = process.env.GITHUB_ACTIONS === 'true';

// https://astro.build/config
export default defineConfig({
  site: 'https://gerbas.io',
  base: isGitHubPages ? '/portfolio/' : '/',
  compressHTML: true,
  output: 'static',
  integrations: [svelte(), sitemap()],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: {
    format: 'file',
    assets: '_astro'
  },
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp'
    }
  },
  vite: {
    build: {
      cssCodeSplit: true
    },
    css: {
      transformer: 'lightningcss'
    }
  }
});
