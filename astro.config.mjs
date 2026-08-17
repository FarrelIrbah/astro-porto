// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { unified } from '@astrojs/markdown-remark';
import { rehypeSafeExternalLinks } from './scripts/rehype-safe-external-links.mjs';

export default defineConfig({
  site: 'https://farrelirbah.pages.dev',
  output: 'static',
  trailingSlash: 'never',
  build: {
    // The CSP in public/_headers has no 'unsafe-inline'; Astro's default of inlining
    // small stylesheets would be blocked, so every stylesheet ships as a file.
    inlineStylesheets: 'never',
    format: 'file',
  },
  integrations: [mdx(), sitemap()],
  markdown: {
    processor: unified({ rehypePlugins: [rehypeSafeExternalLinks] }),
    // Prism emits class names; Shiki emits inline style attributes, which the CSP
    // blocks (style-src has no 'unsafe-inline'). Token colours live in global.css and
    // reuse the site palette, so they are contrast-checked like everything else.
    syntaxHighlight: 'prism',
  },
  vite: {
    plugins: [tailwindcss()],
    build: { cssCodeSplit: false },
  },
});
