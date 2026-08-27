# Anix Industries — website

The anixindustries.com WordPress/Elementor site rebuilt as plain HTML, CSS and
JavaScript. No build step, no dependencies, no framework. What you see in this
folder is exactly what goes on the server.

## Start

Open the folder in VS Code, right-click `index.html` → **Open with Live Server**.

That's it. Edit any `.html` file, save, and the browser reloads.

> Use Live Server (or any local server) rather than double-clicking the files.
> Opening via `file://` works for the homepage but links between pages won't
> resolve, because browsers don't auto-load `index.html` from a folder on
> `file://`. Any static server handles it fine.
>
> No VS Code? `python -m http.server 5500` in this folder does the same job.

## Files

```
index.html                # homepage
about-us-2/index.html     # one folder per page — the folder name IS the URL
engine-valve/index.html
…
404/index.html            # shown for missing pages

assets/css/styles.css     # all styling
assets/js/main.js         # slider, tabs, accordion, mobile nav, counters
assets/img/               # 127 optimised WebP images
assets/doc/               # brochure PDF

.htaccess                 # server config (HTTPS, caching, 404)
sitemap.xml
robots.txt
```

Each page is a complete, standalone HTML file. To edit text, open the page and
change the text — there is nothing else to run.

## URLs

Folder names deliberately match the existing WordPress URLs, **including the
original misspellings** `cyliner-liner` and `valve-guid`. Those are the pages
Google has indexed, so renaming them would drop your rankings unless you set up
301 redirects first.

| Page | URL |
|---|---|
| Home | `/` |
| About Us | `/about-us-2/` |
| Quality | `/quality-standards-certifications-automotive-parts-manufacturer-india/` |
| Products | `/product-page-new/` |
| Infrastructure | `/infrastructure/` |
| Application | `/application/` |
| Contact | `/contact-us/` |
| Engine Valve | `/engine-valve/` |
| Valve Guide | `/valve-guid/` |
| Valve Seat | `/valve-seat/` |
| Cylinder Liner | `/cyliner-liner/` |
| Anti Polishing Ring | `/anti-polishing-ring/` |
| Custom Precision Components | `/custom-precision-components/` |

## Deploying

Upload **everything in this folder** to the web root (`public_html`). Done.

The `.htaccess` (Apache/LiteSpeed — what most cPanel hosts run) forces HTTPS,
strips `www`, adds trailing slashes, caches assets for a year, keeps HTML
uncached, and serves the 404 page. On Netlify/Vercel/Cloudflare Pages the
`.htaccess` is ignored, but those hosts resolve `/slug/` → `slug/index.html`
automatically, so it still works.


## Design parity with the live site

The CSS is not an approximation — the type scale, colours and section
proportions were measured off the live Elementor build at 1440px with a
headless browser and matched value for value:

| | value |
|---|---|
| Body copy | 18px / line-height 1.65 / `#7a7a7a` |
| Section headings | 36–38px / weight 600 / `#000` |
| Hero headline | 52px / 600, on a 1000px stage, 80px inset |
| Home intro paragraph | 26px / `#202020` (deliberately larger than body) |
| Stat figures | 90px / 600 / red |
| Container | 1360px, widening to 1420px on product & quality pages |

Full-page screenshots of all 13 pages were diffed against live; average page
height is within **2.7%**. Sections that exist in the WordPress DOM but render
at zero height on the live site (the home Certificates block, the About
anchor bar, the Quality tile labels) are intentionally absent here too.

## Editing common things

**Phone / email / address** — these appear in the top bar, the footer, and on
the contact page. Search across all files for the value you want to change
(VS Code: `Ctrl+Shift+F`) and replace it everywhere.

**Header or footer** — because there's no build step, the header and footer are
copied into all 14 pages. Change one, then use Find & Replace across files to
apply it to the rest. This is the trade-off for having no build step: simpler to
start, slightly more work on site-wide changes.

**Colours and fonts** — top of `assets/css/styles.css`:

```css
:root {
  --red: #ed3237;
  --blue: #1c62a0;
  --ink: #000;      /* headings */
  --muted: #7a7a7a; /* body copy */
  --fs-body: 18px;
}
```

**Images** — drop new files into `assets/img/` and point the `src` at them. Save
as WebP where you can; it's roughly half the size of JPEG at the same quality.

## Before you go live

1. **The contact form has no backend.** Right now it opens the visitor's email
   app with the fields filled in. Connect it to a real endpoint (Formspree,
   Web3Forms, or a small PHP mailer) — see `initForm()` at the bottom of
   `assets/js/main.js`.
2. **The brochure PDF is 25 MB** — bigger than the entire rest of the site
   (all 127 images together are 4.9 MB). Worth compressing.
3. **Two page titles run past 65 characters**, and the cylinder-liner meta
   description is 223 characters, so Google will cut them off. These were kept
   word-for-word from the current live site on purpose, since rewriting them
   changes what already ranks.
4. **"Custom Precision Components" is a Coming Soon placeholder**, matching the
   live site. Send the content and it drops straight in.

## Browser support

Current Chrome, Edge, Firefox and Safari, plus iOS and Android. Without
JavaScript the site still works: all content renders, links work, and the FAQ
accordions are native `<details>` elements.
