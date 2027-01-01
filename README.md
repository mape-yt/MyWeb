# MyWeb

Seungyun Lim's personal portfolio. A static site built with HTML, CSS, and browser JavaScript; no installation or build step is required.

## Local preview

From the project folder:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000`. Stop the server with Ctrl+C.

## Structure

- `index.html`: introduction, selected projects, interests, direction, and contact link.
- `about.html`: background, timeline, and learning process.
- `projects.html`: project collection.
- `projects/`: case studies and interactive samples.
- `interests/`: individual interest pages.
- `style.css`: existing shared stylesheet imports.
- `css/theme.css`: site-wide visual system and responsive layouts, loaded **after** other styles on every page.
- `js/site.js`: shared mobile navigation.
- `css/about-lab.css`: About page visual design, responsive layout, and motion preferences.
- `js/about.js`: perspectives, accessible journey tabs, and learning-process interaction.
- `js/project-pages.js`: MaplePath's illustrative, browser-only preview.

## Design conventions

Use blue for actions, navy for headings, and white or pale slate backgrounds. Keep body copy at least 16px, use clear focus states, and respect reduced-motion preferences. The homepage uses `.wrap`, `.home-section`, `.action`, and `.eyebrow` as reusable layout and UI primitives.

The header and footer are static HTML repeated across pages. Update all pages when changing shared navigation. Internal URLs in nested pages need the `../` prefix. When adding a page, include the viewport meta tag, a single `h1`, `main#main-content`, `css/theme.css`, and `js/site.js`.

## Dev mode

The public portfolio stays on GitHub Pages. A separate Node service on Render serves a private editing view of the same pages. It commits only `content.json` to `mape-yt/MyWeb` on `main`. No editor password or GitHub credential belongs in this repository.

### One-time setup

1. Create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new) for **Only select repositories → MyWeb**, with **Repository permissions → Contents → Read and write**. Leave other optional permissions off. Set an expiration and replace the token in Render before it expires.
2. [Deploy the editor on Render](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fmape-yt%2FMyWeb). Choose a new service, separate from MaplePath. The blueprint asks for two private environment variables. Enter a unique password of at least 10 characters in `EDITOR_PASSWORD` and the token in `MYWEB_TOKEN`. Never paste these into chat, HTML, or Git.
3. Open the service’s HTTPS URL from your Render dashboard. Sign in, choose **Connect site**, then **Publish**. This first commit adds the link to your public site's **Display settings → Dev mode** after GitHub Pages deploys. Bookmark the Render URL too.
4. Bookmark [Dev mode](https://mape-yt.github.io/MyWeb/?dev) to wait on the portfolio while Render starts. The launcher checks only the public `/health` endpoint and opens the matching page when ready. After first use, this browser remembers to request startup on portfolio visits, at most once per ten minutes per tab after success. Clearing site data resets that preference. There is no always-on scheduler or automatic sign-in.
5. If you retire the editor, remove the `editor` field from `content.json` before releasing the Render hostname. Revoke the token when no longer needed.

### Editing

- In **Edit text** mode, select text or search **All text**. Use **Browse** to change tabs, reveal interactive content, or follow a link, then switch back to **Edit text**. Apply a draft, review the differences, then publish or discard. Publish before leaving the page. Drafts live in that tab only.
- Repeated exact phrases on a page share an edit. Header, footer, settings, and finder labels are shared across the site. The contact address also updates its email link. Code, generated measurements, and computed results are excluded.
- **Original text** restores the wording you saw when you opened that edit, including any previously applied draft. **Discard draft** restores all text to the last published version. Published changes appear after the GitHub Pages deployment. Earlier published versions are visible in the Git history of `content.json`.
- Sign out after editing. Sessions expire after 30 minutes or a service restart. Sign in again to publish an existing draft. If another tab published first, save a copy of your draft before refreshing.
- The original HTML stays readable if the content request fails. Keys use the page path and normalized original wording. When changing original copy in source, migrate any matching overrides in `content.json`. Pull the latest main branch before local code changes.
- Run `node --test tests/editor.test.mjs tests/home-motion.test.cjs` to check authentication, publishing safeguards, and homepage motion without a real GitHub token.
