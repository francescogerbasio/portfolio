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
  // build.format 'file' emits /about.html; match the canonicals.
  integrations: [svelte(), sitemap({ serialize: (item) => ({ ...item, url: item.url.replace('/portfolio/', '/').replace(/([^/])$/, '$1.html') }) })],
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
