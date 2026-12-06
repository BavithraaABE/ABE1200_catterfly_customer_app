#!/usr/bin/env node
// LOCATION: scripts/check-legal-placeholders.js   (NEW file; run from the project root)
//   node scripts/check-legal-placeholders.js            -> prints every unresolved [placeholder] grouped by the 15 pre-publication items
//   node scripts/check-legal-placeholders.js --strict   -> same, and exits 1 if any remain (use it in the release build / CI)
// It reads src/data/legalPolicies.ts (LEGAL values and policy text) and src/data/faqs.ts. No dependencies.
const fs = require('fs');
const path = require('path');

const FILES = ['src/data/legalPolicies.ts', 'src/data/faqs.ts'];
const ITEMS = {
  1: 'Registered legal business name',
  2: 'Trading name, business address, website/app details',
  3: 'Customer support email, phone and hours',
  4: "Grievance Officer's name and designation",
  5: "Grievance Officer's email, phone and postal address",
  6: 'Effective date and last updated date',
  7: 'Payment methods and payment gateway',
  8: 'Refund processing estimates',
  9: 'Cancellation cut-off at each production stage',
  10: 'Return reporting period and inspection procedure',
  11: 'Delivery charges, serviceable PIN codes, delivery periods',
  12: 'Membership prices, benefits, renewal and reward rules',
  13: 'Photograph storage, access and retention',
  14: 'AI processing providers; image use for model development',
  15: 'Data retention schedule and deletion workflow',
  0: 'Other items for counsel / the development team',
};

function classify(slug, ph, line) {
  const t = ph.toLowerCase();
  if (/registered legal name/.test(t)) return 1;
  if (/registered address|website \/ app/.test(t)) return 2;
  if (/support hours|customer-care hours/.test(t)) return 3;
  if (/grievance officer name/.test(t)) return 4;
  if (/grievance officer (email|phone|postal)/.test(t)) return 5;
  if (/effective date|last updated/.test(t)) return 6;
  if (slug === 'customer-consent-photo-usage' && /location|provider|period/.test(t)) return 13;
  if (/ai training|model|withdrawal has been assessed|providers actually used|provider locations|ai development/.test(t) ||
      (slug === 'customer-consent-photo-usage' && /lawyer and technical/.test(t))) return 14;
  if (slug === 'privacy-policy' && /^\[period\]$/.test(t)) return 15;
  if (slug === 'grievance-redressal' && /^\[period\]$/.test(t)) return 15;
  if (slug === 'payment-refund-policy') return /timeline|refund|\[z\]/.test(t) ? 8 : 7;
  if (slug === 'cancellation-policy') return 9;
  if (slug === 'return-exchange-policy') return 10;
  if (slug === 'shipping-delivery-policy') return 11;
  if (slug === 'membership-rewards-referral-policy') return 12;
  if (/^\[z\]$/.test(t) || /\[z\] working days/.test(t)) return 8;
  return 0;
}

const root = process.cwd();
const found = [];
for (const f of FILES) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  let slug = null;
  fs.readFileSync(p, 'utf8').split('\n').forEach((text, i) => {
    const m = text.match(/slug: '([a-z-]+)'/);
    if (m) slug = m[1];
    if (/^\s*\/\//.test(text)) return; // comments are instructions to the team, not customer text
    const re = /(?<![\w)\]])\[(?!['"`.$\d]\w*\]?[,\]])([^\]\n]{1,300})\]/g;
    let mm;
    while ((mm = re.exec(text))) {
      const ph = mm[0];
      if (/^\[\s*['"`]/.test(ph) || /\.\.\./.test(ph) || /\$\{/.test(ph)) continue; // array literals / spreads / templates
      if (/^\[[a-z]\]$/.test(ph)) continue; // index like [i]
      found.push({ file: f, line: i + 1, slug, ph, item: classify(slug, ph, text) });
    }
  });
}

const by = {};
found.forEach((x) => (by[x.item] = by[x.item] || []).push(x));
const order = [...Array(15).keys()].map((n) => n + 1).concat(0);
let total = 0;
for (const k of order) {
  const list = by[k] || [];
  total += list.length;
  console.log(`\n${k ? k + '.' : '–'} ${ITEMS[k]}  —  ${list.length ? list.length + ' open' : 'no open placeholders'}`);
  list.forEach((x) => console.log(`    ${x.file}:${x.line}  ${x.ph.length > 110 ? x.ph.slice(0, 107) + '…]' : x.ph}`));
}
console.log(`\n${total} unresolved placeholder(s).`);
if (process.argv.includes('--strict') && total > 0) {
  console.error('Release blocked: fill or remove every placeholder before publishing the policies.');
  process.exit(1);
}