import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PAGES_JSON_PATH = path.join(ROOT_DIR, 'src', 'data', 'seo-pages', 'pages.json');
const LOCATION_PAGES_JSON_PATH = path.join(
  ROOT_DIR,
  'src',
  'data',
  'location-seo',
  'location-pages.json'
);

const BASE_URL = 'https://www.iamtechni.in';
const COMPANY_NAME = 'IAMTECHNI';
const COMPANY_TELEPHONE = ['+91-9385948951', '+91-7418120053'];
const COMPANY_EMAIL = 'info@iamtechni.in';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function replaceOrInsertHeadTag(html, regex, replacementTag) {
  if (regex.test(html)) {
    return html.replace(regex, replacementTag);
  }
  return html.replace('</head>', `    ${replacementTag}\n  </head>`);
}

function replaceRootContent(html, staticBodyHtml) {
  const rootWithMainRegex = /<div id="root">[\s\S]*?<\/main>\s*<\/div>/i;
  if (rootWithMainRegex.test(html)) {
    return html.replace(rootWithMainRegex, `<div id="root">${staticBodyHtml}</div>`);
  }
  return html.replace('<div id="root"></div>', `<div id="root">${staticBodyHtml}</div>`);
}

function buildStaticRootHtml(page) {
  const sectionsHtml = (page.sections || [])
    .map((sec) => {
      const paragraphsHtml = (sec.paragraphs || [])
        .map((p) => `        <p>${escapeHtml(p)}</p>`)
        .join('\n');
      return `      <section>\n        <h2>${escapeHtml(sec.h2)}</h2>\n${paragraphsHtml}\n      </section>`;
    })
    .join('\n');

  const faqsHtml =
    page.faqs && page.faqs.length > 0
      ? `      <section>\n        <h2>Frequently Asked Questions</h2>\n` +
        page.faqs
          .map(
            (faq) =>
              `        <div>\n          <h3>${escapeHtml(faq.question)}</h3>\n          <p>${escapeHtml(faq.answer)}</p>\n        </div>`
          )
          .join('\n') +
        `\n      </section>`
      : '';

  const introHtml = page.intro
    ? `      <p class="intro">${escapeHtml(page.intro)}</p>\n`
    : '';

  const serviceLocationMapping = {
    'web-development': [
      { name: 'Pondicherry', url: '/web-development-company-pondicherry' },
      { name: 'Chennai', url: '/web-development-company-chennai' },
      { name: 'Coimbatore', url: '/web-development-coimbatore' },
      { name: 'Madurai', url: '/web-development-madurai' },
      { name: 'Trichy', url: '/web-development-trichy' },
      { name: 'Salem', url: '/web-development-salem' },
      { name: 'Erode', url: '/web-development-erode' },
      { name: 'Vellore', url: '/web-development-vellore' },
      { name: 'Cuddalore', url: '/web-development-cuddalore' },
      { name: 'Villupuram', url: '/web-development-villupuram' },
    ],
    ecommerce: [
      { name: 'Pondicherry (E-commerce)', url: '/ecommerce-website-development-pondicherry' },
      { name: 'Chennai (E-commerce)', url: '/ecommerce-website-development-chennai' },
    ],
    'custom-software': [
      { name: 'Pondicherry (Software Development)', url: '/software-development-company-pondicherry' },
      { name: 'Chennai (Software Development)', url: '/software-development-company-chennai' },
    ],
    'mobile-apps': [
      { name: 'Pondicherry (Mobile Apps)', url: '/mobile-app-development-pondicherry' },
      { name: 'Chennai (Mobile Apps)', url: '/mobile-app-development-chennai' },
    ],
    'digital-marketing': [
      { name: 'Pondicherry (Agency)', url: '/digital-marketing-agency-pondicherry' },
      { name: 'Pondicherry (Local SEO)', url: '/local-seo-services-pondicherry' },
      { name: 'Chennai (Agency)', url: '/digital-marketing-agency-chennai' },
      { name: 'Chennai (SEO)', url: '/seo-company-chennai' },
      { name: 'Coimbatore (Digital Marketing)', url: '/digital-marketing-coimbatore' },
    ],
    training: [
      { name: 'Pondicherry (AWS)', url: '/aws-training-pondicherry' },
      { name: 'Pondicherry (DevOps)', url: '/devops-training-pondicherry' },
      { name: 'Pondicherry (GenAI)', url: '/generative-ai-training-pondicherry' },
      { name: 'Chennai (AWS)', url: '/aws-training-chennai' },
      { name: 'Chennai (DevOps)', url: '/devops-training-chennai' },
      { name: 'Coimbatore (AWS)', url: '/aws-training-coimbatore' },
      { name: 'Madurai (IT)', url: '/it-training-madurai' },
      { name: 'Cuddalore (IT)', url: '/it-training-cuddalore' },
      { name: 'Tamil Nadu (GenAI)', url: '/generative-ai-training-tamil-nadu' },
    ],
  };

  const matchingLocs = serviceLocationMapping[page.slug];
  const locationsHtml =
    matchingLocs && matchingLocs.length > 0
      ? `      <section>\n        <h2>Available Across Locations</h2>\n        <p>Headquartered in Puducherry; serving clients remotely across Tamil Nadu with in-person meetings on request.</p>\n        <ul>\n` +
        matchingLocs
          .map((loc) => `          <li><a href="${loc.url}">${escapeHtml(loc.name)}</a></li>`)
          .join('\n') +
        `\n        </ul>\n        <p><a href="/locations">View all 30 locations &rarr;</a> | <a href="/services">Explore all 13 services &rarr;</a> | <a href="/contact">Request Project Proposal &rarr;</a></p>\n      </section>\n`
      : `      <section>\n        <h2>Explore Related Services &amp; Directories</h2>\n        <ul>\n          <li><a href="/services">All 13 Engineering Services</a></li>\n          <li><a href="/solutions">Business Solutions &amp; Transformation</a></li>\n          <li><a href="/industries">Industries We Serve</a></li>\n          <li><a href="/case-studies">Case Studies &amp; Blueprints</a></li>\n          <li><a href="/technology">Technology Stack</a></li>\n          <li><a href="/contact">Request Project Proposal</a></li>\n        </ul>\n      </section>\n`;

  return `\n      <main>\n        <h1>${escapeHtml(page.h1)}</h1>\n${introHtml}${sectionsHtml}\n${locationsHtml}${faqsHtml}\n      </main>\n    `;
}

function buildUniqueAreaServed(city, region, state) {
  const normalizeName = (val) =>
    String(val || '')
      .trim()
      .replace(/\bPuducherry\b/gi, 'Pondicherry');
  const candidates = [];
  const cityNorm = normalizeName(city);
  const regionNorm = normalizeName(region);
  const stateNorm = normalizeName(state);
  if (cityNorm) candidates.push({ '@type': 'City', name: cityNorm });
  if (regionNorm) candidates.push({ '@type': 'AdministrativeArea', name: regionNorm });
  if (stateNorm) candidates.push({ '@type': 'AdministrativeArea', name: stateNorm });
  candidates.push({ '@type': 'Country', name: 'India' });

  const seen = new Set();
  return candidates.filter((entry) => {
    const key = entry.name.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function stripContextForGraph(node) {
  if (!node || typeof node !== 'object' || !('@context' in node)) return node;
  const { '@context': _ignored, ...rest } = node;
  return rest;
}

function mergeOrganizationJsonLd(html, routeSchemas = []) {
  const cleanRouteNodes = (routeSchemas || []).filter(Boolean).map(stripContextForGraph);
  const orgScriptRegex =
    /<script(?=[^>]*\bid=["']organization-jsonld["'])(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/i;
  const match = html.match(orgScriptRegex);
  if (match) {
    try {
      const parsed = JSON.parse(match[1]);
      const baseGraph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
      const mergedPayload = {
        '@context': 'https://schema.org',
        '@graph': [...baseGraph, ...cleanRouteNodes],
      };
      return html.replace(
        orgScriptRegex,
        `<script type="application/ld+json" id="organization-jsonld">${JSON.stringify(mergedPayload)}</script>`
      );
    } catch {
      // Fallback below if template JSON-LD could not be parsed
    }
  }
  if (cleanRouteNodes.length === 0) return html;
  const fallbackTag = `<script type="application/ld+json" id="organization-jsonld">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': cleanRouteNodes,
  })}</script>`;
  return html.replace('</head>', `    ${fallbackTag}\n  </head>`);
}

function buildServiceJsonLdSchemas(page, canonicalUrl, formattedMetaDesc) {
  const serviceSchema = {
    '@type': 'Service',
    '@id': `${canonicalUrl}#service`,
    name: page.h1,
    serviceType: page.h1,
    description: formattedMetaDesc || page.metaDescription,
    url: canonicalUrl,
    provider: {
      '@type': 'Organization',
      '@id': `${BASE_URL}/#organization`,
      name: COMPANY_NAME,
      telephone: COMPANY_TELEPHONE,
      email: COMPANY_EMAIL,
      url: `${BASE_URL}/`,
    },
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Pondicherry' },
      { '@type': 'AdministrativeArea', name: 'Tamil Nadu' },
      { '@type': 'Country', name: 'India' },
    ],
  };

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${BASE_URL}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Services',
        item: `${BASE_URL}/services`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: page.h1,
        item: canonicalUrl,
      },
    ],
  };

  const schemas = [serviceSchema, breadcrumbSchema];

  if (page.faqs && page.faqs.length > 0) {
    schemas.push({
      '@type': 'FAQPage',
      mainEntity: page.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return schemas;
}

function renderServiceHtml(templateHtml, page, formatSeoTitle, formatMetaDescription) {
  const cleanSlug = String(page.slug || '').replace(/^\/+|\/+$/g, '');
  const canonicalUrl = `${BASE_URL}/services/${cleanSlug}`;
  const formattedTitle = formatSeoTitle ? formatSeoTitle(page.seoTitle) : page.seoTitle;
  const formattedDesc = formatMetaDescription ? formatMetaDescription(page.metaDescription) : page.metaDescription;
  const escapedTitle = escapeHtml(formattedTitle);
  const escapedDesc = escapeHtml(formattedDesc);
  const escapedUrl = escapeHtml(canonicalUrl);

  let html = templateHtml;

  // 1. Replace <title> in-place
  html = replaceOrInsertHeadTag(
    html,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapedTitle}</title>`
  );

  // 2. Replace <meta name="description"> in-place
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapedDesc}" />`
  );

  // 3. Replace <link rel="canonical"> in-place
  html = replaceOrInsertHeadTag(
    html,
    /<link\s+rel="canonical"[\s\S]*?\/>/i,
    `<link rel="canonical" href="${escapedUrl}" />`
  );

  // 4. Replace Open Graph tags in-place
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:url"[\s\S]*?\/>/i,
    `<meta property="og:url" content="${escapedUrl}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${escapedTitle}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapedDesc}" />`
  );

  // 5. Replace Twitter tags in-place
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:url"[\s\S]*?\/>/i,
    `<meta name="twitter:url" content="${escapedUrl}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${escapedTitle}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapedDesc}" />`
  );

  // 6. Merge route JSON-LD into single #organization-jsonld @graph block
  const serviceSchemas = buildServiceJsonLdSchemas(page, canonicalUrl, formattedDesc);
  html = mergeOrganizationJsonLd(html, serviceSchemas);

  // 7. Insert static HTML inside <div id="root">...</div>
  const staticBodyHtml = buildStaticRootHtml(page);
  html = replaceRootContent(html, staticBodyHtml);

  return html;
}

// =============================================================================
// LOCATION LANDING PAGES PRERENDER HELPERS
// =============================================================================

function buildLocationStaticRootHtml(page) {
  const highlightsHeading = page.category === 'Training' ? 'Hands-On Learning for Practical Skills' : 'Engineering Rigor, Local Proximity & Real Outcomes';
  const highlightsHtml = (page.highlights || [])
    .map(
      (h) => `        <div>\n          <h3>${escapeHtml(h.title)}</h3>\n          <p>${escapeHtml(h.description)}</p>\n        </div>`
    )
    .join('\n');

  const sectionsHtml = (page.sections || [])
    .map((sec) => {
      const paragraphsHtml = (sec.paragraphs || [])
        .map((p) => `        <p>${escapeHtml(p)}</p>`)
        .join('\n');
      return `      <section>\n        <h2>${escapeHtml(sec.h2)}</h2>\n${paragraphsHtml}\n      </section>`;
    })
    .join('\n');

  const processHeading = page.category === 'Training' ? 'Our 4-Stage Learning Path' : 'Our 4-Stage Delivery Lifecycle';
  const processHtml = (page.processSteps || [])
    .map(
      (step) => `        <div>\n          <h3>${escapeHtml(step.step)}: ${escapeHtml(step.title)}</h3>\n          <p>${escapeHtml(step.description)}</p>\n        </div>`
    )
    .join('\n');

  const faqHeading = page.category === 'Training' ? `Answers for ${escapeHtml(page.targetLocation.city)} Learners` : `Answers for ${escapeHtml(page.targetLocation.city)} Clients`;
  const faqsHtml =
    page.faqs && page.faqs.length > 0
      ? `      <section>\n        <h2>${faqHeading}</h2>\n` +
        page.faqs
          .map(
            (faq) =>
              `        <div>\n          <h3>${escapeHtml(faq.question)}</h3>\n          <p>${escapeHtml(faq.answer)}</p>\n        </div>`
          )
          .join('\n') +
        `\n      </section>`
      : '';

  const localHeading = page.category === 'Training' ? `Live Online Training for Learners in ${escapeHtml(page.targetLocation.city)}` : `Serving ${escapeHtml(page.targetLocation.city)} with Direct Engineering Accountability`;
  const localContextHtml = page.localContext
    ? `      <section>\n        <h2>${localHeading}</h2>\n        <p>${escapeHtml(page.localContext)}</p>\n      </section>`
    : '';

  const courseLinkHtml = page.matchingCoursePath
    ? `      <section>\n        <h2>Course Curriculum &amp; Syllabus</h2>\n        <p>Explore module details and practical exercises in our main directory: <a href="${page.matchingCoursePath}">View Course in Training Section</a>.</p>\n        <p>Contact our admissions desk via WhatsApp or phone for upcoming batch schedules, duration, and fee details.</p>\n      </section>`
    : '';

  const contactFooterText =
    page.category === 'Training'
      ? 'Hands-on Labs · Live Instructor Support'
      : '100% Code Ownership · No License Lock-in';

  const contactDetailsHtml = `      <section>\n        <h2>Regional Contact Details</h2>\n        <div>\n          <span>Enquiries: </span>\n          <a href="tel:+919385948951">+91 93859 48951</a>, <a href="tel:+917418120053">+91 74181 20053</a>\n        </div>\n        <p>Engineering Hub: Puducherry, India</p>\n        <p>${escapeHtml(contactFooterText)}</p>\n      </section>`;

  const internalLinksHtml =
    page.category === 'Training'
      ? `      <section>\n        <h2>Explore Related Training Tracks &amp; Regional Programs</h2>\n        <ul>\n          <li><a href="/training">All Live Online Training Programs</a></li>\n          ${page.matchingCoursePath ? `<li><a href="${page.matchingCoursePath}">Full Course Curriculum &amp; Details</a></li>\n          ` : ''}<li><a href="/aws-training-pondicherry">AWS Cloud Training in Pondicherry</a></li>\n          <li><a href="/devops-training-pondicherry">DevOps Training Course in Pondicherry</a></li>\n          <li><a href="/generative-ai-training-pondicherry">Generative AI Training in Pondicherry</a></li>\n          <li><a href="/aws-training-chennai">AWS Cloud Training in Chennai</a></li>\n          <li><a href="/devops-training-chennai">DevOps Training in Chennai</a></li>\n          <li><a href="/aws-training-coimbatore">AWS Cloud Training in Coimbatore</a></li>\n          <li><a href="/generative-ai-training-tamil-nadu">Generative AI Training in Tamil Nadu</a></li>\n          <li><a href="/locations">View All 30 Regional Locations</a></li>\n        </ul>\n      </section>`
      : `      <section>\n        <h2>Explore Related Services &amp; Regional Pages</h2>\n        <ul>\n          <li><a href="/services/web-development">Website Design &amp; Web Development</a></li>\n          <li><a href="/services/custom-software">Custom Software Development</a></li>\n          <li><a href="/services/ecommerce">E-commerce Development</a></li>\n          <li><a href="/services/mobile-apps">Mobile App Development</a></li>\n          <li><a href="/services/digital-marketing">Digital Marketing &amp; SEO</a></li>\n          <li><a href="/services/ai-machine-learning">AI &amp; Machine Learning</a></li>\n          <li><a href="/services/cloud-devops">Cloud &amp; DevOps</a></li>\n          <li><a href="/locations">View All 30 Regional Locations</a></li>\n          <li><a href="/services">Explore All 13 Engineering Services</a></li>\n        </ul>\n      </section>`;

  return `\n      <main>\n        <h1>${escapeHtml(page.h1)}</h1>\n        <p class="intro">${escapeHtml(page.intro)}</p>\n${contactDetailsHtml}\n${courseLinkHtml}\n      <section>\n        <h2>${escapeHtml(highlightsHeading)}</h2>\n${highlightsHtml}\n      </section>\n${sectionsHtml}\n      <section>\n        <h2>${processHeading}</h2>\n${processHtml}\n      </section>\n${localContextHtml}\n${faqsHtml}\n${internalLinksHtml}\n      </main>\n    `;
}

function buildLocationJsonLdSchemas(page, canonicalUrl, formattedMetaDesc) {
  const primarySchema =
    page.schemaType === 'Course'
      ? {
          '@type': 'Course',
          '@id': `${canonicalUrl}#course`,
          name: page.h1,
          description: formattedMetaDesc || page.metaDescription,
          url: canonicalUrl,
          provider: {
            '@type': 'Organization',
            '@id': `${BASE_URL}/#organization`,
            name: COMPANY_NAME,
            telephone: COMPANY_TELEPHONE,
            email: COMPANY_EMAIL,
            url: `${BASE_URL}/`,
          },
          hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: ['online'],
            courseWorkload: (page.courseDetails && page.courseDetails.duration) || '8–10 Weeks',
          },
        }
      : {
          '@type': 'Service',
          '@id': `${canonicalUrl}#service`,
          name: page.h1,
          serviceType: page.h1,
          description: formattedMetaDesc || page.metaDescription,
          url: canonicalUrl,
          provider: {
            '@type': 'Organization',
            '@id': `${BASE_URL}/#organization`,
            name: COMPANY_NAME,
            telephone: COMPANY_TELEPHONE,
            email: COMPANY_EMAIL,
            url: `${BASE_URL}/`,
          },
          areaServed: buildUniqueAreaServed(
            page.targetLocation.city,
            page.targetLocation.region,
            page.targetLocation.state
          ),
        };

  const breadcrumbCategoryPath = page.category === 'Training' ? '/training' : '/services';
  const breadcrumbCategoryName = page.category === 'Training' ? 'Training & Courses' : 'Services';

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${BASE_URL}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: breadcrumbCategoryName,
        item: `${BASE_URL}${breadcrumbCategoryPath}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: page.h1,
        item: canonicalUrl,
      },
    ],
  };

  const schemas = [primarySchema, breadcrumbSchema];

  if (page.faqs && page.faqs.length > 0) {
    schemas.push({
      '@type': 'FAQPage',
      mainEntity: page.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return schemas;
}

function renderLocationHtml(templateHtml, page, formatSeoTitle, formatMetaDescription) {
  // Canonical URL uses uniform non-trailing-slash style on sub-routes
  const canonicalUrl = normalizeSitemapUrl(page.canonicalUrl || `${BASE_URL}/${page.slug}`);
  const formattedTitle = formatSeoTitle ? formatSeoTitle(page.seoTitle) : page.seoTitle;
  const formattedDesc = formatMetaDescription ? formatMetaDescription(page.metaDescription) : page.metaDescription;
  const escapedTitle = escapeHtml(formattedTitle);
  const escapedDesc = escapeHtml(formattedDesc);
  const escapedUrl = escapeHtml(canonicalUrl);

  let html = templateHtml;

  // 1. Replace <title> in-place
  html = replaceOrInsertHeadTag(
    html,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapedTitle}</title>`
  );

  // 2. Replace <meta name="description"> in-place
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapedDesc}" />`
  );

  // 3. Replace <link rel="canonical"> in-place
  html = replaceOrInsertHeadTag(
    html,
    /<link\s+rel="canonical"[\s\S]*?\/>/i,
    `<link rel="canonical" href="${escapedUrl}" />`
  );

  // 4. Replace Open Graph tags in-place
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:url"[\s\S]*?\/>/i,
    `<meta property="og:url" content="${escapedUrl}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${escapedTitle}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapedDesc}" />`
  );

  // 5. Replace Twitter tags in-place
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:url"[\s\S]*?\/>/i,
    `<meta name="twitter:url" content="${escapedUrl}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${escapedTitle}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapedDesc}" />`
  );

  // 6. Merge route JSON-LD into single #organization-jsonld @graph block
  const locationSchemas = buildLocationJsonLdSchemas(page, canonicalUrl, formattedDesc);
  html = mergeOrganizationJsonLd(html, locationSchemas);

  // 7. Insert static HTML inside <div id="root">...</div>
  const staticBodyHtml = buildLocationStaticRootHtml(page);
  html = replaceRootContent(html, staticBodyHtml);

  return html;
}

function normalizeSitemapUrl(rawUrl) {
  let url = String(rawUrl || '').trim();
  url = url.replace(/^http:\/\//i, 'https://');
  if (!url.startsWith('https://')) {
    url = `https://${url.replace(/^\/+/, '')}`;
  }
  url = url.replace(/^https:\/\/iamtechni\.in/i, 'https://www.iamtechni.in');
  if (url === BASE_URL || url === `${BASE_URL}/`) {
    return `${BASE_URL}/`;
  }
  return url.replace(/\/+$/, '');
}

function getFileLastMod(filePath, fallback = '2026-04-01') {
  try {
    return fs.statSync(filePath).mtime.toISOString().split('T')[0];
  } catch {
    return fallback;
  }
}

function mergeSitemapXml(locationPages = []) {
  const distSitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  const publicSitemapPath = path.join(ROOT_DIR, 'public', 'sitemap.xml');
  let sourceXml = '';

  if (fs.existsSync(distSitemapPath)) {
    sourceXml = fs.readFileSync(distSitemapPath, 'utf-8');
  } else if (fs.existsSync(publicSitemapPath)) {
    sourceXml = fs.readFileSync(publicSitemapPath, 'utf-8');
  }

  const urlMap = new Map();

  // 1. Parse existing sitemap XML generated by generate-sitemap.mjs
  if (sourceXml) {
    const urlBlockRegex = /<url>([\s\S]*?)<\/url>/gi;
    let match;
    while ((match = urlBlockRegex.exec(sourceXml)) !== null) {
      const block = match[1];
      const locMatch = block.match(/<loc>([\s\S]*?)<\/loc>/i);
      if (!locMatch) continue;

      const rawLoc = locMatch[1].trim();
      const normalizedLoc = normalizeSitemapUrl(rawLoc);

      const changefreqMatch = block.match(/<changefreq>([\s\S]*?)<\/changefreq>/i);
      const priorityMatch = block.match(/<priority>([\s\S]*?)<\/priority>/i);
      const lastmodMatch = block.match(/<lastmod>([\s\S]*?)<\/lastmod>/i);

      urlMap.set(normalizedLoc, {
        loc: normalizedLoc,
        changefreq: changefreqMatch ? changefreqMatch[1].trim() : 'weekly',
        priority: priorityMatch ? priorityMatch[1].trim() : '0.8',
        lastmod: lastmodMatch ? lastmodMatch[1].trim() : undefined,
      });
    }
  }

  const defaultLastMod = getFileLastMod(path.join(ROOT_DIR, 'index.html'));
  const locationsLastMod = getFileLastMod(LOCATION_PAGES_JSON_PATH);

  // Ensure homepage is present
  const homeUrl = `${BASE_URL}/`;
  if (!urlMap.has(homeUrl)) {
    urlMap.set(homeUrl, {
      loc: homeUrl,
      changefreq: 'daily',
      priority: '1.0',
      lastmod: defaultLastMod,
    });
  } else {
    const homeEntry = urlMap.get(homeUrl);
    homeEntry.priority = '1.0';
    homeEntry.changefreq = 'daily';
    homeEntry.lastmod = homeEntry.lastmod || defaultLastMod;
  }

  // 2. Append and de-duplicate location pages from location-pages.json
  for (const page of locationPages) {
    const normalizedLoc = normalizeSitemapUrl(
      page.canonicalUrl || `${BASE_URL}/${page.slug}`
    );

    if (!urlMap.has(normalizedLoc)) {
      urlMap.set(normalizedLoc, {
        loc: normalizedLoc,
        changefreq: 'weekly',
        priority: '0.8',
        lastmod: locationsLastMod,
      });
    } else {
      const existingLoc = urlMap.get(normalizedLoc);
      existingLoc.lastmod = existingLoc.lastmod || locationsLastMod;
    }
  }

  // 3. Format complete sitemap XML
  const entries = Array.from(urlMap.values());
  const formattedEntries = entries
    .map((entry) => {
      const entryLastMod = entry.lastmod || defaultLastMod;
      const lines = [
        `  <url>`,
        `    <loc>${entry.loc}</loc>`,
        `    <lastmod>${entryLastMod}</lastmod>`,
      ];
      if (entry.changefreq) {
        lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
      }
      if (entry.priority) {
        lines.push(`    <priority>${entry.priority}</priority>`);
      }
      lines.push(`  </url>`);
      return lines.join('\n');
    })
    .join('\n');

  const finalXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${formattedEntries}
</urlset>
`;

  return { finalXml, count: entries.length, entries };
}

function renderGeneralPageHtml(templateHtml, page) {
  const canonicalUrl = normalizeSitemapUrl(page.canonicalUrl);
  const escapedTitle = escapeHtml(page.seoTitle);
  const escapedDesc = escapeHtml(page.metaDescription);
  const escapedUrl = escapeHtml(canonicalUrl);

  let html = templateHtml;

  if (page.routePath === '/') {
    html = html.replace('</head>', '    <link rel="preload" as="image" href="/robot-hero.webp" type="image/webp" />\n  </head>');
  }

  // 1. Replace <title> in-place
  html = replaceOrInsertHeadTag(
    html,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapedTitle}</title>`
  );

  // 2. Replace <meta name="description"> in-place
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapedDesc}" />`
  );

  // 3. Replace or remove canonical and url tags
  if (page.canonicalUrl) {
    html = replaceOrInsertHeadTag(
      html,
      /<link\s+rel="canonical"[\s\S]*?\/>/i,
      `<link rel="canonical" href="${escapedUrl}" />`
    );
    html = replaceOrInsertHeadTag(
      html,
      /<meta\s+property="og:url"[\s\S]*?\/>/i,
      `<meta property="og:url" content="${escapedUrl}" />`
    );
    html = replaceOrInsertHeadTag(
      html,
      /<meta\s+name="twitter:url"[\s\S]*?\/>/i,
      `<meta name="twitter:url" content="${escapedUrl}" />`
    );
  } else {
    html = html.replace(/<link\s+rel="canonical"[\s\S]*?\/>/gi, '');
    html = html.replace(/<meta\s+property="og:url"[\s\S]*?\/>/gi, '');
    html = html.replace(/<meta\s+name="twitter:url"[\s\S]*?\/>/gi, '');
  }
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${escapedTitle}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapedDesc}" />`
  );
  if (page.ogType) {
    html = replaceOrInsertHeadTag(
      html,
      /<meta\s+property="og:type"[\s\S]*?\/>/i,
      `<meta property="og:type" content="${escapeHtml(page.ogType)}" />`
    );
  }
  if (page.ogImage) {
    html = replaceOrInsertHeadTag(
      html,
      /<meta\s+property="og:image"\s+content="[^"]*"[\s\S]*?\/>/i,
      `<meta property="og:image" content="${escapeHtml(page.ogImage)}" />`
    );
    html = replaceOrInsertHeadTag(
      html,
      /<meta\s+property="og:image:secure_url"\s+content="[^"]*"[\s\S]*?\/>/i,
      `<meta property="og:image:secure_url" content="${escapeHtml(page.ogImage)}" />`
    );
  }

  // 5. Replace Twitter tags in-place (twitter:url is already handled conditionally in step 3)
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${escapedTitle}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapedDesc}" />`
  );
  if (page.ogImage) {
    html = replaceOrInsertHeadTag(
      html,
      /<meta\s+name="twitter:image"\s+content="[^"]*"[\s\S]*?\/>/i,
      `<meta name="twitter:image" content="${escapeHtml(page.ogImage)}" />`
    );
  }

  // 6. Merge route JSON-LD into single #organization-jsonld @graph block
  if (page.structuredData && page.structuredData.length > 0) {
    html = mergeOrganizationJsonLd(html, page.structuredData);
  }

  // 7. Insert static HTML inside <div id="root">...</div>
  let extraContentHtml = '';

  if (page.canonicalUrl && page.canonicalUrl.endsWith('/locations')) {
    extraContentHtml = `
      <section>
        <h2>Regional Operating Model</h2>
        <p>Headquartered in Puducherry, IAMTECHNI serves clients across Chennai and Tamil Nadu through remote-first collaboration with on-site visits on request. All training programs are delivered live online with instructor-led sessions.</p>
      </section>
      <section>
        <h2>Pondicherry &amp; Nearby</h2>
        <p>Direct local presence from our Puducherry headquarters, extending services to Cuddalore and Villupuram.</p>
        <ul>
          <li><a href="/web-development-company-pondicherry">Web Development Company Pondicherry</a></li>
          <li><a href="/software-development-company-pondicherry">Software Development Company Pondicherry</a></li>
          <li><a href="/ecommerce-website-development-pondicherry">E-Commerce Website Development Pondicherry</a></li>
          <li><a href="/mobile-app-development-pondicherry">Mobile App Development Pondicherry</a></li>
          <li><a href="/digital-marketing-agency-pondicherry">Digital Marketing Agency Pondicherry</a></li>
          <li><a href="/local-seo-services-pondicherry">Local SEO Services Pondicherry</a></li>
          <li><a href="/web-development-cuddalore">Web Development Cuddalore</a></li>
          <li><a href="/web-development-villupuram">Web Development Villupuram</a></li>
        </ul>
      </section>
      <section>
        <h2>Chennai</h2>
        <p>Serving Chennai startups, IT corridor enterprises, retail brands, and industrial manufacturers.</p>
        <ul>
          <li><a href="/web-development-company-chennai">Web Development Company Chennai</a></li>
          <li><a href="/ecommerce-website-development-chennai">E-Commerce Website Development Chennai</a></li>
          <li><a href="/software-development-company-chennai">Software Development Company Chennai</a></li>
          <li><a href="/mobile-app-development-chennai">Mobile App Development Chennai</a></li>
          <li><a href="/digital-marketing-agency-chennai">Digital Marketing Agency Chennai</a></li>
          <li><a href="/seo-company-chennai">SEO Company Chennai</a></li>
        </ul>
      </section>
      <section>
        <h2>Tamil Nadu Cities</h2>
        <p>Remote digital engineering and web platforms for manufacturing, textile, healthcare, and trade leaders.</p>
        <ul>
          <li><a href="/web-development-coimbatore">Web Development Coimbatore</a></li>
          <li><a href="/digital-marketing-coimbatore">Digital Marketing Coimbatore</a></li>
          <li><a href="/web-development-madurai">Web Development Madurai</a></li>
          <li><a href="/web-development-trichy">Web Development Trichy</a></li>
          <li><a href="/web-development-salem">Web Development Salem</a></li>
          <li><a href="/web-development-erode">Web Development Erode</a></li>
          <li><a href="/web-development-vellore">Web Development Vellore</a></li>
        </ul>
      </section>
      <section>
        <h2>Online Training</h2>
        <p>Live online, instructor-led technical programs in AWS, DevOps, Generative AI, and software engineering.</p>
        <ul>
          <li><a href="/aws-training-pondicherry">AWS Training Pondicherry</a></li>
          <li><a href="/devops-training-pondicherry">DevOps Training Pondicherry</a></li>
          <li><a href="/generative-ai-training-pondicherry">Generative AI Training Pondicherry</a></li>
          <li><a href="/it-training-cuddalore">IT Training Cuddalore</a></li>
          <li><a href="/aws-training-chennai">AWS Training Chennai</a></li>
          <li><a href="/devops-training-chennai">DevOps Training Chennai</a></li>
          <li><a href="/it-training-madurai">IT Training Madurai</a></li>
          <li><a href="/aws-training-coimbatore">AWS Training Coimbatore</a></li>
          <li><a href="/generative-ai-training-tamil-nadu">Generative AI Training Tamil Nadu</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath === '/services' && Array.isArray(page.servicesData)) {
    const listHtml = page.servicesData
      .map(
        (s) => `
          <article>
            <h3><a href="/services/${escapeHtml(s.slug || s.id)}">${escapeHtml(s.title)}</a></h3>
            <p>${escapeHtml(s.tagline || '')}</p>
            <p>${escapeHtml(s.summary || '')}</p>
          </article>`
      )
      .join('');
    extraContentHtml = `
      <section>
        <h2>13 Specialized Engineering Practices</h2>${listHtml}
      </section>
      <section>
        <h2>Explore Next</h2>
        <ul>
          <li><a href="/solutions">Business Solutions</a></li>
          <li><a href="/industries">Industries We Serve</a></li>
          <li><a href="/case-studies">Case Studies</a></li>
          <li><a href="/locations">Regional Locations</a></li>
          <li><a href="/contact">Contact Engineering Team</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath === '/solutions' && Array.isArray(page.solutionsData)) {
    const listHtml = page.solutionsData
      .map(
        (sol) => `
          <article>
            <h3><a href="/solutions/${escapeHtml(sol.id)}">${escapeHtml(sol.title)}</a></h3>
            <p>${escapeHtml(sol.summary || '')}</p>
          </article>`
      )
      .join('');
    extraContentHtml = `
      <section>
        <h2>Enterprise Solution Blueprints</h2>${listHtml}
      </section>
      <section>
        <h2>Related Hubs</h2>
        <ul>
          <li><a href="/services">Explore All 13 Services</a></li>
          <li><a href="/industries">Industries Directory</a></li>
          <li><a href="/case-studies">Case Studies</a></li>
          <li><a href="/contact">Request Technical Consultation</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath && page.routePath.startsWith('/solutions/') && page.solutionDetail) {
    const sol = page.solutionDetail;
    const benefitsHtml = (sol.potentialBenefits || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('');
    const considerationsHtml = (sol.implementationConsiderations || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('');
    extraContentHtml = `
      <section>
        <h2>Core Business Challenge</h2>
        <p>${escapeHtml(sol.problem || '')}</p>
      </section>
      <section>
        <h2>Engineering Approach</h2>
        <p>${escapeHtml(sol.proposedApproach || '')}</p>
      </section>
      ${benefitsHtml ? `<section><h2>Expected Operational Outcomes</h2><ul>${benefitsHtml}</ul></section>` : ''}
      ${considerationsHtml ? `<section><h2>Implementation Considerations</h2><ul>${considerationsHtml}</ul></section>` : ''}
      <section>
        <h2>Related Service &amp; Resources</h2>
        <ul>
          ${sol.relatedServiceRoute ? `<li><a href="${escapeHtml(sol.relatedServiceRoute)}">${escapeHtml(sol.relatedServiceName || 'Related Engineering Service')}</a></li>` : ''}
          <li><a href="/solutions">All Business Solutions</a></li>
          <li><a href="/case-studies">View Case Studies</a></li>
          <li><a href="/contact">Discuss Implementation Scope</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath === '/industries' && Array.isArray(page.industriesData)) {
    const listHtml = page.industriesData
      .map(
        (ind) => `
          <article>
            <h3><a href="/industries/${escapeHtml(ind.id)}">${escapeHtml(ind.name)}</a></h3>
            <p>${escapeHtml(ind.summary || '')}</p>
          </article>`
      )
      .join('');
    extraContentHtml = `
      <section>
        <h2>Industry Domains &amp; Sector Practices</h2>${listHtml}
      </section>
      <section>
        <h2>Related Directories</h2>
        <ul>
          <li><a href="/solutions">Business Solutions</a></li>
          <li><a href="/case-studies">Case Studies</a></li>
          <li><a href="/services">Engineering Services</a></li>
          <li><a href="/contact">Contact IAMTECHNI</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath && page.routePath.startsWith('/industries/') && page.industryDetail) {
    const ind = page.industryDetail;
    const challengesHtml = (ind.coreChallenges || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('');
    const oppsHtml = (ind.digitalOpportunities || []).map((o) => `<li>${escapeHtml(o)}</li>`).join('');
    const solHtml = (ind.iamtechniSolutions || []).map((s) => `<li>${escapeHtml(s)}</li>`).join('');
    const suggestedHtml = (ind.suggestedServices || [])
      .map((sv) => `<li><a href="${escapeHtml(sv.route)}">${escapeHtml(sv.name)}</a></li>`)
      .join('');
    extraContentHtml = `
      ${challengesHtml ? `<section><h2>Sector Challenges</h2><ul>${challengesHtml}</ul></section>` : ''}
      ${oppsHtml ? `<section><h2>Digital Opportunities</h2><ul>${oppsHtml}</ul></section>` : ''}
      ${solHtml ? `<section><h2>IAMTECHNI Engineering Solutions</h2><ul>${solHtml}</ul></section>` : ''}
      <section>
        <h2>Recommended Engineering Services</h2>
        <ul>
          ${suggestedHtml}
          <li><a href="/industries">All Industries</a></li>
          <li><a href="/contact">Request Domain Consultation</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath === '/insights' && Array.isArray(page.insightsData)) {
    const listHtml = page.insightsData
      .map(
        (art) => `
          <article>
            <h3><a href="/insights/${escapeHtml(art.slug)}">${escapeHtml(art.title)}</a></h3>
            <p>${escapeHtml(art.category)} · ${escapeHtml(art.publishedDate)} · ${escapeHtml(art.readTime)}</p>
            <p>${escapeHtml(art.excerpt || '')}</p>
          </article>`
      )
      .join('');
    extraContentHtml = `
      <section>
        <h2>Engineering Articles &amp; Technical Studies</h2>${listHtml}
      </section>
      <section>
        <h2>Explore More</h2>
        <ul>
          <li><a href="/technology">Technology Stack</a></li>
          <li><a href="/case-studies">Case Studies</a></li>
          <li><a href="/services">Engineering Services</a></li>
          <li><a href="/contact">Talk to an Architect</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath && page.routePath.startsWith('/insights/') && page.articleDetail) {
    const art = page.articleDetail;
    const sectionsHtml = (art.sections || [])
      .map((sec) => {
        const paras = (sec.body || sec.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('');
        const bullets = sec.bullets && sec.bullets.length
          ? `<ul>${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
          : '';
        const codeHtml = sec.codeSnippet && sec.codeSnippet.code
          ? `<pre><code>${escapeHtml(sec.codeSnippet.code)}</code></pre>`
          : '';
        return `<section><h2>${escapeHtml(sec.heading || '')}</h2>${paras}${bullets}${codeHtml}</section>`;
      })
      .join('');
    extraContentHtml = `
      <p>${escapeHtml(art.category)} · Published ${escapeHtml(art.publishedDate)} · ${escapeHtml(art.readTime)} · By ${escapeHtml(art.author?.name || 'IAMTECHNI Engineering Team')}</p>
      ${sectionsHtml}
      <section>
        <h2>Continue Reading</h2>
        <ul>
          <li><a href="/insights">All Engineering Insights</a></li>
          <li><a href="/services">Explore Engineering Services</a></li>
          <li><a href="/case-studies">View Case Studies</a></li>
          <li><a href="/contact">Contact Engineering Team</a></li>
        </ul>
      </section>
    `;
  } else if ((page.routePath === '/case-studies' || page.routePath === '/portfolio') && Array.isArray(page.projectsData)) {
    const listHtml = page.projectsData
      .map((proj) => {
        const outcomes = (proj.verifiedOutcomes || []).map((o) => `<li>${escapeHtml(o)}</li>`).join('');
        return `
          <article>
            <h3><a href="/case-studies/${escapeHtml(proj.id)}">${escapeHtml(proj.title)}</a></h3>
            <p>${escapeHtml(proj.category)} · ${escapeHtml(proj.industry)}</p>
            <p>${escapeHtml(proj.tagline || '')}</p>
            ${outcomes ? `<ul>${outcomes}</ul>` : ''}
          </article>`;
      })
      .join('');
    extraContentHtml = `
      <section>
        <h2>Architecture Blueprints &amp; Demonstrations</h2>${listHtml}
      </section>
      <section>
        <h2>Explore Capabilities</h2>
        <ul>
          <li><a href="/services">All Engineering Services</a></li>
          <li><a href="/solutions">Business Solutions</a></li>
          <li><a href="/industries">Industries</a></li>
          <li><a href="/contact">Start a Project</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath && page.routePath.startsWith('/case-studies/') && page.projectDetail) {
    const proj = page.projectDetail;
    const objHtml = (proj.objectives || []).map((o) => `<li>${escapeHtml(o)}</li>`).join('');
    const featuresHtml = (proj.keyFeatures || []).map((f) => `<li>${escapeHtml(f)}</li>`).join('');
    const outcomesHtml = (proj.verifiedOutcomes || []).map((o) => `<li>${escapeHtml(o)}</li>`).join('');
    const relHtml = (proj.relatedServices || [])
      .map((rs) => `<li><a href="${escapeHtml(rs.route)}">${escapeHtml(rs.name)}</a></li>`)
      .join('');
    extraContentHtml = `
      <p>${escapeHtml(proj.category)} · ${escapeHtml(proj.industry)} · ${escapeHtml(proj.clientBadge || '')}</p>
      <section><h2>Business Challenge</h2><p>${escapeHtml(proj.challenge || '')}</p></section>
      ${objHtml ? `<section><h2>Technical Objectives</h2><ul>${objHtml}</ul></section>` : ''}
      <section><h2>Solution Architecture</h2><p>${escapeHtml(proj.solutionArchitecture || '')}</p></section>
      ${featuresHtml ? `<section><h2>Key Engineered Capabilities</h2><ul>${featuresHtml}</ul></section>` : ''}
      ${outcomesHtml ? `<section><h2>Project Architecture &amp; Outcomes</h2><ul>${outcomesHtml}</ul></section>` : ''}
      <section>
        <h2>Related Services &amp; Blueprints</h2>
        <ul>
          ${relHtml}
          <li><a href="/case-studies">All Case Studies</a></li>
          <li><a href="/contact">Discuss Similar Architecture</a></li>
        </ul>
      </section>
    `;
  } else if (page.canonicalUrl && page.canonicalUrl.endsWith('/training')) {
    const coursesHtml = Array.isArray(page.coursesData)
      ? page.coursesData
          .map(
            (course) => `
          <article>
            <h3><a href="/training/${escapeHtml(course.id)}">${escapeHtml(course.title)}</a></h3>
            <p>${escapeHtml(course.subtitle || '')}</p>
            <p>${escapeHtml(course.description)}</p>
          </article>`
          )
          .join('')
      : '';
    extraContentHtml = `
      <section>
        <h2>Explore Our Courses</h2>
        <p>Choose from 13 comprehensive training tracks. Tap Enquire Now for complete syllabus details, duration, batch schedules, and learning modes.</p>
        <div role="region" aria-roledescription="carousel" aria-label="Explore Our Courses">${coursesHtml}
        </div>
      </section>
      <section>
        <h2>Choose Your Learning Path</h2>
        <p>Tailored learning paths engineered to take you from foundational syntax to building production-ready architectures.</p>
        <ul>
          <li><strong>Full Stack &amp; Software Engineering:</strong> Learn to build end-to-end web applications with modern React, Next.js, Node.js, Python, and SQL databases.</li>
          <li><strong>Cloud Computing &amp; DevOps:</strong> Deploy, orchestrate, and secure distributed infrastructure across AWS and Microsoft Azure with automated CI/CD.</li>
          <li><strong>Artificial Intelligence &amp; Generative AI:</strong> Master applied machine learning, neural networks, vector databases, and enterprise RAG systems with Python.</li>
        </ul>
      </section>
      <section>
        <h2>Practical Learning Approach</h2>
        <p>We focus on building actual software, configuring real cloud services, and debugging live code. No dry theory without applied practice.</p>
        <ul>
          <li><strong>Hands-on Code Labs:</strong> Every session includes guided code-along labs and exercises pushed directly to your personal GitHub repository.</li>
          <li><strong>Production Capstone:</strong> Build a real-world end-to-end project that mirrors industry standards, ready to showcase to hiring engineering managers.</li>
          <li><strong>Code Reviews &amp; Mentoring:</strong> Receive direct constructive code reviews from senior developers on code structure, readability, and performance.</li>
          <li><strong>Interview &amp; Skill Prep:</strong> Learn how software companies evaluate engineers, structure technical portfolios, and conduct coding reviews.</li>
        </ul>
      </section>
      <section>
        <h2>Who Can Join IAMTECHNI Training?</h2>
        <p>Our training tracks are engineered with adaptable pacing, making them suitable for students, fresh graduates, working tech professionals, and career changers.</p>
        <ul>
          <li><strong>College Students:</strong> Gain practical programming, database, and cloud skills ahead of campus interviews and academic capstone projects.</li>
          <li><strong>Fresh Graduates:</strong> Bridge the gap between college curricula and real industry expectations with production-ready code repositories.</li>
          <li><strong>Working Professionals:</strong> Upskill into high-growth disciplines like Cloud (AWS/Azure), Generative AI, or DevOps containerization via weekend batches.</li>
          <li><strong>Career Changers:</strong> Transition smoothly from non-technical fields into software development through structured step-by-step guidance.</li>
        </ul>
      </section>
      <section>
        <h2>How Enquiry &amp; Enrollment Works</h2>
        <p>A transparent four-step process from initial discovery to beginning your hands-on code labs.</p>
        <ol>
          <li><strong>STEP 01 — Select a Course:</strong> Browse our 13 technology programs across software engineering, cloud, AI, and DevOps.</li>
          <li><strong>STEP 02 — Submit Details:</strong> Fill the enquiry form or message us on WhatsApp with your preferred schedule and learning mode.</li>
          <li><strong>STEP 03 — Receive Syllabus &amp; Fee:</strong> Our academic advisor shares the complete syllabus breakdown, upcoming batch timings, and fee structure.</li>
          <li><strong>STEP 04 — Confirm &amp; Start Labs:</strong> Join your batch cohort, access our code repos, and begin hands-on practical lab sessions.</li>
        </ol>
        <p>Call or WhatsApp <a href="tel:+919385948951">+91 93859 48951</a> or <a href="tel:+917418120053">+91 74181 20053</a>, or email <a href="mailto:info@iamtechni.in">info@iamtechni.in</a>.</p>
      </section>
      <section>
        <h2>Start your internship with IAMTECHNI</h2>
        <article>
          <h3>Student Internship</h3>
          <p>For college students who want real project experience.</p>
          <p><a href="/internship/student">Apply as Student</a></p>
        </article>
        <article>
          <h3>Professional Internship</h3>
          <p>For graduates and working professionals building industry skills.</p>
          <p><a href="/internship/professional">Apply as Professional</a></p>
        </article>
        <p>Already completed your internship? <a href="/verify">Verify a certificate</a></p>
      </section>
      <section>
        <h2>Regional Live Online Training Pages</h2>
        <ul>
          <li><a href="/aws-training-pondicherry">AWS Cloud Training Pondicherry</a></li>
          <li><a href="/devops-training-pondicherry">DevOps Training Pondicherry</a></li>
          <li><a href="/generative-ai-training-pondicherry">Generative AI Training Pondicherry</a></li>
          <li><a href="/aws-training-chennai">AWS Cloud Training Chennai</a></li>
          <li><a href="/devops-training-chennai">DevOps Training Chennai</a></li>
          <li><a href="/aws-training-coimbatore">AWS Cloud Training Coimbatore</a></li>
          <li><a href="/it-training-madurai">IT Training Madurai</a></li>
          <li><a href="/it-training-cuddalore">IT Training Cuddalore</a></li>
          <li><a href="/generative-ai-training-tamil-nadu">Generative AI Training Tamil Nadu</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath && page.routePath.startsWith('/training/')) {
    const c = page.courseDetail;
    const highlightsHtml = c && Array.isArray(c.highlights)
      ? `<ul>${c.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
      : '';
    const outcomesHtml = c && Array.isArray(c.learningOutcomes)
      ? `<ul>${c.learningOutcomes.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>`
      : '';
    let regionalLinks = '';
    if (page.canonicalUrl && page.canonicalUrl.endsWith('/training/aws')) {
      regionalLinks = `
        <li><a href="/aws-training-pondicherry">AWS Training Pondicherry</a></li>
        <li><a href="/aws-training-chennai">AWS Training Chennai</a></li>
        <li><a href="/aws-training-coimbatore">AWS Training Coimbatore</a></li>`;
    } else if (page.canonicalUrl && page.canonicalUrl.endsWith('/training/devops-engineering')) {
      regionalLinks = `
        <li><a href="/devops-training-pondicherry">DevOps Training Pondicherry</a></li>
        <li><a href="/devops-training-chennai">DevOps Training Chennai</a></li>`;
    } else if (page.canonicalUrl && page.canonicalUrl.endsWith('/training/generative-ai')) {
      regionalLinks = `
        <li><a href="/generative-ai-training-pondicherry">Generative AI Training Pondicherry</a></li>
        <li><a href="/generative-ai-training-tamil-nadu">Generative AI Training Tamil Nadu</a></li>`;
    }
    extraContentHtml = `
      ${c ? `<section><h2>Program Overview</h2><p>${escapeHtml(c.subtitle || '')}</p><p><strong>Prerequisites:</strong> ${escapeHtml(c.prerequisites || '')}</p>${highlightsHtml}</section>` : ''}
      ${outcomesHtml ? `<section><h2>Learning Outcomes</h2>${outcomesHtml}</section>` : ''}
      <section>
        <h2>Regional Training &amp; Admissions</h2>
        <ul>
          ${regionalLinks}
          <li><a href="/training">All Training Courses</a></li>
          <li><a href="/locations">View all regional training locations</a></li>
          <li><a href="/contact">Contact Admissions</a></li>
        </ul>
        <p>Enquiries: <a href="tel:+919385948951">+91 93859 48951</a> / <a href="tel:+917418120053">+91 74181 20053</a></p>
      </section>
    `;
  } else if (page.routePath === '/faq' && Array.isArray(page.faqItems)) {
    const faqHtml = page.faqItems
      .map(
        (faq) => `
          <article>
            <h3>${escapeHtml(faq.question)}</h3>
            <p>${escapeHtml(faq.answer)}</p>
          </article>`
      )
      .join('');
    extraContentHtml = `
      <section>
        <h2>Questions &amp; Answers</h2>${faqHtml}
      </section>
      <section>
        <h2>Need More Details?</h2>
        <ul>
          <li><a href="/contact/consultation">Schedule a Technical Consultation</a></li>
          <li><a href="/services">Explore Engineering Services</a></li>
          <li><a href="/contact">Contact IAMTECHNI</a></li>
        </ul>
      </section>
    `;
  } else if (page.routePath === '/contact' || page.routePath === '/contact/consultation') {
    extraContentHtml = `
      <section>
        <h2>Direct Contact Lines</h2>
        <ul>
          <li>Primary Phone Line: <a href="tel:+919385948951">+91 93859 48951</a></li>
          <li>Secondary Phone Line: <a href="tel:+917418120053">+91 74181 20053</a></li>
          <li>Official Email: <a href="mailto:info@iamtechni.in">info@iamtechni.in</a></li>
          <li>Headquarters: Puducherry, India (Serving Pondicherry, Chennai &amp; Tamil Nadu)</li>
        </ul>
        <p><a href="/services">Explore Engineering Services</a> | <a href="/training">Explore Training</a> | <a href="${page.routePath === '/contact' ? '/contact/consultation' : '/contact'}">${page.routePath === '/contact' ? 'Request Technical Architecture Consultation' : 'General Contact &amp; Questionnaire'}</a></p>
      </section>
    `;
  } else if (page.routePath === '/about') {
    extraContentHtml = `
      <section>
        <h2>Our Mission &amp; Vision</h2>
        <p><strong>Our Mission:</strong> To turn complex technical challenges into purposeful, reliable digital solutions that advance our clients’ operations, elevate customer experiences, and build long-term business value.</p>
        <p><strong>Our Vision:</strong> To be the trusted engineering partner for forward-looking organizations, recognized for technical discipline, practical artificial intelligence, and software craftsmanship that endures.</p>
      </section>
      <section>
        <h2>The Values That Govern Our Engineering</h2>
        <ul>
          <li><strong>Clarity &amp; Directness:</strong> Plain language about architecture trade-offs, feasibility, and real costs.</li>
          <li><strong>Engineering Craftsmanship:</strong> Clean, strongly-typed code designed for readability and automated testability.</li>
          <li><strong>Practical Innovation:</strong> Artificial intelligence, machine learning, and cloud primitives applied to real operational problems.</li>
          <li><strong>Transparent Collaboration:</strong> Shared sprint boards, regular demos, and clear milestone criteria.</li>
          <li><strong>Continuous Learning:</strong> Mastering modern framework standards, defensive security practices, and emerging AI architectures.</li>
          <li><strong>Long-Term Reliability:</strong> Full documentation, clean handover, and ongoing maintenance support.</li>
        </ul>
        <p><a href="/services">Explore Services</a> | <a href="/technology">Technology Stack</a> | <a href="/contact">Start a Project</a></p>
      </section>
    `;
  } else if (page.routePath === '/technology' && Array.isArray(page.technologyData)) {
    const groupsHtml = page.technologyData
      .map((group) => {
        const itemsHtml = (group.items || [])
          .map(
            (item) => `<li><strong>${escapeHtml(item.name)}</strong> (${escapeHtml(item.role)}): ${escapeHtml(item.description)}</li>`
          )
          .join('');
        return `<section><h2>${escapeHtml(group.category)}</h2><p>${escapeHtml(group.description)}</p><ul>${itemsHtml}</ul></section>`;
      })
      .join('');
    extraContentHtml = `
      ${groupsHtml}
      <section>
        <h2>Stack Modernization &amp; Advisory</h2>
        <p>We review existing codebases and plan phased migrations designed to reduce downtime and maintain business continuity. <a href="/services/it-consulting">Explore IT Consulting</a>, <a href="/services">All Engineering Services</a>, <a href="/case-studies">Case Studies</a>, or <a href="/contact/consultation">Request Stack Audit</a>.</p>
      </section>
    `;
  } else if (page.routePath === '/careers' && Array.isArray(page.careersData)) {
    const rolesHtml = page.careersData
      .map(
        (role) => `
          <article>
            <h3>${escapeHtml(role.title)}</h3>
            <p>${escapeHtml(role.department)} · ${escapeHtml(role.type)} · ${escapeHtml(role.location)} · Exp: ${escapeHtml(role.experience)}</p>
            <p>${escapeHtml(role.overview)}</p>
            <p><strong>Key Skills:</strong> ${escapeHtml((role.skills || []).join(', '))}</p>
          </article>`
      )
      .join('');
    extraContentHtml = `
      <section>
        <h2>Engineering Culture Pillars</h2>
        <ul>
          <li><strong>High Trust, Low Bureaucracy:</strong> Small, focused engineering squads working directly with technical architects.</li>
          <li><strong>Clean Architecture Standards:</strong> Strongly-typed code, automated tests, and proper architectural documentation.</li>
          <li><strong>Dedicated R&amp;D Time:</strong> Continuous opportunities to build internal tools and master emerging architectures.</li>
        </ul>
      </section>
      <section>
        <h2>Current Open Positions</h2>
        ${rolesHtml}
        <p>Interested candidates can apply on this page or reach us at <a href="mailto:info@iamtechni.in">info@iamtechni.in</a>. <a href="/about">About IAMTECHNI</a> | <a href="/services">Engineering Services</a> | <a href="/training">Technical Training</a> | <a href="/contact">Contact Us</a></p>
      </section>
    `;
  } else if (page.routePath === '/internship/student') {
    extraContentHtml = `
      <section>
        <h2>Student Internship Program Overview</h2>
        <p>Designed for college students seeking practical software development, AI, and cloud engineering project experience with structured mentorship.</p>
        <ul>
          <li><strong>Who Can Apply:</strong> Enrolled college and university students across engineering and computer science disciplines.</li>
          <li><strong>Application Steps:</strong> 1. Personal Details, 2. Internship Details, 3. College Details, 4. Review &amp; Submit.</li>
          <li><strong>Official Credential:</strong> Verified completion certificates can be authenticated at <a href="/verify">Verify Certificate</a>.</li>
        </ul>
        <p><a href="/internship/professional">Professional Internship Application</a> | <a href="/training">Back to Training Programs</a></p>
      </section>
    `;
  } else if (page.routePath === '/internship/professional') {
    extraContentHtml = `
      <section>
        <h2>Professional Internship Program Overview</h2>
        <p>Designed for graduates and working professionals building practical production engineering experience across modern software, AI, and cloud stacks.</p>
        <ul>
          <li><strong>Who Can Apply:</strong> Recent graduates, career switchers, and working professionals seeking applied project experience.</li>
          <li><strong>Application Steps:</strong> 1. Personal Details, 2. Internship Details, 3. Work Details, 4. Review &amp; Submit.</li>
          <li><strong>Official Credential:</strong> Verified completion certificates can be authenticated at <a href="/verify">Verify Certificate</a>.</li>
        </ul>
        <p><a href="/internship/student">Student Internship Application</a> | <a href="/training">Back to Training Programs</a></p>
      </section>
    `;
  } else if (page.routePath === '/verify') {
    extraContentHtml = `
      <section>
        <h2>Official Credential Verification</h2>
        <p>Enter the certificate number (for example, IAMT-PRO-2026-CBVUZ) or scan the QR verification code on your credential to confirm that an IAMTECHNI internship or training certificate is genuine and officially issued.</p>
        <p>Need assistance with credential records? Contact <a href="mailto:info@iamtechni.in">info@iamtechni.in</a> or explore <a href="/training">Technical Training Programs</a>, <a href="/internship/student">Student Internship</a>, <a href="/internship/professional">Professional Internship</a>, and <a href="/contact">Contact IAMTECHNI</a>.</p>
      </section>
    `;
  } else if (page.routePath === '/privacy-policy') {
    extraContentHtml = `
      <section>
        <h2>1. Overview &amp; Commitment</h2>
        <p>IAMTECHNI operates the website at https://www.iamtechni.in. We respect the privacy of every client, partner, and visitor and detail the limited data we collect, how we protect it, and your rights.</p>
      </section>
      <section>
        <h2>2. Information We Collect &amp; Usage</h2>
        <ul>
          <li>Full name, business email address, company name, and phone number submitted voluntarily via project inquiry or application workflows.</li>
          <li>Project scope descriptions, requirements, and candidate portfolio links.</li>
          <li>Technical telemetry solely for security rate-limiting. We never sell, rent, or lease contact information to third parties.</li>
        </ul>
      </section>
      <section>
        <h2>3. Client Confidentiality &amp; Contact</h2>
        <p>All discovery briefs are confidential, and clients retain full ownership of custom code and deliverables upon milestone completion. Contact <a href="mailto:info@iamtechni.in">info@iamtechni.in</a> for data review or deletion requests. <a href="/terms">Terms and Conditions</a> | <a href="/about">About IAMTECHNI</a> | <a href="/services">Engineering Services</a> | <a href="/contact">Contact Us</a></p>
      </section>
    `;
  } else if (page.routePath === '/terms') {
    extraContentHtml = `
      <section>
        <h2>1. Acceptance &amp; Intellectual Property</h2>
        <p>By accessing https://www.iamtechni.in, you agree to these Terms and Conditions. The IAMTECHNI name, brand mark, website code, diagrams, and technical articles are proprietary to IAMTECHNI.</p>
      </section>
      <section>
        <h2>2. Service Proposals, Disclaimers &amp; Governing Law</h2>
        <p>Formal software engineering, consulting, and cloud management engagements are governed by mutually executed Master Services Agreements (MSAs) and Statements of Work (SOWs). Informational materials on this site are governed by the laws of India. <a href="/privacy-policy">Privacy Policy</a> | <a href="/about">About IAMTECHNI</a> | <a href="/services">Engineering Services</a> | <a href="/contact">Contact Us</a></p>
      </section>
    `;
  }

  if (page.routePath !== '/') {
    const staticBodyHtml = `\n      <main>\n        <h1>${escapeHtml(page.h1)}</h1>\n        <p class="intro">${escapeHtml(page.intro)}</p>\n${extraContentHtml}\n      </main>\n    `;
    html = replaceRootContent(html, staticBodyHtml);
  }

  return html;
}

const STATIC_PAGE_HEADINGS = {
  '/services': {
    h1: 'Enterprise Engineering Services',
    intro:
      'Explore our specialized engineering disciplines spanning modern web experiences, custom business software, practical artificial intelligence, cloud DevOps, autonomous robotics, and digital growth.',
  },
  '/solutions': {
    h1: 'Business Solutions & Digital Transformation',
    intro:
      'We engineer custom solutions tailored to concrete organizational objectives: automating repetitive administrative operations, deploying source-attributed private AI knowledge search, and modernizing legacy cloud systems.',
  },
  '/training': {
    h1: "Learn Tomorrow's Technology. Build Your Future.",
    intro:
      'Upgrade your skills with practical technology training in software development, cloud computing, artificial intelligence, cybersecurity, and DevOps. Explore your interests and connect with IAMTECHNI to find the right learning path.',
  },
  '/internship/student': {
    h1: 'Student Internship Application',
    intro:
      'Apply for the IAMTECHNI Student Internship program for college students seeking hands-on software, AI, and cloud project experience.',
  },
  '/internship/professional': {
    h1: 'Professional Internship Application',
    intro:
      'Apply for the IAMTECHNI Professional Internship program for graduates and working professionals building practical engineering and industry skills.',
  },
  '/industries': {
    h1: 'Industry Technology Solutions & Specialized Practices',
    intro:
      'We deliver domain-specific digital platforms, automated workflows, and data pipelines engineered around the unique regulatory and operational realities of each sector.',
  },
  '/portfolio': {
    h1: 'Ideas Transformed into Digital Experiences',
    intro:
      'Explore our architectural case studies and demonstration projects. Each project breakdown details the underlying business challenge, architectural topology, technology stack, and practical outcomes.',
  },
  '/case-studies': {
    h1: 'Case Studies & Implementation Blueprints',
    intro:
      'Examine in-depth technical breakdowns of business challenges, solution architectures, tech stacks, and practical architectural outcomes.',
  },
  '/technology': {
    h1: 'The Right Tools for the Right Solution',
    intro:
      'We choose frameworks, databases, cloud runtimes, and models that emphasize durability, developer ergonomics, security, and fast performance without unnecessary vendor lock-in.',
  },
  '/insights': {
    h1: 'Ideas, Knowledge & Practical Engineering',
    intro:
      'Explore technical breakdowns, performance engineering studies, and practical lessons learned building modern software systems, written by our senior engineering team.',
  },
  '/about': {
    h1: 'Engineering Better Possibilities Through Technology',
    intro:
      'IAMTECHNI helps businesses and organizations explore, build and improve digital solutions through modern software development, intelligent technologies, cloud engineering and digital growth services.',
  },
  '/careers': {
    h1: 'Build Purposeful Technology with IAMTECHNI',
    intro:
      'We look for curious, disciplined software engineers, UI specialists, and AI practitioners who take pride in craftsmanship, readability, and real business impact.',
  },
  '/faq': {
    h1: 'Frequently Asked Questions',
    intro:
      'Find transparent answers about our engineering capabilities, engagement process, code ownership, pricing models, and security standards.',
  },
  '/contact': {
    h1: 'Let’s Engineer Your Next Digital Solution',
    intro:
      'Tell us what you want to build, modernize or automate. Reach us directly via phone, official email, or submit your project questionnaire below for an architecture discovery session within one business day.',
  },
  '/contact/consultation': {
    h1: 'Request a Technical Architecture Consultation',
    intro:
      'Meet directly with an IAMTECHNI solutions architect to review your technical requirements, architectural dependencies, and realistic timelines.',
  },
  '/privacy-policy': {
    h1: 'Privacy Policy',
    intro: 'How we collect, protect, and respect your personal information.',
  },
  '/terms': {
    h1: 'Terms and Conditions',
    intro:
      'The rules, terms, and agreements governing the use of IAMTECHNI services and website.',
  },
  '/locations': {
    h1: 'Locations We Serve Across Pondicherry, Chennai & Tamil Nadu',
    intro:
      'Headquartered in Puducherry, IAMTECHNI delivers modern software development, web engineering, digital marketing, and live instructor-led online technical training to clients across Chennai and major Tamil Nadu commercial hubs.',
  },
  '/verify': {
    h1: 'Verify Internship & Training Certificate',
    intro:
      'Authenticate official IAMTECHNI internship and professional training certificates using the unique credential ID or QR verification code.',
  },
};

async function loadSeoHelperBundle() {
  const tmpPath = path.resolve(ROOT_DIR, 'node_modules', '.cache', 'prerender-helper-bundle.mjs');
  fs.mkdirSync(path.dirname(tmpPath), { recursive: true });
  esbuild.buildSync({
    stdin: {
      contents: `
        export { resolveRouteSeo, formatSeoTitle, formatMetaDescription, FAQ_PAGE_ITEMS } from './src/components/common/SeoHead';
        export { servicesData } from './src/data/servicesData';
        export { solutionsData } from './src/data/solutionsData';
        export { industriesData } from './src/data/industriesData';
        export { coursesData } from './src/data/coursesData';
        export { insightsData } from './src/data/insightsData';
        export { projectsData } from './src/data/projectsData';
        export { technologyData } from './src/data/technologyData';
        export { careersData } from './src/data/careersData';
      `,
      resolveDir: ROOT_DIR,
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    outfile: tmpPath,
    external: ['react', 'react-helmet-async', 'react-router-dom', 'lucide-react', 'react-icons'],
  });
  return import(tmpPath);
}

async function main() {
  const templatePath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Missing build template at ${templatePath}. Run "vite build" first.`);
  }

  const templateHtml = fs.readFileSync(templatePath, 'utf-8');
  const servicePages = JSON.parse(fs.readFileSync(PAGES_JSON_PATH, 'utf-8'));
  const locationPages = fs.existsSync(LOCATION_PAGES_JSON_PATH)
    ? JSON.parse(fs.readFileSync(LOCATION_PAGES_JSON_PATH, 'utf-8'))
    : [];

  // Load helper bundle for SEO metadata and data records
  const seoHelper = await loadSeoHelperBundle();
  const {
    resolveRouteSeo,
    formatSeoTitle,
    formatMetaDescription,
    FAQ_PAGE_ITEMS,
    servicesData,
    solutionsData,
    industriesData,
    coursesData,
    insightsData,
    projectsData,
    technologyData,
    careersData,
  } = seoHelper;

  // 1. Prerender Service pages into dist/services/<slug>/index.html
  for (const page of servicePages) {
    const outDir = path.join(DIST_DIR, 'services', page.slug);
    fs.mkdirSync(outDir, { recursive: true });
    const renderedHtml = renderServiceHtml(templateHtml, page, formatSeoTitle, formatMetaDescription);
    fs.writeFileSync(path.join(outDir, 'index.html'), renderedHtml, 'utf-8');
  }

  // 2. Prerender Location pages into dist/<slug>/index.html
  for (const page of locationPages) {
    const outDir = path.join(DIST_DIR, page.slug);
    fs.mkdirSync(outDir, { recursive: true });
    const renderedHtml = renderLocationHtml(templateHtml, page, formatSeoTitle, formatMetaDescription);
    fs.writeFileSync(path.join(outDir, 'index.html'), renderedHtml, 'utf-8');
  }

  // 3. Merge complete sitemap and write to dist/ and public/
  const { finalXml: sitemapXml, count: sitemapCount, entries: sitemapEntries } = mergeSitemapXml(locationPages);
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf-8');

  const publicSitemapPath = path.join(ROOT_DIR, 'public', 'sitemap.xml');
  if (fs.existsSync(path.dirname(publicSitemapPath))) {
    fs.writeFileSync(publicSitemapPath, sitemapXml, 'utf-8');
  }

  // Track URLs already handled
  const serviceUrlSet = new Set(servicePages.map((p) => `${BASE_URL}/services/${p.slug}`));
  const locationUrlSet = new Set(
    locationPages.map((p) =>
      normalizeSitemapUrl(p.canonicalUrl || `${BASE_URL}/${p.slug}`)
    )
  );
  const homeUrl = `${BASE_URL}/`;

  let generalPrerenderedCount = 0;
  const missingDataRoutes = [];

  for (const entry of sitemapEntries) {
    const loc = entry.loc;
    // Skip homepage, service pages, and location pages (already handled)
    if (loc === homeUrl || serviceUrlSet.has(loc) || locationUrlSet.has(loc)) {
      continue;
    }

    const routePath = loc.replace(BASE_URL, '') || '/';
    const seo = resolveRouteSeo(routePath);

    let h1 = '';
    let intro = '';
    let solutionDetail;
    let industryDetail;
    let courseDetail;
    let articleDetail;
    let projectDetail;

    if (STATIC_PAGE_HEADINGS[routePath]) {
      h1 = STATIC_PAGE_HEADINGS[routePath].h1;
      intro = STATIC_PAGE_HEADINGS[routePath].intro;
    } else if (routePath.startsWith('/solutions/')) {
      const slug = routePath.replace('/solutions/', '');
      const s = solutionsData.find((item) => item.id === slug);
      if (s) {
        h1 = s.title;
        intro = s.summary;
        solutionDetail = s;
      }
    } else if (routePath.startsWith('/industries/')) {
      const slug = routePath.replace('/industries/', '');
      const ind = industriesData.find((item) => item.id === slug);
      if (ind) {
        h1 = `${ind.name} Technology Solutions`;
        intro = ind.summary;
        industryDetail = ind;
      }
    } else if (routePath.startsWith('/training/')) {
      const slug = routePath.replace('/training/', '');
      const c = coursesData.find((item) => item.id === slug);
      if (c) {
        h1 = c.id === 'dotnet-development' ? '.NET Development Training' : `${c.title} Training Course`;
        intro = c.description;
        courseDetail = c;
      }
    } else if (routePath.startsWith('/insights/')) {
      const slug = routePath.replace('/insights/', '');
      const art = insightsData.find((item) => item.slug === slug);
      if (art) {
        h1 = art.title;
        intro = art.excerpt;
        articleDetail = art;
      }
    } else if (routePath.startsWith('/case-studies/')) {
      const slug = routePath.replace('/case-studies/', '');
      const cs = projectsData.find((item) => item.id === slug);
      if (cs) {
        h1 = cs.title;
        intro = cs.tagline;
        projectDetail = cs;
      }
    }

    if (!h1 || !intro || !seo || !seo.title || !seo.description) {
      missingDataRoutes.push(routePath);
    }

    const pageData = {
      routePath,
      canonicalUrl: loc,
      seoTitle: seo.title,
      metaDescription: seo.description,
      ogType: seo.ogType,
      ogImage: seo.ogImage,
      structuredData: seo.structuredData,
      h1: h1 || seo.title,
      intro: intro || seo.description,
      servicesData: routePath === '/services' ? servicesData : undefined,
      solutionsData: routePath === '/solutions' ? solutionsData : undefined,
      industriesData: routePath === '/industries' ? industriesData : undefined,
      coursesData: routePath === '/training' ? coursesData : undefined,
      insightsData: routePath === '/insights' ? insightsData : undefined,
      projectsData: routePath === '/case-studies' || routePath === '/portfolio' ? projectsData : undefined,
      technologyData: routePath === '/technology' ? technologyData : undefined,
      careersData: routePath === '/careers' ? careersData : undefined,
      faqItems: routePath === '/faq' ? FAQ_PAGE_ITEMS : undefined,
      solutionDetail,
      industryDetail,
      courseDetail,
      articleDetail,
      projectDetail,
    };

    // Calculate disk output path: dist/<path-segments>/index.html
    const relSegments = routePath.replace(/^\/+/, '').replace(/\/+$/, '').split('/');
    const outDir = path.join(DIST_DIR, ...relSegments);
    fs.mkdirSync(outDir, { recursive: true });
    const renderedHtml = renderGeneralPageHtml(templateHtml, pageData);
    fs.writeFileSync(path.join(outDir, 'index.html'), renderedHtml, 'utf-8');
    generalPrerenderedCount++;
  }

  // Prerender private /admin page with noindex, nofollow (excluded from sitemap.xml)
  const adminSeo = resolveRouteSeo('/admin');
  const adminPageData = {
    routePath: '/admin',
    canonicalUrl: `${BASE_URL}/admin`,
    seoTitle: adminSeo.title,
    metaDescription: adminSeo.description,
    ogType: 'website',
    ogImage: adminSeo.ogImage,
    structuredData: [],
    h1: 'Admin Console',
    intro: 'Authorized IAMTECHNI administrative access.',
  };
  let adminHtml = renderGeneralPageHtml(templateHtml, adminPageData);
  adminHtml = replaceOrInsertHeadTag(
    adminHtml,
    /<meta\s+name="robots"[\s\S]*?\/>/i,
    '<meta name="robots" content="noindex, nofollow" />'
  );
  const adminDir = path.join(DIST_DIR, 'admin');
  fs.mkdirSync(adminDir, { recursive: true });
  fs.writeFileSync(path.join(adminDir, 'index.html'), adminHtml, 'utf-8');

  // Prerender homepage into dist/index.html with robot-hero.webp preload
  const homePageData = {
    routePath: '/',
    canonicalUrl: `${BASE_URL}/`,
    seoTitle: 'Web Development & AI Company in Pondicherry | IAMTECHNI',
    metaDescription:
      'IAMTECHNI delivers custom web development, e-commerce, mobile apps, enterprise software, AI, Cloud DevOps & digital marketing in Pondicherry & Tamil Nadu.',
    ogType: 'website',
    ogImage: `${BASE_URL}/og-image.png`,
    structuredData: [],
    h1: 'Web Development, Mobile Apps & AI Engineering in Pondicherry',
    intro:
      'IAMTECHNI engineers custom web development, mobile apps, enterprise software, and AI systems in Pondicherry & Tamil Nadu, with live online technical training for engineers and graduates.',
  };
  const homeHtml = renderGeneralPageHtml(templateHtml, homePageData);
  fs.writeFileSync(path.join(DIST_DIR, 'index.html'), homeHtml, 'utf-8');

  // Prerender 404 page into dist/404.html
  const notFoundPageData = {
    canonicalUrl: '',
    seoTitle: '404 Page Not Found | IAMTECHNI',
    metaDescription:
      'The requested page could not be found in the IAMTECHNI directory. Explore our web development, custom software, AI, and digital marketing services.',
    ogType: 'website',
    ogImage: `${BASE_URL}/og-image.png`,
    structuredData: [],
    h1: '404 Page Not Found',
    intro:
      'The requested URL was not found on this server. Explore IAMTECHNI services, training, or contact our engineering team.',
  };
  let notFoundHtml = renderGeneralPageHtml(templateHtml, notFoundPageData);
  notFoundHtml = replaceOrInsertHeadTag(
    notFoundHtml,
    /<meta\s+name="robots"[\s\S]*?\/>/i,
    '<meta name="robots" content="noindex, nofollow" />'
  );
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf-8');

  const totalPrerendered = servicePages.length + locationPages.length + generalPrerenderedCount;

  console.log(
    `[prerender-seo] Prerendered ${servicePages.length} service pages into dist/services/<slug>/index.html.`
  );
  console.log(
    `[prerender-seo] Prerendered ${locationPages.length} location pages into dist/<slug>/index.html.`
  );
  console.log(
    `[prerender-seo] Prerendered ${generalPrerenderedCount} general site pages into dist/<path>/index.html.`
  );
  console.log(
    `[prerender-seo] Total prerendered pages: ${totalPrerendered} (Total with homepage: ${totalPrerendered + 1}).`
  );
  console.log(
    `[prerender-seo] Merged and wrote complete sitemap.xml with ${sitemapCount} URLs to dist/ and public/.`
  );

  if (missingDataRoutes.length > 0) {
    console.warn(`[prerender-seo] Missing data for ${missingDataRoutes.length} routes:`, missingDataRoutes);
  } else {
    console.log('[prerender-seo] All routes resolved data successfully. Zero missing routes.');
  }
}

main().catch((err) => {
  console.error('[prerender-seo] Error in prerender-seo.mjs:', err);
  process.exit(1);
});

