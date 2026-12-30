import { defineConfig } from 'astro/config'
import { satteri } from '@astrojs/markdown-satteri'

const base = process.env.BASE_PATH || '/'

// CMS content keeps root-relative URLs, even when published under a Pages subpath.
const prefixBlogUrls = {
  name: 'prefix-blog-urls',
  element: {
    filter: ['a', 'img'],
    visit(node, context) {
      const key = node.tagName === 'img' ? 'src' : 'href'
      const url = node.properties[key]
      if (typeof url === 'string' && /^\/(?!\/)/.test(url)) {
        context.setProperty(node, key, base.replace(/\/$/, '') + url)
      }
    },
  },
}

export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base,
  markdown: { processor: satteri({ hastPlugins: [prefixBlogUrls] }) },
  devToolbar: { enabled: false },
  trailingSlash: 'always',
})
