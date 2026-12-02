/**
 *  Copyright (c) 2025 taskylizard. Apache License 2.0.
 *
 *  Licensed under the Apache License, Version 2.0 (the "License");
 *  you may not use this file except in compliance with the License.
 *  You may obtain a copy of the License at
 *
 *  http://www.apache.org/licenses/LICENSE-2.0
 *
 *  Unless required by applicable law or agreed to in writing, software
 *  distributed under the License is distributed on an "AS IS" BASIS,
 *  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import type { DefaultTheme } from 'vitepress'

// @unocss-include

export const meta = {
  name: 'freemediaheckyeah',
  description: 'The largest collection of free stuff on the internet!',
  hostname: 'https://fmhy.net',
  keywords: ['stream', 'movies', 'gaming', 'reading', 'anime'],
  build: {
    api: true,
    nsfw: true
  }
}

interface IconLinkSpec {
  label: string
  iconClass: string
  name?: string
  tooltip?: string
  requireSlash?: boolean
}

export const ICON_LINKS: IconLinkSpec[] = [
  { label: 'Discord', iconClass: 'i-carbon:logo-discord' },
  { label: 'GitHub', iconClass: 'i-carbon:logo-github' },
  { label: 'GitLab', iconClass: 'i-carbon:logo-gitlab', requireSlash: true },
  { label: 'Source Code', iconClass: 'i-gravity-ui:code' },
  { label: 'Telegram', iconClass: 'i-mdi:telegram' },
  { label: 'Subreddit', tooltip: 'Reddit', iconClass: 'i-mdi:reddit' },
  { label: 'X', iconClass: 'i-carbon:logo-x' },
  { label: 'Mastodon', iconClass: 'i-mdi:mastodon' },
  { label: 'BlueSky', iconClass: 'i-carbon:logo-bluesky' },
  {
    name: 'Tor',
    label: '.onion',
    iconClass: 'i-simple-icons:torbrowser w-1em h-1em'
  }
]

export const REDDIT_WIKI_PATHS: Record<string, string> = {
  ai: '/ai',
  'adblock-vpn-privacy': '/privacy',
  android: '/mobile',
  games: '/gaming',
  reading: '/reading',
  download: '/downloading',
  torrent: '/torrenting',
  edu: '/educational',
  'system-tools': '/system-tools',
  'file-tools': '/file-tools',
  'internet-tools': '/internet-tools',
  'social-media': '/social-media-tools',
  'text-tools': '/text-tools',
  'video-tools': '/video-tools',
  'audio-tools': '/audio-tools',
  'game-tools': '/gaming-tools',
  video: '/video',
  audio: '/audio',
  linux: '/linux-macos',
  'non-eng': '/non-english',
  misc: '/misc',
  storage: '/storage',
  'dev-tools': '/developer-tools',
  'image-tools': '/image-tools'
}

export const excluded = [
  'readme.md',
  'single-page',
  'single-page.md',
  'feedback.md',
  'index.md',
  'sandbox.md',
  'startpage.md'
]

// Strip the URL scheme and a leading "www." so "https://www.pi-hole.net/x" and
// "pi-hole.net/x" compare the same way. Shared by the build-time index
// (constants.ts) and the client search box so they normalize identically.
export const stripSchemeAndWww = (value: string) =>
  value.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^www\./, '')

const TRACKING_QUERY_PARAMS = new Set([
  'fbclid',
  'gclid',
  'gbraid',
  'mc_cid',
  'mc_eid',
  'wbraid'
])

export function normalizeSearchUrl(value: string) {
  const stripped = stripSchemeAndWww(value)
  const hashIndex = stripped.indexOf('#')
  const withoutHash = hashIndex === -1 ? stripped : stripped.slice(0, hashIndex)
  const hash = hashIndex === -1 ? '' : stripped.slice(hashIndex + 1)
  const queryIndex = withoutHash.indexOf('?')

  if (queryIndex === -1) return hash ? `${withoutHash}#${hash}` : withoutHash

  const hostPath = withoutHash.slice(0, queryIndex)
  const params = new URLSearchParams(withoutHash.slice(queryIndex + 1))
  for (const key of [...params.keys()]) {
    if (key.startsWith('utm_') || TRACKING_QUERY_PARAMS.has(key)) {
      params.delete(key)
    }
  }

  const query = params.toString()
  return `${hostPath}${query ? `?${query}` : ''}${hash ? `#${hash}` : ''}`
}

const safeEnv = (key: string) =>
  typeof process !== 'undefined' ? process.env?.[key] : undefined

// Treat the common falsy spellings as "off", not just the exact string 'false'.
const isFalsy = (val?: string) =>
  ['false', '0', 'no', 'off'].includes((val ?? '').trim().toLowerCase())

if (isFalsy(safeEnv('FMHY_BUILD_NSFW'))) {
  meta.build.nsfw = false
}
if (isFalsy(safeEnv('FMHY_BUILD_API'))) {
  meta.build.api = false
}

const formatCommitRef = (commitRef: string) =>
  `<a href="https://github.com/fmhy/edit/commit/${commitRef}">${commitRef.slice(0, 8)}</a>`

const cfStart = safeEnv('CF_PAGES_COMMIT_SHA')
const commitStart = safeEnv('COMMIT_REF')

export const commitRef =
  safeEnv('CF_PAGES') && cfStart
    ? formatCommitRef(cfStart)
    : commitStart
      ? formatCommitRef(commitStart)
      : 'dev'

export const feedback = `<a href="/feedback" class="feedback-footer">Made with ❤</a>`

export const socialLinks: DefaultTheme.SocialLink[] = [
  { icon: 'github', link: 'https://github.com/fmhy/edit' },
  { icon: 'discord', link: '/other/discord' },
  {
    icon: 'reddit',
    link: 'https://reddit.com/r/FREEMEDIAHECKYEAH'
  }
]

export const nav: DefaultTheme.NavItem[] = [
  { text: '📚 Beginners Guide', link: '/beginners-guide' },
  { text: '📑 Changelog', link: '/posts/changelog-sites' },
  {
    text: '🛠️ Tools',
    items: [
      { text: '🔎 FMHY Search', link: '/posts/search' },
      { text: '🚀 Startpage', link: '/startpage' },
      { text: '🇸 SearXNG', link: 'https://searx.fmhy.net/' },
      { text: '🛡️ SafeGuard', link: 'https://github.com/fmhy/FMHY-SafeGuard' },
      {
        text: '🔖 Bookmarks',
        link: 'https://github.com/mian196/fmhy-bookmarks-extension'
      },
      { text: '🖥️ Selfhosting', link: '/other/selfhosting' }
    ]
  },
  {
    text: '➕ More',
    items: [
      { text: '❓ FAQs', link: '/other/FAQ' },
      { text: '🤝 Contributing', link: '/other/contributing' },
      { text: '💬 Feedback', link: '/feedback' },
      { text: '💾 Backups', link: '/other/backups' },
      { text: '📖 Piracy Glossary', link: 'https://fluffle.cc/piracyglossary' },
      {
        text: '🕊️ SFW FMHY',
        link: 'https://fmhy.vencat.dev/other/backups#sfw-instances'
      },
      {
        text: '🏷️ FMHY Badge',
        link: 'https://jmcrafter26.github.io/badges/cozy/?search=fmhy'
      },
      { text: '🎨 Wallpapers', link: '/other/wallpapers' },
      {
        text: '💡 Site Hunting',
        link: 'https://www.reddit.com/r/FREEMEDIAHECKYEAH/wiki/find-new-sites/'
      }
    ]
  }
]

const wikiSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '<span class="i-twemoji:books"></span> Beginners Guide',
    link: '/beginners-guide'
  },
  {
    text: '<span class="i-twemoji:newspaper"></span> Posts',
    link: '/posts'
  },
  {
    text: '<span class="i-twemoji:light-bulb"></span> Contribute',
    link: '/other/contributing'
  },
  {
    text: 'Wiki',
    collapsed: false,
    items: [
      {
        text: '<span class="i-twemoji:name-badge"></span> Adblocking / Privacy',
        link: '/privacy'
      },
      {
        text: '<span class="i-twemoji:robot"></span> Artificial Intelligence',
        link: '/ai'
      },
      {
        text: '<span class="i-twemoji:television"></span> Movies / TV / Anime',
        link: '/video'
      },
      {
        text: '<span class="i-twemoji:musical-note"></span> Music / Podcasts / Radio',
        link: '/audio'
      },
      {
        text: '<span class="i-twemoji:video-game"></span> Gaming / Emulation',
        link: '/gaming'
      },
      {
        text: '<span class="i-twemoji:green-book"></span> Books / Comics / Manga',
        link: '/reading'
      },
      {
        text: '<span class="i-twemoji:floppy-disk"></span> Downloading',
        link: '/downloading'
      },
      {
        text: '<span class="i-twemoji:cyclone"></span> Torrenting',
        link: '/torrenting'
      },
      {
        text: '<span class="i-twemoji:brain"></span> Educational',
        link: '/educational'
      },
      {
        text: '<span class="i-twemoji:mobile-phone"></span> Android / iOS',
        link: '/mobile'
      },
      {
        text: '<span class="i-twemoji:penguin"></span> Linux / macOS',
        link: '/linux-macos'
      },
      {
        text: '<span class="i-twemoji:globe-showing-asia-australia"></span> Non-English',
        link: '/non-english'
      },
      {
        text: '<span class="i-twemoji:file-folder"></span> Miscellaneous',
        link: '/misc'
      }
    ]
  },
  {
    text: 'Tools',
    collapsed: false,
    items: [
      {
        text: '<span class="i-twemoji:laptop"></span> System Tools',
        link: '/system-tools'
      },
      {
        text: '<span class="i-twemoji:card-file-box"></span> File Tools',
        link: '/file-tools'
      },
      {
        text: '<span class="i-twemoji:paperclip"></span> Internet Tools',
        link: '/internet-tools'
      },
      {
        text: '<span class="i-twemoji:left-speech-bubble"></span> Social Media Tools',
        link: '/social-media-tools'
      },
      {
        text: '<span class="i-twemoji:memo"></span> Text Tools',
        link: '/text-tools'
      },
      {
        text: '<span class="i-twemoji:alien-monster"></span> Gaming Tools',
        link: '/gaming-tools'
      },
      {
        text: '<span class="i-twemoji:camera"></span> Image Tools',
        link: '/image-tools'
      },
      {
        text: '<span class="i-twemoji:videocassette"></span> Video Tools',
        link: '/video-tools'
      },
      {
        text: '<span class="i-twemoji:speaker-high-volume"></span> Audio Tools',
        link: '/audio#audio-tools'
      },
      {
        text: '<span class="i-twemoji:red-apple"></span> Educational Tools',
        link: '/educational#educational-tools'
      },
      {
        text: '<span class="i-twemoji:man-technologist"></span> Developer Tools',
        link: '/developer-tools'
      }
    ]
  },
  {
    text: 'More',
    collapsed: true,
    items: [
      meta.build.nsfw
        ? {
            text: '<span class="i-twemoji:no-one-under-eighteen"></span> NSFW',
            link: 'https://rentry.org/NSFW-Checkpoint'
          }
        : {},
      {
        text: '<span class="i-twemoji:warning"></span> Unsafe Sites',
        link: '/unsafe'
      },
      {
        text: '<span class="i-twemoji:wastebasket"></span> Recently Removed',
        link: '/recently-removed'
      },
      {
        text: '<span class="i-twemoji:package"></span> Storage',
        link: '/storage'
      }
    ]
  }
]

const otherSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '<span class="i-twemoji:books"></span> Beginners Guide',
    link: '/beginners-guide'
  },
  {
    text: '<span class="i-twemoji:newspaper"></span> Posts',
    link: '/posts'
  },
  {
    text: 'Tools',
    collapsed: false,
    items: [
      {
        text: '<span class="i-twemoji:magnifying-glass-tilted-right"></span> FMHY Search',
        link: '/posts/search'
      },
      {
        text: '<span class="i-twemoji:rocket"></span> Startpage',
        link: '/startpage'
      },
      {
        text: '<span class="i-twemoji:magnifying-glass-tilted-left"></span> SearXNG',
        link: 'https://searx.fmhy.net/'
      },
      {
        text: '<span class="i-twemoji:shield"></span> SafeGuard',
        link: 'https://github.com/fmhy/FMHY-SafeGuard'
      },
      {
        text: '<span class="i-twemoji:bookmark"></span> Bookmarks',
        link: 'https://github.com/mian196/fmhy-bookmarks-extension'
      },
      {
        text: '<span class="i-twemoji:desktop-computer"></span> Selfhosting',
        link: '/other/selfhosting'
      }
    ]
  },
  {
    text: 'More',
    collapsed: false,
    items: [
      {
        text: '<span class="i-twemoji:red-question-mark"></span> FAQs',
        link: '/other/FAQ'
      },
      {
        text: '<span class="i-twemoji:handshake"></span> Contributing',
        link: '/other/contributing'
      },
      {
        text: '<span class="i-twemoji:speech-balloon"></span> Feedback',
        link: '/feedback'
      },
      {
        text: '<span class="i-twemoji:floppy-disk"></span> Backups',
        link: '/other/backups'
      },
      {
        text: '<span class="i-twemoji:open-book"></span> Piracy Glossary',
        link: 'https://fluffle.cc/piracyglossary'
      },
      {
        text: '<span class="i-twemoji:dove"></span> SFW FMHY',
        link: 'https://fmhy.vencat.dev/other/backups#sfw-instances'
      },
      {
        text: '<span class="i-twemoji:label"></span> FMHY Badge',
        link: 'https://jmcrafter26.github.io/badges/cozy/?search=fmhy'
      },
      {
        text: '<span class="i-twemoji:artist-palette"></span> Wallpapers',
        link: '/other/wallpapers'
      },
      {
        text: '<span class="i-twemoji:light-bulb"></span> Site Hunting',
        link: 'https://www.reddit.com/r/FREEMEDIAHECKYEAH/wiki/find-new-sites/'
      },
      {
        text: '<span class="i-carbon:logo-discord"></span> Discord',
        link: '/other/discord'
      }
    ]
  }
]

export const sidebar: DefaultTheme.Sidebar = {
  '/other/': otherSidebar,
  '/feedback': otherSidebar,
  '/posts/search': otherSidebar,
  '/': wikiSidebar
}
