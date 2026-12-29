// @ts-check
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import AstroPWA from '@vite-pwa/astro';
import tailwindcss from '@tailwindcss/vite';

const site = process.env.SITE || 'https://mpichi.likeur.xyz';

const offlinePage = readFileSync(new URL('./public/offline.html', import.meta.url));

export default defineConfig({
  site,
  redirects: {
    '/recettes/bugali-kivu': '/recettes/bukari-katanga/',
    '/en/recettes/bugali-kivu': '/en/recettes/bukari-katanga/',
    '/ln/recettes/bugali-kivu': '/ln/recettes/bukari-katanga/',
    '/recettes/brochettes-lubumbashi': '/recettes/brochettes-boeuf/',
    '/en/recettes/brochettes-lubumbashi': '/en/recettes/brochettes-boeuf/',
    '/ln/recettes/brochettes-lubumbashi': '/ln/recettes/brochettes-boeuf/',
  },
  devToolbar: {
    enabled: false,
  },
  i18n: {
    defaultLocale: 'fr',
    locales: ['fr', 'en', 'ln'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'fr',
        locales: {
          fr: 'fr-CD',
          en: 'en',
          ln: 'ln',
        },
      },
      filter: (page) =>
        !page.includes('/llms') &&
        !page.endsWith('/robots.txt') &&
        !page.includes('/404') &&
        !page.endsWith('/404.html'),
    }),
    AstroPWA({
      registerType: 'prompt',
      manifest: {
        name: 'Mpichi — Catalogue de recettes congolaises',
        short_name: 'Mpichi',
        description:
          'Mpichi répertorie le catalogue des recettes congolaises de la République démocratique du Congo — gestes, régions et traditions.',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#2a1b15',
        theme_color: '#2a1b15',
        lang: 'fr',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Recettes',
            url: '/recettes',
            icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Favoris',
            url: '/favoris',
            icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Proposer une recette',
            url: '/proposer',
            icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
        screenshots: [
          {
            src: '/screenshots/accueil.jpg',
            sizes: '1080x1920',
            type: 'image/jpeg',
            form_factor: 'narrow',
            label: 'Accueil de Mpichi',
          },
          {
            src: '/screenshots/catalogue.jpg',
            sizes: '1080x1920',
            type: 'image/jpeg',
            form_factor: 'narrow',
            label: 'Catalogue des recettes, avec recherche et filtres',
          },
          {
            src: '/screenshots/recette.jpg',
            sizes: '1080x1920',
            type: 'image/jpeg',
            form_factor: 'narrow',
            label: 'Fiche d’une recette',
          },
          {
            src: '/screenshots/catalogue-large.jpg',
            sizes: '1280x800',
            type: 'image/jpeg',
            form_factor: 'wide',
            label: 'Catalogue des recettes sur ordinateur',
          },
        ],
      },
      workbox: {
        // Seule la page de secours est préchargée ; le reste est gardé à la consultation.
        // Déclarée ici et non via globPatterns, car le plugin retirerait « .html » de l’URL.
        globPatterns: [],
        additionalManifestEntries: [
          {
            url: '/offline.html',
            revision: createHash('md5').update(offlinePage).digest('hex'),
          },
        ],
        // Sinon le plugin servirait une page précachée pour toutes les navigations.
        navigateFallback: undefined,
        // Actif dès la première visite et à chaque déploiement : les pages venant
        // du réseau, aucune version n’est à valider par le visiteur.
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            // Pages : navigations classiques et requêtes fetch du ClientRouter.
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && !/\.[a-z0-9]+$/i.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'pages',
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 60,
                purgeOnQuotaError: true,
              },
              cacheableResponse: {
                statuses: [200],
              },
              precacheFallback: {
                fallbackURL: '/offline.html',
              },
              plugins: [
                {
                  // Une seule copie par page : sans paramètres ni barre finale.
                  cacheKeyWillBeUsed: async ({ request }) => {
                    const { origin, pathname } = new URL(request.url);
                    return origin + (pathname.replace(/\/+$/, '') || '/');
                  },
                },
              ],
            },
          },
          {
            // Fichiers au nom haché, donc immuables. Les anciens restent utiles
            // aux pages conservées avant un déploiement.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/_astro/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'assets',
              expiration: {
                maxEntries: 80,
                purgeOnQuotaError: true,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === 'image',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'images',
              expiration: {
                maxEntries: 40,
                purgeOnQuotaError: true,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/commons\.wikimedia\.org\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'wikimedia-images',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 30,
                purgeOnQuotaError: true,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/i\.ytimg\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'youtube-thumbs',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  vite: {
    // Tailwind’s Vite plugin types can disagree with Astro’s bundled Vite copy.
    plugins: [/** @type {any} */ (tailwindcss())],
  },
});
