# Phirum Seng — personal site

A fast personal portfolio at [sengphirum.github.io](https://sengphirum.github.io/),
built with semantic HTML, modern CSS, and vanilla JavaScript. No framework, no package install,
no build step.

## Highlights

- **Homepage** — a short overview: who, how, six areas of IT and digitalization, the headline
  systems, three games and the latest GitHub activity
- **A page for every project** under [`/projects/`](https://sengphirum.github.io/projects/) —
  KNetraHub, the PLXY AI Call Center, DrowsyGuard MCU, the Claude Usage Monitor, Omnicade,
  Khmer Empire Kart and Leng Bia Ort. The four systems each have an **animated walkthrough**: a diagram that follows
  numbered steps, playing by itself on wide screens and following the scroll on phones
- **Live grid** — packets of light routed along the hero's ruled grid; when one reaches a figure
  under the hero, that figure lights up
- **Page transitions** — a project's icon, name and screenshot travel from its card to its page in
  browsers that support cross-document view transitions; others simply load the page
- **Live GitHub portfolio** — the three latest repositories on the homepage, and every public one on
  `/projects/`, grouped by focus area, with filters, search, sorting, and a grid/list toggle
- **PhirumBot**, an assistant that runs entirely in the visitor's browser (see below)
- **Quick navigator** on <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> — jump to any section,
  project page, repository, or action from anywhere on the site
- Light and dark themes, remembered per visitor and applied before first paint
- Fully responsive, no horizontal scroll at any width. All animation stops under
  `prefers-reduced-motion`, and any visitor can pause it from the footer. With scripting off, all
  content still renders.

## Design system

Every colour is a token at the top of `assets/css/site.css`; nothing below that block sets its own.

| Role | Light | Dark | Used for |
| --- | --- | --- | --- |
| Navy surface (`.on-navy`) | `#0a1f3c` | `#0a1f3c` | Header, heroes, flagship work, diagrams, contact, footer |
| Page (`--paper`) | `#f7f9fc` | `#081322` | Background |
| Text (`--ink`) | `#0c1d36` | `#eaf0f8` | Headings and body |
| Action (`--primary`) | `#0b57a4` | `#5ba6ee` | Buttons and links |
| Highlight (`--accent`) | `#0c8580` | `#35bdb2` | Labels, status, list markers |

`.on-navy` redefines the tokens for everything inside it, so a component placed on a navy surface
needs no variant of its own. Type is IBM Plex Sans throughout, with IBM Plex Mono for code and
diagram labels.

## PhirumBot

Two engines, both local to the browser — nothing typed into the assistant is ever sent anywhere.

| Engine | What it does | Cost to the visitor |
| --- | --- | --- |
| **Instant** (default) | BM25-style retrieval over a hand-written profile knowledge base | Nothing to download; works offline |
| **Neural LLM** (opt-in) | A small open-weight model via [WebLLM](https://github.com/mlc-ai/web-llm) on WebGPU, grounded on the same retrieved passages | One 376 MB–945 MB model download, then cached by the browser |

Offered models are SmolLM2 360M, Llama 3.2 1B and Qwen 2.5 0.5B. If WebGPU is unavailable or the
model fails to start, the assistant says so plainly and falls back to Instant mode.

The bot's avatar is inline vector art drawn from Phirum's likeness — the glasses, hair and navy
jacket carry the resemblance, and the headset reads as "assistant". It is drawn rather than
filtered from the photograph so that it stays sharp and legible at 20px, where a posterised
photo turns to mud.

### Teaching it something new

Everything the assistant can say lives in [`assets/js/knowledge.js`](assets/js/knowledge.js).
Add an entry with a `title`, `tags`, `answer` (Markdown-lite) and optional `links`; the retrieval
index, the neural engine's grounding context, and the source chips all pick it up automatically.

## Layout

```
index.html                 homepage
projects/index.html        all projects, and the full GitHub grid
projects/<name>/index.html one page per project
sitemap.xml, robots.txt    for search engines; add new pages to the sitemap
assets/css/site.css        design tokens, both themes, layout, motion
assets/js/shell.js         overlays every page shares: navigator, PhirumBot panel, side rail
assets/js/site.js          theme, menu, scroll behaviour, GitHub grid, quick navigator
assets/js/motion.js        the live grid and the walkthroughs
assets/js/knowledge.js     the profile knowledge base — edit this to teach the bot
assets/js/assistant.js     retrieval engine, WebLLM engine, chat UI
assets/img/icons.svg       every icon, referenced as icons.svg#i-name
assets/img/games/          game logos and screenshots; -480/-800.webp are the on-page sizes
assets/img/share/          1200×630 link previews, one per project page
assets/img/share-phirum.jpg  link preview for the homepage and /projects/
profile-office.webp        hero portrait; -480.webp is the size for smaller screens
profile-professional.webp  studio headshot; -440.webp is the one in the Contact section
```

The header and footer are plain HTML repeated in every page, so that they work without scripting.
A change to either has to be made in all eight files.

### Editing a walkthrough

Each step is a list item whose `data-on` names the parts of the diagram it lights up; those parts
carry the same name in `data-n`. A `-` in front of a link's name reverses its direction:

```html
<li data-on="gw -fs-gw fs fs-pbx pbx">
```

`assets/js/site.js` holds two lists worth knowing about: `EXCLUDED`, a pattern for repositories
kept off the site (coursework and this repository itself), and `FEATURED`/`TAGLINES`, which badge
the headline repositories and supply a description when GitHub has none.

**After editing any stylesheet or script, bump the `?v=` token** on the asset URLs in
every HTML file and on `KNOWLEDGE_SRC` / `ASSISTANT_SRC` in `assets/js/site.js`. GitHub Pages serves those files
with a ten-minute cache lifetime, so a returning visitor can otherwise keep running the old CSS
or JS well after the change went live — which looks exactly like the deploy having failed. Changing the token gives the browser a URL it has
never seen, so the new file is fetched the moment the new HTML arrives.

## Performance

The page is deliberately cheap to render, and a few things that look like style
choices are really budget choices. Undoing one will cost frame rate on a phone.

- **One canvas, only where it shows.** The live grid covers the hero and nothing else. It stops when
  the hero scrolls away, when the tab is hidden and when motion is paused, and drops to half rate on
  a device that keeps missing frames. There is no grain overlay or backdrop blur.
- **Decorative animation stops off screen.** The SVG diagrams are declared
  `animation-play-state: paused` and released by an `.is-live` class that `site.js` toggles from an
  IntersectionObserver. SMIL (`<animate>`) ignores that, so do not use it.
- **Diagram boxes pulse by outline, they never scale.** Scaling a group that contains SVG text re-lays the text
  out on every frame; dropping that cut layout time while scrolling by two thirds.
- **GitHub is asked once.** The repository list is kept for ten minutes per tab, so moving between
  pages does not spend the 60 anonymous requests an hour GitHub allows. Project pages only ask when
  the navigator opens.
- **Geometry is measured outside the scroll handler.** Reading `offsetTop`
  inside it — after the same frame had written classes and custom properties —
  forced a synchronous layout on every scrolled frame. `measure()` is the only
  place that reads layout, and it runs on resize and once the page settles.
- **Nothing above the fold waits on JavaScript.** The hero used to sit at
  `opacity: 0` until the reveal observer ran, so the browser could not count
  its text as painted until `site.js` had downloaded and executed — Largest
  Contentful Paint landed there. The hero now has no entrance animation at all,
  so it is paintable on the first frame. Keep any new above-the-fold element
  out of the observer-driven reveal.
- **PhirumBot and its knowledge base load on demand.** `knowledge.js` and
  `assistant.js` are ~50 KB serving the quick navigator and the assistant, both
  opened by hand. They are fetched on first use and speculatively once the
  browser goes idle, instead of competing for bandwidth while the hero paints.
  The navigator rebuilds its entries when the knowledge base arrives.
- **Images are cut to the box they are drawn in.** The portrait ships at 480w
  and 804w with `sizes` matched to the measured slot, and the header
  avatar is 120px for a 40px mark rather than the 1000px original it was.
- **Fonts do not block the first paint.** The Google Fonts stylesheet is
  requested as `media="print"` and promoted on load, with a `<noscript>`
  fallback. The families ask only for the axis ranges the design uses.

Measured in September 2026, before the redesign and the project pages, with Chromium under 4× CPU
throttling: layout during scroll fell from 4.1 s to 0.45 s, main-thread blocking
from 860 ms to 289 ms, and long tasks from 29 to 3. Under Lighthouse's mobile profile as well (slow 4G, 4× CPU, gzipped,
median of three runs), Largest Contentful Paint fell from 1940 ms to 800 ms and
the bytes fetched in the first two seconds from 89 KB to 67 KB.

Two things are deliberately *not* optimised. The stylesheet is still a
render-blocking request: inlining it would save roughly 400 ms of First
Contentful Paint, but the rules that would have to move — responsive and
reduced-motion — cover the hero and the rest of the page alike, and splitting
them wrong shows up as a layout shift in the viewport. And PageSpeed's "use
efficient cache lifetimes" cannot be satisfied here at all: GitHub Pages serves
every asset with a fixed ten-minute `max-age` and offers no way to configure
response headers. Only a custom domain behind a CDN would change it.

## Local preview

Pages link to each other from the site root, so preview through a server, not by opening the files:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
