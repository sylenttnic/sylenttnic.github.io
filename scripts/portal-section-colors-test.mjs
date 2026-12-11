#!/usr/bin/env node
/* portal-section-colors-test (W550 step 1, contractor-portal program in sylentt-smb-site-generation): the contractor portal's
   section tints (tailwind.config.ts colors.portal) carry the portal's text colours (ink, muted, accent-link) at >= 4.5:1
   (WCAG 1.4.3), and each tint's band (its edge stripe, the visible break between sections) reads >= 3:1 against white and
   against its own tint (WCAG 1.4.11). Reads the config as text.
     node scripts/portal-section-colors-test.mjs            the tokens
     node scripts/portal-section-colors-test.mjs --mutant   a pale band and a dark tint in their place must FAIL */
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../tailwind.config.ts', import.meta.url), 'utf8');
const hex = (name) => (new RegExp(`(?:^|\\s)"?${name.replace(/[-]/g, '\\-')}"?:\\s*"(#[0-9A-Fa-f]{6})"`, 'm').exec(src) || [])[1] || null;
const block = (/portal:\s*\{([\s\S]*?)\}/.exec(src) || [])[1] || '';
const portal = Object.fromEntries([...block.matchAll(/"?([a-z-]+)"?:\s*"(#[0-9A-Fa-f]{6})"/g)].map((m) => [m[1], m[2]]));

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export function check(tokens, text) {
  const bad = [];
  const tints = Object.keys(tokens).filter((k) => !k.endsWith('-band'));
  if (tints.length < 3) bad.push(`only ${tints.length} section tints (want at least 3)`);
  for (const t of tints) {
    const band = tokens[`${t}-band`];
    if (!band) { bad.push(`${t}: no band colour`); continue; }
    for (const [name, c] of Object.entries(text)) { const r = ratio(tokens[t], c); if (r < 4.5) bad.push(`${t}: ${name} text ${r.toFixed(2)}:1 (< 4.5)`); }
    for (const [name, bg] of [['white', '#FFFFFF'], [t, tokens[t]]]) { const r = ratio(band, bg); if (r < 3) bad.push(`${t}-band on ${name}: ${r.toFixed(2)}:1 (< 3)`); }
  }
  return bad;
}

const text = { ink: hex('ink'), muted: hex('muted'), 'accent-link': hex('accent-link') };
if (Object.values(text).some((v) => !v)) { console.log(`portal-section-colors-test: FAIL, a text colour is unreadable from tailwind.config.ts (${JSON.stringify(text)})`); process.exit(1); }
if (process.argv.includes('--mutant')) {
  const bad = check({ ...portal, 'sand-band': '#E3D2B4', sky: '#9DB4C6' }, text);
  console.log(bad.length ? `portal-section-colors-test --mutant: caught (${bad.length}): ${bad.join('; ')}` : 'portal-section-colors-test --mutant: NOT caught');
  process.exit(bad.length ? 0 : 1);
}
const bad = check(portal, text);
const rows = Object.keys(portal).filter((k) => !k.endsWith('-band')).map((t) => `${t} ink ${ratio(portal[t], text.ink).toFixed(1)} muted ${ratio(portal[t], text.muted).toFixed(1)} link ${ratio(portal[t], text['accent-link']).toFixed(1)} band/white ${ratio(portal[`${t}-band`], '#FFFFFF').toFixed(1)} band/tint ${ratio(portal[`${t}-band`], portal[t]).toFixed(1)}`);
console.log(bad.length ? `portal-section-colors-test: FAIL\n  ${bad.join('\n  ')}` : `portal-section-colors-test: CLEAN\n  ${rows.join('\n  ')}`);
process.exit(bad.length ? 1 : 0);
