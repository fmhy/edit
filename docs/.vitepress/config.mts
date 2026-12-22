import { fileURLToPath } from 'node:url'
import consola from 'consola'
import UnoCSS from 'unocss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import OptimizeExclude from 'vite-plugin-optimize-exclude'
import { VitePWA } from 'vite-plugin-pwa'
import Terminal from 'vite-plugin-terminal'
import { defineConfig } from 'vitepress'
import {
  commitRef,
  feedback,
  meta,
  nav,
  search,
  sidebar,
  socialLinks
} from './constants'
import {
  generateFeed,
  generateImages,
  generateMeta,
  generateSemanticIndex
} from './hooks'
import { defs, emojiRender, movePlugin } from './markdown/emoji'
import { headersPlugin } from './markdown/headers'
import { localLinksPlugin } from './markdown/localLinks'
import { toggleStarredPlugin } from './markdown/toggleStarred'
import { SEASONAL_WINDOWS } from './theme/themes/seasons'
import { transformsPlugin } from './transformer'
import { replaceNoteLink } from './utils/markdown'

// @unocss-include

const baseUrl = process.env.GITHUB_ACTIONS ? '/edit' : '/'

// Sitemap host. Returns a bare origin from a bare host or http(s) URL, or
// undefined when the value is unusable, so a bad value can never reach the
// sitemap as a broken prefix.
const normaliseHost = (value?: string) => {
  const raw = value?.trim().replace(/\/+$/, '') ?? ''
  if (!raw) return undefined
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(raw)
  const isBareHost = /^[\w.-]+(:\d+)?$/.test(raw)
  if (!hasScheme && !isBareHost) return undefined
  if (hasScheme && !/^https?:\/\//i.test(raw)) return undefined
  try {
    const url = new URL(hasScheme ? raw : `https://${raw}`)
    const isHostOnly = url.pathname === '/' && !url.search && !url.hash
    if (!url.hostname || !isHostOnly) return undefined
    return url.origin
  } catch {
    return undefined
  }
}

// Cloudflare Pages build branches that count as production; previews on any
// other branch advertise their own deployment host.
const productionBranch = 'main'

// Resolution order: an explicit SITE_HOST, then CF_PAGES_URL for a Pages
// preview build, then the production host. Local and CI builds never set the
// Pages variables, so they keep using meta.hostname.
const resolveSiteHost = () => {
  const explicit = normaliseHost(process.env.SITE_HOST)
  if (explicit) return explicit
  const branch = process.env.CF_PAGES_BRANCH
  if (branch && branch !== productionBranch) {
    const preview = normaliseHost(process.env.CF_PAGES_URL)
    if (preview) return preview
  }
  return meta.hostname
}
const siteHost = resolveSiteHost()
export default defineConfig({
  title: 'FMHY',
  description: meta.description,
  titleTemplate: ':title • freemediaheckyeah',
  lang: 'en-US',
  lastUpdated: false,
  cleanUrls: true,
  appearance: true,
  base: baseUrl,
  scrollOffset: { selector: '.fmhy-scroll-inset', padding: 0 },
  srcExclude: ['README.md', 'public/single-page.md', 'single-page'],
  ignoreDeadLinks: true,
  sitemap: {
    hostname: siteHost
  },
  head: [
    ['meta', { name: 'theme-color', content: '#7bc5e4' }],
    ['meta', { name: 'og:type', content: 'website' }],
    ['meta', { name: 'og:locale', content: 'en' }],
    [
      'link',
      { rel: 'icon', type: 'image/svg+xml', href: '/fmhy-nav-logo.svg' }
    ],
    ['link', { rel: 'alternate icon', href: '/fmhy.ico' }],
    [
      'link',
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: 'FMHY RSS Feed',
        href: '/feed.rss'
      }
    ],
    // PWA
    ['link', { rel: 'manifest', href: '/manifest.json' }],
    [
      'link',
      { rel: 'alternate icon', href: '/pwa_icon.png', type: 'image/png' }
    ],
    ['meta', { name: 'keywords', content: meta.keywords.join(' ') }],
    [
      'link',
      { rel: 'apple-touch-icon', href: '/pwa_icon.png', sizes: '192x192' }
    ],
    ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }],
    [
      'meta',
      { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }
    ],
    // Bing site verification
    [
      'meta',
      {
        name: 'msvalidate.01',
        content: 'F3028112EF6F929B562F4B18E58E3691'
      }
    ],
    // Google site verification
    [
      'meta',
      {
        name: 'google-site-verification',
        content: 'XCq-ZTw6VJPQ7gVNEOl8u0JRqfadK7WcsJ0H598Wv9E'
      }
    ],
    // Redirect to main site if embedded in iframe
    [
      'script',
      {},
      `
        (function() {
          if (window.self !== window.top) {
              window.top.location = window.location.href;
          }
        })();
        `
    ],
    // Apply the saved theme synchronously before the page paints, so users
    // who picked a non-default theme don't briefly see the default one.
    [
      'script',
      {},
      `
        (function() {
          try {
            var d = document.documentElement;
            var seasons = ${JSON.stringify(SEASONAL_WINDOWS)};
            var now = new Date();
            var month = now.getMonth();
            var activeSeason = null;
            for (var i = 0; i < seasons.length; i++) {
              if (seasons[i].month === month) {
                activeSeason = { id: seasons[i].id, key: seasons[i].id + ':' + now.getFullYear() };
                break;
              }
            }

            var isSeasonal = function(id) {
              for (var j = 0; j < seasons.length; j++) {
                if (seasons[j].id === id) return true;
              }
              return false;
            };

            var mode = localStorage.getItem('vitepress-display-mode');
            if (!mode) {
              mode = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            }
            var amoled = localStorage.getItem('vitepress-amoled-enabled') === 'true';

            var baseTheme = localStorage.getItem('vitepress-theme-name') || 'color-swarm';
            if (isSeasonal(baseTheme)) baseTheme = 'color-swarm';

            var unlocked = localStorage.getItem('vitepress-seasonal-unlocked') === 'true';
            var savedSeasonal = localStorage.getItem('vitepress-seasonal-theme');
            if (savedSeasonal && !isSeasonal(savedSeasonal)) savedSeasonal = null;
            var dismissed = localStorage.getItem('vitepress-seasonal-dismissed');

            var themeName = baseTheme;
            if (activeSeason) {
              if (dismissed !== activeSeason.key) {
                themeName = activeSeason.id;
              } else if (unlocked && savedSeasonal) {
                themeName = savedSeasonal;
              } else if (savedSeasonal === activeSeason.id) {
                themeName = savedSeasonal;
              }
            } else if (unlocked && savedSeasonal) {
              themeName = savedSeasonal;
            }

            if (mode === 'dark') {
              d.classList.add('dark');
              d.classList.remove('light');
            } else {
              d.classList.add('light');
              d.classList.remove('dark');
            }

            if (mode === 'dark' && amoled) d.classList.add('amoled');
            else d.classList.remove('amoled');

            d.dataset.theme = themeName;
            var isUwu = localStorage.getItem('uwu') === 'true';
            var metaJson = localStorage.getItem('vitepress-theme-vars-meta');
            var meta = metaJson ? JSON.parse(metaJson) : null;
            var metaMatchesTheme = meta && meta.theme === themeName;

            var preloadImg = function(href) {
              if (!href || !document.head) return;
              var link = document.createElement('link');
              link.rel = 'preload';
              link.as = 'image';
              link.href = href;
              document.head.appendChild(link);
            };

            if (metaMatchesTheme && meta.navLogo) {
              d.dataset.navPending = 'true';
              preloadImg(meta.navLogo);
            } else if (isSeasonal(themeName)) {
              d.dataset.navPending = 'true';
            }

            var cachedHero = metaMatchesTheme
              ? (isUwu ? meta.heroUwuImage : meta.heroImage)
              : null;
            if (cachedHero) {
              d.dataset.heroPending = 'true';
              preloadImg(cachedHero);
            } else if (isSeasonal(themeName) || isUwu) {
              d.dataset.heroPending = 'true';
            }

            var varsJson = localStorage.getItem('vitepress-theme-vars');
            if (varsJson && metaMatchesTheme && meta.mode === mode && Boolean(meta.amoled) === amoled) {
              var vars = JSON.parse(varsJson);
              for (var k in vars) {
                if (Object.prototype.hasOwnProperty.call(vars, k) && k.indexOf('--vp-') === 0) {
                  d.style.setProperty(k, vars[k]);
                }
              }
            }
          } catch (e) {}
        })();
        `
    ]
  ],
  transformHead: async (context) => generateMeta(context, meta.hostname),
  buildEnd: async (context) => {
    try {
      await generateImages(context)
      await generateFeed(context)
      await generateSemanticIndex(context)
      consola.success('Build hooks completed successfully.')
    } catch (error) {
      consola.error('Build hook failed:', error)
      throw error
    }
  },
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler'
        }
      }
    },

    resolve: {
      alias: [
        {
          find: /^.*VPSwitchAppearance\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/components/ThemeDropdown.vue', import.meta.url)
          )
        },
        {
          find: /^.*VPLocalSearchBox\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/components/VPLocalSearchBox.vue', import.meta.url)
          )
        },
        {
          find: /^.*VPNav\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/components/VPNav.vue', import.meta.url)
          )
        },
        {
          find: /^.*VPSocialLink\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/components/VPSocialLink.vue', import.meta.url)
          )
        }
      ]
    },
    optimizeDeps: { exclude: ['workbox-window'] },
    plugins: [
      OptimizeExclude(),
      Terminal({
        console: 'terminal',
        output: ['console', 'terminal']
      }),
      UnoCSS({
        configFile: fileURLToPath(
          new URL('../../unocss.config.ts', import.meta.url)
        )
      }),
      AutoImport({
        dts: '../.cache/imports.d.ts',
        imports: ['vue', 'vitepress'],
        vueTemplate: true,
        biomelintrc: {
          enabled: true,
          filepath: './.cache/imports.json'
        }
      }),
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          // Precache only the app shell; images and pages go through runtimeCaching below.
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,woff2}'],
          globIgnores: ['**/*localSearchIndex*.js'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365 // 365 days
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: /\.(?:png|jpe?g|svg|webp|ico)$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'images-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: ({ request }) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'pages-cache',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 // 1 day
                }
              }
            }
          ]
        },
        // Use docs/public/manifest.json (linked in head) instead of a generated one.
        manifest: false
      }),
      transformsPlugin(),
      {
        name: 'custom:adjust-order',
        configResolved(c) {
          movePlugin(
            c.plugins as any,
            'custom:transform-content',
            'before',
            'vitepress'
          )
        }
      }
    ],
    build: {
      reportCompressedSize: false,
      // Shut the fuck up
      chunkSizeWarningLimit: Number.POSITIVE_INFINITY
    }
  },
  markdown: {
    emoji: { defs },
    config(md) {
      md.use(emojiRender)
      md.use(toggleStarredPlugin)
      md.use(localLinksPlugin, baseUrl)
      meta.build.api && md.use(headersPlugin)
      replaceNoteLink(md)
    }
  },
  themeConfig: {
    search,
    footer: {
      message: `${feedback} (rev: ${commitRef})`,
      copyright:
        `© ${new Date().getFullYear()}, <a href="https://i.ibb.co/VJQmQ9t/image.png">Estd 2018.</a>` +
        `<br/> This site does not host any files.`
    },
    editLink: {
      pattern: 'https://github.com/fmhy/edit/edit/main/docs/:path',
      text: 'Edit this page'
    },
    outline: 'deep',
    logo: {
      src: '/fmhy-nav-logo.svg',
      alt: 'FMHY Logo'
    },
    nav,
    sidebar,
    socialLinks
  }
})
