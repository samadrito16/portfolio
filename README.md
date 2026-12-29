# Samadrito Ghosh · Portfolio V3

This five-page Astro site opens with a personal introduction and a rotating particle sculpture. Visitors can switch between iConnect, JustSpeak and Codewise, then browse the full project gallery, which also includes ExtraTouch.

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

The default build serves the contents of `dist/` at the root of a domain. Set `SITE_URL` to the public origin for canonical links and absolute social images. Set `BASE_PATH` when hosting in a subdirectory. The existing GitHub Pages workflow sets both on pushes to `main`.

To check a GitHub Pages subpath locally, run the following commands. The second command restores the root build and runs the full suite.

```sh
BASE_PATH=/portfolio SITE_URL=https://samadrito16.github.io npm test
npm test
```

The site requires no server runtime, API keys or database.

## Customize the site

- [Project details, email, social URLs and release versions](src/data/projects.ts)
- [Home and About copy](src/pages/index.astro) and [featured lineup](src/components/Showcase.astro)
- [Header, footer, structured data and initial theme](src/layouts/Site.astro)
- [Theme and motion settings](src/components/Appearance.astro) and [shared colors and type](src/styles/global.css)
- [Shared launch page](src/pages/projects/%5Bslug%5D.astro) and [individual sections](src/components/launch/)
- [Product scenes](src/components/films/) and [visibility logic](src/scripts/films.ts)
- [Interactive demos](src/components/demos/) and [virtual layouts](src/scripts/layouts.ts) and [gesture matching](src/scripts/gestures.ts)
- [Particle sculpture](src/scripts/sculpture.ts), [static fallback](public/images/knot.webp) and [social card](public/images/portfolio.png)
- [Artwork and generation prompts](docs/artwork.md)

The header switch toggles between light and Graphite. The site initially follows the device. An explicit choice is saved locally, as is the footer’s Reduce motion setting. The gallery view lasts for the browser tab session.

The product tabs support arrow keys, Home, End and horizontal swipes. Each visible product animation loops silently. Reduced motion leaves a still illustration and directional arrows. Without JavaScript, visitors can still browse projects, expand engineering notes, and follow the release and source links.

## Product illustrations and sources

The CSS and SVG previews illustrate the products. The demos run in the page and use sample data. They never request camera, microphone, screen or file access.

- **iConnect** shows a fictional four-person meeting. Sharing a screen, sending a file and joining a room each reveal a different route in the diagram.
- **JustSpeak** compares three written dictation examples, native and Latin scripts, and filename recognition with and without editor context.
- **ExtraTouch** offers a virtual trackpad, 54 template names with illustrative assignments, editable controls and a simplified 48-point gesture matcher. Edits and training examples disappear on reload.
- **Codewise** uses a scripted Live AI exchange, timed sample responses, a two-file code review and a branching interview. No real AI session or user-supplied code runs.

Geist, Noto Sans Bengali and Noto Sans Devanagari are self-hosted. Their [font licenses](public/licenses/) ship with the site. The project pages use material from [JustSpeak](https://github.com/samadrito16/JustSpeak), [ExtraTouch](https://github.com/samadrito16/ExtraTouch), [Codewise](https://github.com/samadrito16/Codewise) and [iConnect](https://github.com/samadrito16/iconnect).
