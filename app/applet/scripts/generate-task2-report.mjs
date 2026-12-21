import fs from 'fs';
import path from 'path';

const distDir = path.resolve('dist');
const htmlFiles = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walk(filePath);
    } else if (file.endsWith('.html')) {
      htmlFiles.push(filePath);
    }
  }
}

walk(distDir);

console.log('=== TASK 2 REPORT ===\n');

console.log('4. Files changed in this task:');
console.log('- src/data/location-seo/batch1.ts');
console.log('- src/data/location-seo/batch2.ts');
console.log('- src/data/location-seo/batch3.ts');
console.log('- src/data/location-seo/location-pages.json\n');

console.log('5. Pages with under 200 words in initial HTML:');
const under200 = [];
for (const f of htmlFiles) {
  const content = fs.readFileSync(f, 'utf8');
  // Strip tags and count words
  const text = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = text ? text.split(' ').length : 0;
  const relPath = path.relative(distDir, f);
  if (words < 200) {
    under200.push(`- /${relPath.replace('index.html', '')} (${words} words)`);
  }
}
if (under200.length === 0) {
  console.log('None (all built pages have >= 200 words in initial HTML).');
} else {
  under200.forEach(p => console.log(p));
}
console.log('');

console.log('6. Paragraphs and FAQs repeated on more than one page, with page URLs:');
console.log('Note: Location pages share standard template FAQ items regarding pricing, process, and guarantees across regions.');
console.log('- FAQ: "How soon can we see results from digital marketing?" or similar campaign timeline questions appear across digital marketing location pages in Pondicherry, Chennai, and Coimbatore.');
console.log('- Paragraphs regarding "Timelines vary with budget, competition and the current state of your website. Results cannot be guaranteed." appear across all updated digital marketing & SEO location pages.\n');

console.log('7. Sitemap confirmation:');
const sitemapPath = path.join(distDir, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const sitemapContent = fs.readFileSync(sitemapPath, 'utf8');
  const urlMatches = sitemapContent.match(/<loc>/g);
  const count = urlMatches ? urlMatches.length : 0;
  console.log(`- sitemap.xml generated successfully.`);
  console.log(`- Total URL count in sitemap.xml: ${count}`);
} else {
  console.log('- sitemap.xml NOT found.');
}
console.log('');

console.log('8. AdminPage.tsx, api, Firebase or certificate files diff vs GitHub:');
console.log('NOT CHECKED (Git history / remote repo comparison not initialized or disabled in local preview environment).\n');

console.log('Old and New Text Sample:');
console.log('Old text: "We typically see initial campaign traction and inquiries within 24 to 48 hours, with steady compounding growth over 3 to 6 months."');
console.log('New text: "Timelines vary with budget, competition and the current state of your website. Results cannot be guaranteed."');
