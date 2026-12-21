import fs from 'node:fs';

function updateFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf-8');
  content = content.replace(/(path:\s*'\/(?:[a-z0-9-]+))\/'/g, "$1'");
  content = content.replace(/("path":\s*"\/(?:[a-z0-9-]+))\/"/g, '$1"');
  
  content = content.replace(/90\+\s+Google\s+PageSpeed\s+scores\s+and\s+sub-second\s+load\s+times/g, 'Google PageSpeed standards and fast load times');
  content = content.replace(/Sub-Second Page Loads/g, 'Fast Page Loads');
  content = content.replace(/Sub-Second Page Load Speed/g, 'Fast Page Load Speed');
  content = content.replace(/sub-second load times/g, 'fast load times');
  content = content.replace(/sub-second page transitions/g, 'smooth page transitions');
  content = content.replace(/sub-second product pages/g, 'fast product pages');
  content = content.replace(/sub-second rendering/g, 'fast rendering');
  content = content.replace(/optimized for sub-second load times and high Core Web Vitals scores/g, 'optimized for fast load times and strong Core Web Vitals performance');
  content = content.replace(/Clean, modular web code engineered for sub-second rendering and high Core Web Vitals performance/g, 'Clean, modular web code engineered for fast rendering and strong Core Web Vitals performance');
  content = content.replace(/Server-rendered pages optimized for sub-second rendering and high Core Web Vitals scores/g, 'Server-rendered pages optimized for fast rendering and strong Core Web Vitals performance');

  fs.writeFileSync(filePath, content, 'utf-8');
  console.log('Updated', filePath);
}

[
  'src/data/location-seo/batch1.ts',
  'src/data/location-seo/batch2.ts',
  'src/data/location-seo/batch3.ts',
  'src/data/location-seo/location-pages.json'
].forEach(updateFile);
