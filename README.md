# Samadrito Ghosh · Portfolio V2

This five-page Astro site opens with a personal introduction and a rotating particle sculpture. Visitors can step through iConnect, JustSpeak and Codewise, then browse the full project gallery, which also includes ExtraTouch.

[Light preview](docs/preview.png) · [Graphite preview](docs/preview-dark.png)

## Run locally

Use Node 22.23.4 or later and npm. Development and testing used Node 26.

```sh
npm ci
npm run dev
```

Open the URL printed by Astro. The default is [localhost:4321](http://localhost:4321/).

## Check and publish

- `npm run check` verifies Astro components and TypeScript.
- `npm test` builds the static site and runs Playwright on loopback port 4339 with an installed copy of Google Chrome. It checks both themes, keyboard and touch controls, layout widths, reduced motion, playback, navigation, interactive examples and the script-free fallback. It runs axe accessibility scans and saves screenshots in `test-results/`.
- `npm run build` generates the files in `dist/`. Use `npm run preview` to inspect that build locally.

Serve the contents of `dist/` at the root of a domain or subdomain. Set the optional `SITE_URL` environment variable to the public origin before building to include canonical links and absolute social image URLs. The static site requires no server runtime, API keys or database.

## Customize the site

- [Project details, email, GitHub URL and release versions](src/data/projects.ts)
- [Home and About copy](src/pages/index.astro) and [featured lineup](src/components/Showcase.astro)
- [Header, footer, structured data and initial theme](src/layouts/Site.astro)
- [Theme picker](src/components/Appearance.astro) and [shared colors and type](src/styles/global.css)
- [Shared launch page](src/pages/projects/%5Bslug%5D.astro) and [individual sections](src/components/launch/)
- [Product scenes](src/components/films/) and [playback controller](src/scripts/films.ts)
- [Interactive demos](src/components/demos/) and [gesture matching](src/scripts/gestures.ts)
- [Particle sculpture](src/scripts/sculpture.ts), [static fallback](public/images/knot.webp) and [social card](public/images/portfolio.png)
- [Artwork and generation prompts](docs/artwork.md)

The header offers System, Light and Dark. The site follows the device setting until someone chooses a theme. The browser saves that choice locally. The grid or list preference lasts for the tab session.

The showcase supports arrow buttons, arrow keys and horizontal swipes. A silent preview plays once when enough of it is visible. Visitors can pause, resume or replay it. Reduced motion starts with a still image. Without JavaScript, visitors can still browse the gallery, open project pages and engineering notes, and follow source and release links.

## Product illustrations and sources

The animated interfaces are coded illustrations. The browser demos use written speech samples, compare a single gesture stroke with a template, step through binary search and diagram the routes in a call. The trackpad controls affect only the preview. No camera, microphone, remote code execution or live calls are involved.

Geist, Noto Sans Bengali and Noto Sans Devanagari are self-hosted. Their [font licenses](public/licenses/) ship with the site. The project pages use material from [JustSpeak](https://github.com/samadrito16/JustSpeak), [ExtraTouch](https://github.com/samadrito16/ExtraTouch), [Codewise](https://github.com/samadrito16/Codewise) and [iConnect](https://github.com/samadrito16/iconnect).
