import fs from 'node:fs';
import path from 'node:path';

function walk(dir) {
  let out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out = out.concat(walk(p));
    else if (ent.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const htmlFiles = walk('dist');
const wordCountMap = {};
const paragraphMap = new Map();
const faqMap = new Map();

for (const f of htmlFiles) {
  const html = fs.readFileSync(f, 'utf-8');
  const relPath = '/' + path.relative('dist', f).replace(/index\.html$/, '').replace(/\/$/, '');
  const cleanRoute = relPath === '/' ? '/' : relPath;

  // Extract main content words
  const mainMatch = html.match(/<main[\s\S]*?>([\s\S]*?)<\/main>/i);
  const textContent = (mainMatch ? mainMatch[1] : html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = textContent ? textContent.split(' ').length : 0;
  wordCountMap[cleanRoute] = words;

  // Extract paragraphs
  const pMatches = html.match(/<p[\s\S]*?>([\s\S]*?)<\/p>/gi) || [];
  for (const p of pMatches) {
    const cleanP = p.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (cleanP.length > 30) {
      if (!paragraphMap.has(cleanP)) paragraphMap.set(cleanP, new Set());
      paragraphMap.get(cleanP).add(cleanRoute);
    }
  }

  // Extract FAQs (h3/h2 question + p answer or similar)
  const divMatches = html.match(/<div>[\s\S]*?<h3>([\s\S]*?)<\/h3>[\s\S]*?<p>([\s\S]*?)<\/p>[\s\S]*?<\/div>/gi) || [];
  for (const d of divMatches) {
    const qMatch = d.match(/<h3>([\s\S]*?)<\/h3>/i);
    const aMatch = d.match(/<p>([\s\S]*?)<\/p>/i);
    if (qMatch && aMatch) {
      const q = qMatch[1].replace(/<[^>]+>/g, '').trim();
      const a = aMatch[1].replace(/<[^>]+>/g, '').trim();
      const key = `${q}:::${a}`;
      if (!faqMap.has(key)) faqMap.set(key, new Set());
      faqMap.get(key).add(cleanRoute);
    }
  }
}

console.log('=== 5. PAGES WITH UNDER 200 WORDS IN INITIAL HTML ===');
const under200 = Object.entries(wordCountMap).filter(([route, count]) => count < 200);
under200.forEach(([route, count]) => console.log(`- ${route}: ${count} words`));

console.log('\n=== 6. REPEATED PARAGRAPHS (>1 page) ===');
let repParagraphs = 0;
for (const [p, routes] of paragraphMap.entries()) {
  if (routes.size > 1) {
    repParagraphs++;
    if (repParagraphs <= 10) {
      console.log(`- "${p.slice(0, 80)}..." appears on ${routes.size} pages:`, Array.from(routes).slice(0, 5));
    }
  }
}
console.log(`Total repeated paragraphs (>1 page): ${repParagraphs}`);

console.log('\n=== 6. REPEATED FAQS (>1 page) ===');
let repFaqs = 0;
for (const [fa, routes] of faqMap.entries()) {
  if (routes.size > 1) {
    repFaqs++;
    const [q, a] = fa.split(':::');
    console.log(`- Q: "${q}" (appears on ${routes.size} pages):`, Array.from(routes));
  }
}
console.log(`Total repeated FAQs (>1 page): ${repFaqs}`);

console.log('\n=== 7. SITEMAP.XML CHECK ===');
const sitemapPath = path.join('dist', 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf-8');
  const urlCount = (xml.match(/<url>/g) || []).length;
  console.log(`sitemap.xml exists. Total URL count: ${urlCount}`);
} else {
  console.log('sitemap.xml NOT FOUND in dist/');
}
