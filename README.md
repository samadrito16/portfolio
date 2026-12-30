# Samadrito Ghosh · Portfolio V3

This Astro site opens with a personal introduction and a rotating particle sculpture. Visitors can switch between iConnect and JustSpeak, browse two more projects, or read articles in Blogs.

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

The public site requires no server runtime, API keys or database.

## Write and publish an article

Open `/admin/` under the site's base URL, for example `/portfolio/admin/` on GitHub Pages. The [editor](src/pages/admin.astro) is self-hosted Sveltia CMS. The public blog loads no editor scripts.

1. On a trusted device, choose **Sign In Using Access Token**. Use a fine-grained GitHub token limited to `samadrito16/portfolio` with **Contents** read and write. Enter it only in the editor. Sveltia stores the token in the browser. See [Sveltia's GitHub sign-in guide](https://sveltiacms.app/docs/backends/github). To enable OAuth, set `PUBLIC_CMS_AUTH_URL` to your deployed Sveltia CMS Authenticator URL in the build environment. Never put a token or client secret in the build.
2. Under **Articles**, open an existing article or create a new post. Add a title, summary, topic, publication date, optional cover and body. Use level-two headings for sections. Two or more create a desktop contents list. Topics and reading time appear automatically.
3. New posts default to **Draft**. Saving with this option on still commits the file to GitHub. Anyone with repository access can read it. The production site excludes drafts. The date controls sort order only.
4. Turn **Draft** off and save to publish. The editor commits to `main`, triggering GitHub Pages. A published edit also triggers deployment. Pull the latest commits before editing the same files locally.

For local editing, use `npm run build` followed by `npm run preview` to avoid development-server reloads during a save. The editor also offers **Work with Local Repository** in browsers supporting directory access. Select the project folder to edit [the Markdown files](src/content/blogs/) on disk. Local saves still need to be committed and pushed.

## Compare blog designs

Use the **Layout** menu on the blog index or any article. The browser remembers your selection. A link such as `/blogs/?design=perplexity` opens a specific layout and carries it through blog links. Set `BLOG_DESIGN` at build time to choose the site default. Valid values are `openai`, `anthropic`, `microsoft` and `perplexity`.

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

Geist, Source Serif 4, Noto Sans Bengali and Noto Sans Devanagari are self-hosted. Their [font licenses](public/licenses/) ship with the site. The project pages use material from [JustSpeak](https://github.com/samadrito16/JustSpeak), [ExtraTouch](https://github.com/samadrito16/ExtraTouch), [Codewise](https://github.com/samadrito16/Codewise) and [iConnect](https://github.com/samadrito16/iconnect).
