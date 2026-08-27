/**
 * Anix Industries — build step.
 *
 *   node build.mjs
 *
 * Edit assets/css/styles.css and assets/js/main.js as normal, then run this.
 * It writes the minified files the pages actually load, and stamps a content
 * hash into every ?v= so browsers pick up changes immediately — no more
 * remembering to bump a version by hand.
 *
 * Requires clean-css and terser:  npm install
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import CleanCSS from 'clean-css';
import { minify } from 'terser';

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const kb = n => (n / 1024).toFixed(1) + ' KB';
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8);

/* ---- CSS ---------------------------------------------------------------- */
const cssSrc = fs.readFileSync(path.join(ROOT, 'assets/css/styles.css'), 'utf8');
const cssOut = new CleanCSS({ level: 2, rebase: false }).minify(cssSrc);
if (cssOut.errors.length) { console.error('CSS errors:', cssOut.errors); process.exit(1); }
fs.writeFileSync(path.join(ROOT, 'assets/css/styles.min.css'), cssOut.styles);
const cssHash = hash(cssOut.styles);
console.log(`css   ${kb(cssSrc.length)} -> ${kb(cssOut.styles.length)}  (v=${cssHash})`);
if (cssOut.warnings.length) console.log('      warnings:', cssOut.warnings.length);

/* ---- JS ----------------------------------------------------------------- */
const jsSrc = fs.readFileSync(path.join(ROOT, 'assets/js/main.js'), 'utf8');
const jsOut = await minify(jsSrc, {
  compress: { passes: 2 },
  mangle: true,
  format: { comments: false },
});
if (jsOut.error) { console.error('JS error:', jsOut.error); process.exit(1); }
fs.writeFileSync(path.join(ROOT, 'assets/js/main.min.js'), jsOut.code);
const jsHash = hash(jsOut.code);
console.log(`js    ${kb(jsSrc.length)} -> ${kb(jsOut.code.length)}  (v=${jsHash})`);

/* ---- rewrite the references in every page ------------------------------- */
const pages = ['index.html', ...fs.readdirSync(ROOT)
  .filter(d => { try { return fs.statSync(path.join(ROOT, d)).isDirectory(); } catch { return false; } })
  .filter(d => !['assets', 'google-sheet', 'node_modules', '.git'].includes(d))
  .map(d => d + '/index.html')].filter(p => fs.existsSync(path.join(ROOT, p)));

let touched = 0;
for (const rel of pages) {
  const file = path.join(ROOT, rel);
  const before = fs.readFileSync(file, 'utf8');
  const after = before
    .replace(/href="((?:\.\.\/)?assets\/css\/)styles(?:\.min)?\.css(?:\?v=[^"]*)?"/g,
             `href="$1styles.min.css?v=${cssHash}"`)
    .replace(/src="((?:\.\.\/)?assets\/js\/)main(?:\.min)?\.js(?:\?v=[^"]*)?"/g,
             `src="$1main.min.js?v=${jsHash}"`);
  if (after !== before) { fs.writeFileSync(file, after); touched++; }
}
console.log(`pages updated: ${touched}/${pages.length}`);
