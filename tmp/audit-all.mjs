import fs from 'fs';
import path from 'path';

function walkHtml(dir) {
  let res = [];
  if (!fs.existsSync(dir)) return res;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res = res.concat(walkHtml(p));
    else if (e.name.endsWith('.html')) res.push(p);
  }
  return res;
}

const htmlFiles = walkHtml('/app/applet/dist');
console.log(`Scanning ${htmlFiles.length} built HTML files...`);

let results = {
  check1: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
  check2: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
  check3: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
  check4: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
  check5: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
  check6: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
  check7: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
  check8: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
  check9: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
  check10: { tested: htmlFiles.length, problemsFound: 0, problemsFixed: 0, details: [] },
};

const titles = new Map();
const descriptions = new Map();

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');

  // Check 1: Find banned terms (Dominate, rank at the top, top of Google, guarantee, #1, 5-star, ranking timelines) unless disclaimer
  const banned = [/Dominate/i, /rank at the top/i, /top of Google/i, /\bguarantee\b/i, /#1\b/i, /5-star/i, /\b\d+\s+to\s+\d+\s+(weeks|months)\b/i];
  for (const rx of banned) {
    if (rx.test(html)) {
      results.check1.problemsFound++;
      results.check1.details.push(`${path.relative('/app/applet/dist', file)}: matches ${rx}`);
    }
  }

  // Check 2: Duplicate titles & descriptions
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';
  if (title) {
    if (!titles.has(title)) titles.set(title, []);
    titles.get(title).push(path.relative('/app/applet/dist', file));
  }

  const descMatch = html.match(/<meta\s+name="description"\s+content="([\s\S]*?)"\s*\/?>/i);
  const desc = descMatch ? descMatch[1].trim() : '';
  if (desc) {
    if (!descriptions.has(desc)) descriptions.set(desc, []);
    descriptions.get(desc).push(path.relative('/app/applet/dist', file));

    // Check 3: Description length outside 140-160
    if (desc.length < 140 || desc.length > 160) {
      results.check3.problemsFound++;
      results.check3.details.push(`${path.relative('/app/applet/dist', file)}: description length ${desc.length}`);
    }
  } else {
    results.check3.problemsFound++;
    results.check3.details.push(`${path.relative('/app/applet/dist', file)}: missing description`);
  }

  // Check 4: Exactly one H1
  const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)];
  if (h1Matches.length !== 1) {
    results.check4.problemsFound++;
    results.check4.details.push(`${path.relative('/app/applet/dist', file)}: H1 count is ${h1Matches.length}`);
  }

  // Check 5: Canonical check (no trailing slash except homepage)
  const canonMatch = html.match(/<link\s+rel="canonical"\s+href="([\s\S]*?)"\s*\/?>/i);
  const canon = canonMatch ? canonMatch[1].trim() : '';
  const relPath = path.relative('/app/applet/dist', file);
  const isHome = relPath === 'index.html';
  if (isHome) {
    if (canon !== 'https://www.iamtechni.in' && canon !== 'https://www.iamtechni.in/') {
      results.check5.problemsFound++;
      results.check5.details.push(`${relPath}: home canonical is ${canon}`);
    }
  } else {
    if (canon.endsWith('/') && canon !== 'https://www.iamtechni.in') {
      results.check5.problemsFound++;
      results.check5.details.push(`${relPath}: canonical has trailing slash: ${canon}`);
    }
  }

  // Check 6: og:url, social titles and descriptions match page meta
  const ogUrlMatch = html.match(/<meta\s+property="og:url"\s+content="([\s\S]*?)"\s*\/?>/i);
  const ogTitleMatch = html.match(/<meta\s+property="og:title"\s+content="([\s\S]*?)"\s*\/?>/i);
  const ogDescMatch = html.match(/<meta\s+property="og:description"\s+content="([\s\S]*?)"\s*\/?>/i);
  if (ogUrlMatch && canon && ogUrlMatch[1].trim() !== canon) {
    results.check6.problemsFound++;
    results.check6.details.push(`${path.relative('/app/applet/dist', file)}: og:url mismatch`);
  }
  if (ogTitleMatch && title && ogTitleMatch[1].trim() !== title) {
    results.check6.problemsFound++;
    results.check6.details.push(`${path.relative('/app/applet/dist', file)}: og:title mismatch`);
  }
  if (ogDescMatch && desc && ogDescMatch[1].trim() !== desc) {
    results.check6.problemsFound++;
    results.check6.details.push(`${path.relative('/app/applet/dist', file)}: og:description mismatch`);
  }

  // Check 7: JSON-LD validity & FAQ schema matching visible FAQ
  const ldMatches = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  const rootMatch = html.match(/<div id="root">([\s\S]*?)<\/div>\s*<script/i);
  const rootText = (rootMatch ? rootMatch[1] : '').replace(/<[^>]+>/g, ' ');
  for (const m of ldMatches) {
    try {
      const data = JSON.parse(m[1]);
      const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data];
      for (const n of nodes) {
        if (n['@type'] === 'FAQPage' && Array.isArray(n.mainEntity)) {
          for (const q of n.mainEntity) {
            const qText = (q.name || '').trim();
            if (rootText && !rootText.includes(qText)) {
              results.check7.problemsFound++;
              results.check7.details.push(`${path.relative('/app/applet/dist', file)}: FAQ Q not in visible text`);
            }
          }
        }
      }
    } catch (err) {
      results.check7.problemsFound++;
      results.check7.details.push(`${path.relative('/app/applet/dist', file)}: invalid JSON-LD`);
    }
  }

  // Check 9: Internal links ending with slash (except root)
  const linkMatches = [...html.matchAll(/href="(\/[^"]*)"/gi)];
  for (const lm of linkMatches) {
    const href = lm[1];
    if (href.length > 1 && href.endsWith('/')) {
      results.check9.problemsFound++;
      results.check9.details.push(`${path.relative('/app/applet/dist', file)}: internal link ends with slash: ${href}`);
    }
  }

  // Check 10: Missing alt text on img tags
  const imgMatches = [...html.matchAll(/<img\s+([^>]*?)>/gi)];
  for (const im of imgMatches) {
    const attrs = im[1];
    if (!/alt="[^"]+"/i.test(attrs) && !/alt='[^']+'/i.test(attrs)) {
      results.check10.problemsFound++;
      results.check10.details.push(`${path.relative('/app/applet/dist', file)}: img missing alt attribute`);
    }
  }
}

for (const [t, files] of titles.entries()) {
  if (files.length > 1) {
    results.check2.problemsFound += files.length - 1;
    results.check2.details.push(`Duplicate title (${files.length} pages): "${t}"`);
  }
}

for (const [d, files] of descriptions.entries()) {
  if (files.length > 1) {
    results.check2.problemsFound += files.length - 1;
    results.check2.details.push(`Duplicate description (${files.length} pages): "${d.slice(0, 40)}..."`);
  }
}

console.log(JSON.stringify(results, null, 2));
