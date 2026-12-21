import React, { useEffect, useState } from 'react';
import {
  PageRoute,
  ServiceItem,
  IndustryItem,
  ArticleItem,
  SolutionItem,
  CourseItem,
} from '../../types';
import { servicesData, getCanonicalServiceSlug } from '../../data/servicesData';
import { getSeoServicePageBySlug } from '../../data/seo-pages';
import { solutionsData } from '../../data/solutionsData';
import { industriesData } from '../../data/industriesData';
import { insightsData } from '../../data/insightsData';
import { projectsData } from '../../data/projectsData';
import { coursesData } from '../../data/coursesData';
import { careersData } from '../../data/careersData';
import { COMPANY_CONTACT } from '../../data/companyInfo';
import {
  PRIMARY_PHONE,
  SECONDARY_PHONE,
  SCHEMA_TELEPHONE,
} from '../../constants/contact';
import type { LocationSeoPageData } from '../../data/location-seo/types';
import { LOCATION_SLUGS } from '../../data/location-seo/location-slugs';

const BASE_URL = COMPANY_CONTACT.website; // https://www.iamtechni.in
const DEFAULT_OG_IMAGE = COMPANY_CONTACT.ogImageUrl; // https://www.iamtechni.in/og-image.png

export const FAQ_PAGE_ITEMS = [
  {
    question: 'What core services does IAMTECHNI provide?',
    answer:
      'IAMTECHNI provides 13 core engineering and digital growth disciplines spanning Website Design and Development, Custom Software Engineering, AI & Machine Learning, E-commerce, Mobile Apps, Cloud & DevOps, Data Analytics, Cybersecurity, UI/UX Design, IT Consulting, Robotics, Technical Training, and Digital Marketing.',
  },
  {
    question: 'Do you build on off-the-shelf templates or create custom codebases?',
    answer:
      'We engineer custom, bespoke codebases written in TypeScript, React, Next.js, Python, and Node.js. This helps avoid licensing lock-in while delivering fast performance and complete intellectual property ownership for your business.',
  },
  {
    question: 'Can you work with our existing development team or legacy codebase?',
    answer:
      'Yes. We regularly augment existing in-house engineering departments, perform incremental legacy refactoring, and build decoupled microservices or modern frontends connected to existing backends.',
  },
  {
    question: 'What does your standard development process look like?',
    answer:
      'We operate across a structured 7-stage delivery lifecycle: 01 Discover (requirements & technical audit), 02 Define (scope & architecture blueprint), 03 Design (responsive wireframes & design systems), 04 Build (modular TypeScript/Python engineering), 05 Validate (automated tests & Core Web Vitals audits), 06 Deploy (planned CI/CD container releases designed to reduce downtime), and 07 Improve (telemetry monitoring & enhancements).',
  },
  {
    question: 'How long does a typical project take to design and launch?',
    answer:
      'Corporate websites and MVPs typically launch in 4 to 8 weeks. Larger enterprise platforms, custom software portals, and complex AI/RAG integrations generally take between 2 to 4 months depending on integration scope.',
  },
  {
    question: 'How do you communicate progress during development?',
    answer:
      'Clients receive dedicated weekly video check-ins, access to real-time staging preview URLs, and shared Slack/Teams channels with lead architects for direct, transparent communication.',
  },
  {
    question: 'Who owns the intellectual property (IP) and source code?',
    answer:
      'You do. Upon project completion and settlement, 100% of the code, documentation, assets, and deployment configurations belong to your company. We never charge ongoing proprietary seat licenses.',
  },
  {
    question: 'What are your contract and payment structures?',
    answer:
      'We offer both milestone-based fixed scope contracts (with clear deliverables) and agile monthly engineering sprints for evolving product requirements. All contracts include upfront transparent pricing with clear billing terms.',
  },
  {
    question: 'How do you protect our proprietary data when building AI solutions?',
    answer:
      'We configure privacy-focused enterprise API controls and deploy private vector enclaves inside isolated cloud VPCs. Your proprietary documents, customer data, and internal SOPs never leak into public foundation models.',
  },
  {
    question: 'Do you provide ongoing maintenance and technical support after launch?',
    answer:
      'Yes. We provide flexible post-launch SLA maintenance agreements covering cloud infrastructure health, dependency updates, security patches, uptime monitoring, and ongoing feature development.',
  },
];

export interface SeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogSiteName: string;
  ogLocale: string;
  twitterCard: 'summary_large_image';
  structuredData: Record<string, unknown>[];
  noIndex?: boolean;
}

const DESCRIPTION_FILLER_SENTENCES = [
  'Enquire.',
  'Call us.',
  'Book now.',
  'Get a quote.',
  'Enquire now.',
  'Contact us today.',
  'Built by IAMTECHNI.',
  'Enquire with IAMTECHNI.',
  'Delivered by IAMTECHNI.',
  'Engineered by IAMTECHNI.',
  'Connect with IAMTECHNI today.',
  'Schedule a consultation today.',
  'Built in Pondicherry & Tamil Nadu.',
  'Delivered across Pondicherry & Tamil Nadu.',
  'Engineer resilient digital platforms with IAMTECHNI.',
];

function splitIntoSentences(text: string): string[] {
  const clean = String(text || '')
    .replace(/Puducherry/gi, 'Pondicherry')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];
  const matches = clean.match(/(?:[^.!?]|[.!?](?!\s|$))+[.!?]+(?=\s|$)/g);
  if (!matches) {
    return [/[.!?]$/.test(clean) ? clean : `${clean}.`];
  }
  const lastMatch = matches[matches.length - 1];
  const lastIdx = clean.lastIndexOf(lastMatch);
  const remainder = clean.slice(lastIdx + lastMatch.length).trim();
  const result = matches.map((s) => s.trim());
  if (remainder) {
    result.push(/[.!?]$/.test(remainder) ? remainder : `${remainder}.`);
  }
  return result;
}

/**
 * Formats any page title to 60 characters or fewer, removing generic suffixes,
 * removing hard-coded counts, using "Pondicherry", and keeping the main keyword first.
 */
export function formatSeoTitle(rawTitle: string): string {
  let t = String(rawTitle || '')
    .replace(/Puducherry/gi, 'Pondicherry')
    .replace(/\s*\(\d+\s+(?:Programs|Openings)\)/gi, '')
    .replace(
      /\s*[—–-]\s*(?:Business Solution|Software Development|Cloud Computing|AI & Data|DevOps & Security|Case Study)/gi,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim();

  if (t.length <= 60) {
    return t;
  }

  const pipeParts = t.split('|').map((s) => s.trim());
  if (pipeParts.length >= 3) {
    const collapsed = `${pipeParts[0]} | IAMTECHNI`;
    if (collapsed.length <= 60) {
      return collapsed;
    }
  }

  const suffix = ' | IAMTECHNI';
  const mainKeyword = pipeParts[0].replace(/\s+\|\s+IAMTECHNI.*$/i, '').trim();
  if (`${mainKeyword}${suffix}`.length <= 60) {
    return `${mainKeyword}${suffix}`;
  }

  const maxMainLen = 60 - suffix.length;
  let shortened = mainKeyword.slice(0, maxMainLen);
  const clauseSep = Math.max(
    shortened.lastIndexOf(':'),
    shortened.lastIndexOf('—'),
    shortened.lastIndexOf('–'),
    shortened.lastIndexOf(',')
  );
  if (clauseSep >= 22) {
    shortened = shortened.slice(0, clauseSep).trim();
  } else {
    const lastSpace = shortened.lastIndexOf(' ');
    if (lastSpace > 15) {
      shortened = shortened.slice(0, lastSpace).trim();
    }
  }
  shortened = shortened.replace(/[,;:\-–—&\s]+$/, '');
  return `${shortened}${suffix}`;
}

/**
 * Formats any page description so that it ends on a full sentence at 150 to 160 characters
 * without mid-sentence hard-cuts or ellipses, and uses "Pondicherry" consistently.
 */
const EXACT_META_DESCRIPTIONS = new Set<string>([
  'IAMTECHNI delivers custom web development, e-commerce, mobile apps, enterprise software, AI, Cloud DevOps & digital marketing in Pondicherry & Tamil Nadu.',
  'Web development services in Pondicherry and Tamil Nadu by IAMTECHNI. Custom React, Next.js and TypeScript websites built to convert visitors into clients.',
  'Full Stack Development training in Pondicherry and Tamil Nadu by IAMTECHNI. Learn front-end and back-end skills through hands-on, instructor-led projects.',
  'Vendor-neutral IT consulting in Pondicherry and Tamil Nadu by IAMTECHNI. Codebase audits, legacy modernization roadmaps and technical due diligence.',
  'UI/UX design services in Pondicherry and Tamil Nadu by IAMTECHNI. User research, interface design, prototyping and design systems for web and mobile.',
  'Technology stack used by IAMTECHNI in Pondicherry and Tamil Nadu: React, Python, FastAPI, LangChain, AWS, Azure, Docker and Kubernetes for modern software.',
  'Contact IAMTECHNI in Pondicherry and Tamil Nadu for software, AI and cloud project enquiries. Share your requirements and our team will reply shortly.',
  'Verify an IAMTECHNI internship or course completion certificate. Enter the certificate ID to confirm it is genuine and was officially issued.',
  '.NET development training in Pondicherry and Tamil Nadu by IAMTECHNI. Master ASP.NET Core Web APIs, Entity Framework Core, DI, and clean architecture.',
  'Web development company in Pondicherry building fast websites and web applications with React, Next.js and TypeScript. Remote delivery with local support.',
  'IAMTECHNI builds fast React and Next.js websites, UPI e-commerce stores, and custom B2B web portals for Madurai businesses with 100% source code ownership.',
  'Replace manual workflows, spreadsheet handoffs and email approval chains with automated web pipelines. IAMTECHNI builds business process automation that scales.',
  'Private, retrieval-augmented AI that lets your team query technical manuals, SOPs and contracts to get grounded answers with source citations from IAMTECHNI.',
  'Unified KPI dashboards engineered by IAMTECHNI: automated extraction pipelines, normalized data warehouses, real-time revenue metrics and daily PDF digests.',
  'E-commerce storefronts built by IAMTECHNI: headless or WooCommerce builds with single-step checkout, UPI and card payments, live stock sync and B2B pricing.',
  'Transition fragile on-premise servers and unmanaged virtual machines into resilient, auto-scaling cloud architectures on AWS and Microsoft Azure.',
  'Incrementally decompose brittle legacy monoliths into modern TypeScript and React applications with minimal operational disruption. IAMTECHNI modernization team.',
  'Advanced technical SEO foundations, conversion rate optimization, and high-intent content funnels that generate qualified commercial inquiries.',
  'Unify isolated enterprise ERPs, CRMs, payment gateways, and custom databases into a synchronized, secure event-driven business ecosystem.',
  'Structured digital platforms for syllabus delivery, student coding lab submissions, and standardized mentor code review scoring systems.',
  'Discover how hybrid lexical ranking, contextual chunking, and strict citation reranking produce reliable, production-ready enterprise AI assistants.',
  'A systematic review of FinOps engineering practices, right-sizing compute instances, and automated lifecycle rules that reduce waste.',
  'Why corporate websites suffer layout shifts and slow interaction response, and how clean components and asset optimization improve site speed and Web Vitals.',
  'Case study: Next.js headless commerce platform with Redis inventory sync, tiered B2B pricing, and Stripe or Razorpay checkout engineered by IAMTECHNI.',
  'Case study: a Retrieval-Augmented Generation platform delivering grounded answers from technical manuals and SOPs, with direct source citations, by IAMTECHNI.',
  'Healthcare scheduling portal case study by IAMTECHNI: online appointment booking, staff calendars and SMS reminders for clinics and diagnostic centres.',
  'FinOps cloud dashboard case study by IAMTECHNI: cloud cost and health telemetry in one view, helping engineering and finance teams review spend and reliability.',
  'Manufacturing telemetry case study by IAMTECHNI: React, Node.js WebSockets and PostgreSQL tracking batch cycles, scrap rates and live OEE every 30 seconds.',
  'Case study: Next.js educational portal for structured syllabus delivery, coding lab submissions, mentor rubrics, and verifiable certificates by IAMTECHNI.',
  'Education technology solutions by IAMTECHNI: custom LMS portals, interactive digital curricula, student project tracking and verifiable digital certificates.',
  'Modern digital storefronts, B2B wholesale portals, and real-time inventory synchronization engineered for retail brands and distributors.',
  'Secure, privacy-conscious patient scheduling and clinic administration portals with role-based staff access and WCAG 2.2 AA interfaces.',
  'Secure client document portals, workflow automation tools, and private knowledge management systems designed for legal and consulting firms.',
  'Real-time factory floor production dashboards, OEE tracking, and preventive maintenance work-order portals built for industrial facilities by IAMTECHNI.',
  'Rapid MVP development, clean TypeScript architecture, and pragmatic technical advisory guiding ambitious ventures from concept to scale.',
  'Business process automation, custom internal operations dashboards, and technical search engine optimization for established enterprises.',
  'Practical cloud cost optimization for growing businesses: rightsizing, reserved capacity, tagging and monitoring. Practical insights by IAMTECHNI engineers.',
  'Explore 13 live online IT training courses by IAMTECHNI, from Full Stack, Python and .NET to AWS, Azure, AI, DevOps and Cybersecurity, with hands-on projects.',
  'Read 6 IAMTECHNI case studies covering headless commerce, enterprise AI assistants, cloud cost dashboards, healthcare scheduling, IoT tracking and EdTech.',
  'Explore the production technologies powering IAMTECHNI solutions: React, Next.js, TypeScript, Python, FastAPI, LangChain, AWS, Azure, Docker, and Kubernetes.',
  'Read IAMTECHNI engineering articles on enterprise RAG architecture, cloud FinOps cost optimization, Core Web Vitals performance and modern software engineering.',
  'IAMTECHNI is based in Puducherry and serves Chennai, Coimbatore, Madurai, Trichy, Salem, Erode, Vellore, Cuddalore and Villupuram with software and training.',
  'Verify an IAMTECHNI internship or training certificate. Enter the credential ID or QR code to confirm it is genuine and officially issued by IAMTECHNI.',
  'Contact IAMTECHNI in Pondicherry. Call +91 93859 48951 or +91 74181 20053, or email info@iamtechni.in to discuss software, AI, or cloud projects today.',
  'Schedule a 1-on-1 technical discovery session with IAMTECHNI architects for software, AI, and cloud projects. Call +91 93859 48951 or email info@iamtechni.in.',
  'Read how IAMTECHNI collects, protects and processes inquiry data, cookies and security safeguards, and how we keep enterprise client information confidential.',
  'Build high-converting online stores with IAMTECHNI. Custom B2B and D2C storefronts, secure payment gateways, UPI and Razorpay support, and live inventory sync.',
  'Custom iOS, Android and cross-platform mobile app development by IAMTECHNI, with React Native apps, offline-first architecture and installable web apps (PWAs).',
  'Deploy practical enterprise AI with IAMTECHNI: private RAG knowledge assistants, document intelligence and LLM workflow automation that keeps your data secure.',
  'Grow qualified inbound leads with IAMTECHNI digital marketing and technical SEO: Core Web Vitals, schema markup, conversion optimization and GA4 reporting.',
  'Human-centered UI/UX design services by IAMTECHNI: user research, interactive Figma prototypes, WCAG 2.2 AA accessible interfaces and scalable design systems.',
  'Strategic IT consulting by IAMTECHNI: vendor-neutral codebase audits, modernization roadmaps, build-versus-buy analysis and engineering governance for teams.',
  'Robotics software by IAMTECHNI: ROS2 middleware bridges, edge computer vision, WebRTC teleoperation and IoT telemetry dashboards for industrial fleets.',
  'Fast web development for Coimbatore businesses by IAMTECHNI. React and Next.js websites, B2B product catalogs and RFQ workflows for industrial manufacturers.',
  'Case study: a secure, accessible web portal coordinating doctor appointments, clinic room availability and automated SMS reminders, built by IAMTECHNI.',
  'Case study: a unified operational dashboard aggregating multi-cloud resource spend, idle instances and deployment health, built by IAMTECHNI for FinOps teams.',
  'Live online Generative AI training from IAMTECHNI in Pondicherry: large language models, prompt engineering, RAG, vector databases and LangChain app projects.',
  'Live online DevOps training for Chennai engineers by IAMTECHNI: Docker, Kubernetes, CI/CD pipelines with GitHub Actions, Linux and Infrastructure as Code.',
  'Performance-driven digital marketing in Coimbatore from IAMTECHNI: Google Ads, LinkedIn and Meta campaigns, landing pages and GA4 tracking for B2B firms.',
  'Learn Advanced Python with IAMTECHNI: OOP design patterns, automated scripting, FastAPI backend APIs, web scraping and pytest unit testing, live online.',
  'Learn Amazon Web Services (AWS) with IAMTECHNI: EC2 compute, S3 storage, RDS databases, VPC networking, IAM security and Lambda serverless labs, live online.',
  'Master Microsoft Azure with IAMTECHNI: Azure Virtual Machines, App Service, Azure SQL, Microsoft Entra ID, RBAC security and ARM/Bicep templates, live online.',
  'Learn DevOps Engineering with IAMTECHNI: Docker containers, Kubernetes orchestration, GitHub Actions CI/CD pipelines, Git workflows and Linux automation labs.',
  'Learn Digital Marketing with IAMTECHNI: technical and on-page SEO audits, content strategy, paid search campaigns, social media and GA4 analytics, live online.',
  'Master Generative AI with IAMTECHNI: transformer LLMs, prompt engineering, Retrieval-Augmented Generation (RAG), vector databases and LangChain, taught live.',
  'Learn C, C++, Core Java, JavaScript and TypeScript with IAMTECHNI: memory models, OOP, data structures, algorithms and coding labs in live online sessions.',
  'Learn Artificial Intelligence with IAMTECHNI: search algorithms, heuristics, NLP text processing, classification pipelines and neural networks, live online.',
  'Learn Cybersecurity with IAMTECHNI: CIA triad, firewalls, TLS encryption, OWASP Top 10 vulnerabilities, Wireshark packet analysis and incident response labs.',
  'Cloud architecture, Docker and Kubernetes, and CI/CD DevOps services in Pondicherry and Tamil Nadu by IAMTECHNI. AWS and Azure with automated delivery.',
]);

export function formatMetaDescription(primaryText: string, extraContext?: string): string {
  if (!extraContext && EXACT_META_DESCRIPTIONS.has(primaryText)) {
    return primaryText;
  }
  const raw = extraContext ? `${primaryText} ${extraContext}` : primaryText;
  const sentences = splitIntoSentences(raw);
  let accumulated = '';

  for (const sentence of sentences) {
    const candidate = accumulated ? `${accumulated} ${sentence}` : sentence;
    if (candidate.length <= 160) {
      accumulated = candidate;
    } else if (!accumulated) {
      // Single sentence longer than 160 chars: shorten cleanly at a natural clause boundary and end with a full period
      const clauseWindow = sentence.slice(0, 159);
      const sepIndex = Math.max(
        clauseWindow.lastIndexOf(','),
        clauseWindow.lastIndexOf(';'),
        clauseWindow.lastIndexOf(' and '),
        clauseWindow.lastIndexOf(' with ')
      );
      if (sepIndex >= 110) {
        accumulated = `${clauseWindow.slice(0, sepIndex).replace(/[,;:\s]+$/, '')}.`;
      } else {
        const lastSpace = clauseWindow.lastIndexOf(' ');
        accumulated = `${clauseWindow.slice(0, lastSpace).replace(/[,;:\s]+$/, '')}.`;
      }
      break;
    } else {
      break;
    }
  }

  if (accumulated.length >= 150 && accumulated.length <= 160) {
    return accumulated;
  }

  for (const filler of DESCRIPTION_FILLER_SENTENCES) {
    const candidate = `${accumulated} ${filler}`;
    if (candidate.length >= 150 && candidate.length <= 160) {
      return candidate;
    }
  }

  for (const filler1 of DESCRIPTION_FILLER_SENTENCES) {
    for (const filler2 of DESCRIPTION_FILLER_SENTENCES) {
      const candidate = `${accumulated} ${filler1} ${filler2}`;
      if (candidate.length >= 150 && candidate.length <= 160) {
        return candidate;
      }
    }
  }

  return accumulated;
}

export function resolveOgImageUrl(item?: unknown): string {
  if (item && typeof item === 'object') {
    const record = item as Record<string, unknown>;
    const candidate = record.ogImage || record.image || record.coverImage || record.thumbnailUrl;
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      const trimmed = candidate.trim();
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        return trimmed;
      }
      if (trimmed.startsWith('/')) {
        return `${BASE_URL}${trimmed}`;
      }
      return `${BASE_URL}/${trimmed}`;
    }
  }
  return DEFAULT_OG_IMAGE;
}

function findServiceBySlug(slug: string): ServiceItem | undefined {
  const canonicalSlug = getCanonicalServiceSlug(slug);
  return servicesData.find((s) => s.slug === canonicalSlug || s.id === canonicalSlug);
}

function buildBreadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => {
      const cleanItemPath = item.path === '/' ? '/' : item.path.replace(/\/+$/, '');
      return {
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        item: `${BASE_URL}${cleanItemPath}`,
      };
    }),
  };
}

function buildUniqueAreaServed(city?: string, region?: string, state?: string) {
  const candidates: { '@type': string; name: string }[] = [];
  const normalizeAreaName = (val?: string) =>
    String(val || '')
      .trim()
      .replace(/\bPuducherry\b/gi, 'Pondicherry');

  const cityNorm = normalizeAreaName(city);
  const regionNorm = normalizeAreaName(region);
  const stateNorm = normalizeAreaName(state);

  if (cityNorm) candidates.push({ '@type': 'City', name: cityNorm });
  if (regionNorm) candidates.push({ '@type': 'AdministrativeArea', name: regionNorm });
  if (stateNorm) candidates.push({ '@type': 'AdministrativeArea', name: stateNorm });
  candidates.push({ '@type': 'Country', name: 'India' });

  const seen = new Set<string>();
  return candidates.filter((entry) => {
    const key = entry.name.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function resolveRouteSeo(
  route: PageRoute,
  locationPage?: LocationSeoPageData
): SeoMetadata {
  const cleanPath = route === '/' ? '/' : route.replace(/\/+$/, '');
  const canonicalUrl = `${BASE_URL}${cleanPath}`;
  const structuredData: Record<string, unknown>[] = [];
  const baseMeta = {
    ogSiteName: 'IAMTECHNI',
    ogLocale: 'en_IN',
    twitterCard: 'summary_large_image' as const,
  };

  // 1. Home Page (/) — Synchronized with root index.html (<= 60 chars, 150-160 char full sentence)
  if (cleanPath === '/') {
    return {
      ...baseMeta,
      title: formatSeoTitle('Web Development & AI Company in Pondicherry | IAMTECHNI'),
      description: formatMetaDescription(
        'IAMTECHNI delivers custom web development, e-commerce, mobile apps, enterprise software, AI, Cloud DevOps & digital marketing in Pondicherry & Tamil Nadu.'
      ),
      canonicalUrl: 'https://www.iamtechni.in/',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData: [],
    };
  }

  // 1b. Location-Based SEO Landing Pages (/:location-slug)
  if (locationPage) {
    const locCanonical = `${BASE_URL}/${locationPage.slug}`;
    const formattedDesc = formatMetaDescription(locationPage.metaDescription);
    const breadcrumbCategoryPath =
      locationPage.category === 'Training' ? '/training' : '/services';
    const breadcrumbCategoryName =
      locationPage.category === 'Training' ? 'Training & Courses' : 'Services';

    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: breadcrumbCategoryName, path: breadcrumbCategoryPath },
        { name: locationPage.h1, path: `/${locationPage.slug}` },
      ])
    );

    if (locationPage.schemaType === 'Course') {
      structuredData.push({
        '@type': 'Course',
        '@id': `${locCanonical}#course`,
        name: locationPage.h1,
        description: formattedDesc,
        url: locCanonical,
        provider: {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: COMPANY_CONTACT.name,
          telephone: SCHEMA_TELEPHONE,
          email: COMPANY_CONTACT.email,
          url: `${BASE_URL}/`,
        },
        hasCourseInstance: {
          '@type': 'CourseInstance',
          courseMode: ['online'],
          courseWorkload: locationPage.courseDetails?.duration || '8–10 Weeks',
        },
      });
    } else {
      structuredData.push({
        '@type': 'Service',
        '@id': `${locCanonical}#service`,
        name: locationPage.h1,
        serviceType: locationPage.h1,
        description: formattedDesc,
        url: locCanonical,
        provider: {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: COMPANY_CONTACT.name,
          telephone: SCHEMA_TELEPHONE,
          email: COMPANY_CONTACT.email,
          url: `${BASE_URL}/`,
        },
        areaServed: buildUniqueAreaServed(
          locationPage.targetLocation.city,
          locationPage.targetLocation.region,
          locationPage.targetLocation.state
        ),
      });
    }

    if (locationPage.faqs && locationPage.faqs.length > 0) {
      structuredData.push({
        '@type': 'FAQPage',
        mainEntity: locationPage.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    return {
      ...baseMeta,
      title: formatSeoTitle(locationPage.seoTitle),
      description: formattedDesc,
      canonicalUrl: locCanonical,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 2. Individual Service Detail Page (/services/:slug)
  if (cleanPath.startsWith('/services/')) {
    const slug = cleanPath.replace('/services/', '');
    const seoPage = getSeoServicePageBySlug(slug);
    const service = findServiceBySlug(slug);
    if (seoPage || service) {
      const canonicalSlug = seoPage?.slug || service?.slug || service?.id || slug;
      const serviceCanonicalPath = `/services/${canonicalSlug}`;
      const serviceCanonicalUrl = `${BASE_URL}${serviceCanonicalPath}`;
      const pageTitle = seoPage?.h1 || service?.title || canonicalSlug;
      const pageFaqs = seoPage?.faqs || service?.faqs || [];
      const formattedDesc = formatMetaDescription(
        seoPage?.metaDescription || `${pageTitle}: ${service?.summary || ''}`
      );

      structuredData.push(
        buildBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Services', path: '/services' },
          { name: pageTitle, path: serviceCanonicalPath },
        ])
      );

      structuredData.push({
        '@context': 'https://schema.org',
        '@type': 'Service',
        '@id': `${serviceCanonicalUrl}#service`,
        name: pageTitle,
        serviceType: service?.category || pageTitle,
        description: formattedDesc,
        url: serviceCanonicalUrl,
        provider: {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: COMPANY_CONTACT.name,
          telephone: SCHEMA_TELEPHONE,
          email: COMPANY_CONTACT.email,
          url: `${BASE_URL}/`,
        },
        areaServed: [
          { '@type': 'AdministrativeArea', name: 'Pondicherry' },
          { '@type': 'AdministrativeArea', name: 'Tamil Nadu' },
          { '@type': 'Country', name: 'India' },
        ],
      });

      if (pageFaqs.length > 0) {
        structuredData.push({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: pageFaqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        });
      }

      return {
        ...baseMeta,
        title: formatSeoTitle(seoPage?.seoTitle || `${pageTitle} Services | IAMTECHNI`),
        description: formattedDesc,
        canonicalUrl: serviceCanonicalUrl,
        ogType: 'website',
        ogImage: resolveOgImageUrl(service),
        structuredData,
      };
    }
  }

  // 3. Services Directory (/services)
  if (cleanPath === '/services') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Services Directory', path: '/services' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Engineering Services — Web, AI & Cloud | IAMTECHNI'),
      description: formatMetaDescription(
        'Explore IAMTECHNI engineering services across Web Development, AI & Machine Learning, Custom Software, Cloud & DevOps, and Technical SEO in Pondicherry.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 4. Individual Solution Page (/solutions/:slug)
  if (cleanPath.startsWith('/solutions/')) {
    const slug = cleanPath.replace('/solutions/', '');
    const solution: SolutionItem | undefined = solutionsData.find((s) => s.id === slug);
    if (solution) {
      const solutionSeoTitles: Record<string, string> = {
        'business-process-automation': 'Business Process Automation Solutions | IAMTECHNI',
        'ai-document-search': 'AI Knowledge & Document Search Solutions | IAMTECHNI',
        'custom-business-dashboards': 'Custom Business & Operational Dashboards | IAMTECHNI',
        'digital-commerce-engines': 'E-commerce & Digital Commerce Modernization | IAMTECHNI',
        'cloud-infrastructure-modernization': 'Cloud Modernization & Migration Solutions | IAMTECHNI',
        'application-modernization': 'Application Modernization & Refactoring | IAMTECHNI',
        'lead-generation-growth': 'Lead Generation & Digital Growth Solutions | IAMTECHNI',
        'system-integration-middleware': 'System Integration & Enterprise Middleware | IAMTECHNI',
        'learning-training-platforms': 'Learning & Technical Training Platforms | IAMTECHNI',
      };
      const solutionMetaDescriptionOverrides: Record<string, string> = {
        'business-process-automation':
          'Replace manual workflows, spreadsheet handoffs and email approval chains with automated web pipelines. IAMTECHNI builds business process automation that scales.',
        'ai-document-search':
          'Private, retrieval-augmented AI that lets your team query technical manuals, SOPs and contracts to get grounded answers with source citations from IAMTECHNI.',
        'custom-business-dashboards':
          'Unified KPI dashboards engineered by IAMTECHNI: automated extraction pipelines, normalized data warehouses, real-time revenue metrics and daily PDF digests.',
        'digital-commerce-engines':
          'E-commerce storefronts built by IAMTECHNI: headless or WooCommerce builds with single-step checkout, UPI and card payments, live stock sync and B2B pricing.',
        'cloud-infrastructure-modernization':
          'Move fragile on-premise servers and unmanaged VMs to resilient, auto-scaling cloud architectures on AWS and Azure with IAMTECHNI cloud migration engineers.',
        'application-modernization':
          'Decompose brittle legacy monoliths into modern TypeScript and React applications with minimal operational disruption. IAMTECHNI application modernization team.',
        'lead-generation-growth':
          'Generate qualified commercial inquiries with technical SEO foundations, conversion rate optimization and high-intent content funnels built by IAMTECHNI.',
        'system-integration-middleware':
          'Unify isolated ERPs, CRMs, payment gateways and custom databases into a synchronized, event-driven ecosystem with IAMTECHNI system integration services.',
        'learning-training-platforms':
          'Build structured digital learning platforms for syllabus delivery, student lab submissions and standardized mentor code reviews with IAMTECHNI engineers.',
      };
      const resolvedSolutionDescription =
        solutionMetaDescriptionOverrides[slug] ??
        formatMetaDescription(solution.summary);

      structuredData.push(
        buildBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Solutions', path: '/solutions' },
          { name: solution.title, path: cleanPath },
        ])
      );
      structuredData.push({
        '@context': 'https://schema.org',
        '@type': 'Service',
        '@id': `${canonicalUrl}#solution`,
        name: solution.title,
        serviceType: `${solution.category} Solution`,
        description: solution.summary,
        url: canonicalUrl,
        provider: {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: COMPANY_CONTACT.name,
        },
      });
      return {
        ...baseMeta,
        title: formatSeoTitle(solutionSeoTitles[slug] || `${solution.title} | IAMTECHNI`),
        description: resolvedSolutionDescription,
        canonicalUrl,
        ogType: 'website',
        ogImage: resolveOgImageUrl(solution),
        structuredData,
      };
    }
  }

  // 5. Solutions Directory (/solutions)
  if (cleanPath === '/solutions') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Solutions', path: '/solutions' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Enterprise Digital Solutions & Automation | IAMTECHNI'),
      description: formatMetaDescription(
        'End-to-end business solutions including AI document intelligence, workflow automation, cloud infrastructure modernization, and KPI dashboards by IAMTECHNI.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 6. Individual Industry Detail Page (/industries/:slug)
  if (cleanPath.startsWith('/industries/')) {
    const slug = cleanPath.replace('/industries/', '');
    const industry: IndustryItem | undefined = industriesData.find((i) => i.id === slug);
    if (industry) {
      const industrySeoTitles: Record<string, string> = {
        'education-training': 'Education & Training Technology Solutions | IAMTECHNI',
        'retail-ecommerce': 'Retail & E-commerce Technology Solutions | IAMTECHNI',
        'healthcare-administration': 'Healthcare Administration Technology Solutions | IAMTECHNI',
        'professional-services': 'Professional Services Technology Solutions | IAMTECHNI',
        'manufacturing-operations': 'Manufacturing & Operations Software Solutions | IAMTECHNI',
        'startups-emerging': 'Startups & Emerging Businesses Tech Solutions | IAMTECHNI',
        'smes': 'SME Technology Solutions & Business Automation | IAMTECHNI',
      };
      const industryMetaDescriptionOverrides: Record<string, string> = {
        'education-training':
          'Education technology solutions by IAMTECHNI: custom LMS portals, interactive digital curricula, student project tracking and verifiable digital certificates.',
        'retail-ecommerce':
          'Enable brands and wholesalers to modernize storefronts, streamline order fulfillment and unify catalog inventory with IAMTECHNI retail technology solutions.',
        'healthcare-administration':
          'Build clear, privacy-conscious administrative software for clinics, diagnostic centers and medical practitioners with IAMTECHNI custom healthcare solutions.',
        'professional-services':
          'Empower legal, accounting, consulting and architecture firms with secure client portals and knowledge management systems custom-built by IAMTECHNI engineers.',
        'manufacturing-operations':
          'Real-time factory floor production dashboards, OEE tracking, and preventive maintenance work-order portals built for industrial facilities by IAMTECHNI.',
        'startups-emerging':
          'Guide early-stage and high-growth ventures to architect, validate and launch scalable digital products rapidly with IAMTECHNI full-stack engineering teams.',
        'smes':
          'Deliver modern digital infrastructure, business automation and growth engineering to established mid-market businesses and SMEs with IAMTECHNI engineers.',
      };
      const resolvedIndustryDescription =
        industryMetaDescriptionOverrides[slug] ??
        formatMetaDescription(industry.summary);

      structuredData.push(
        buildBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Industries', path: '/industries' },
          { name: industry.name, path: cleanPath },
        ])
      );
      return {
        ...baseMeta,
        title: formatSeoTitle(industrySeoTitles[slug] || `${industry.name} Technology Solutions | IAMTECHNI`),
        description: resolvedIndustryDescription,
        canonicalUrl,
        ogType: 'website',
        ogImage: resolveOgImageUrl(industry),
        structuredData,
      };
    }
  }

  // 7. Industries Directory (/industries)
  if (cleanPath === '/industries') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Industries', path: '/industries' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Industry Technology Solutions & Practices | IAMTECHNI'),
      description: formatMetaDescription(
        'Tailored digital platforms, workflow automation, and cloud engineering for education, retail, healthcare, manufacturing, startups, and SMEs by IAMTECHNI.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 8. Individual Training Course Page (/training/:slug)
  if (cleanPath.startsWith('/training/')) {
    const slug = cleanPath.replace('/training/', '');
    const course: CourseItem | undefined = coursesData.find((c) => c.id === slug);
    if (course) {
      structuredData.push(
        buildBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Technical Training', path: '/training' },
          { name: course.title, path: cleanPath },
        ])
      );
      structuredData.push({
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: course.title,
        description: course.description,
        url: canonicalUrl,
        provider: {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: COMPANY_CONTACT.name,
          sameAs: `${BASE_URL}/`,
        },
        hasCourseInstance: {
          '@type': 'CourseInstance',
          courseMode: ['online', 'onsite'],
          location: {
            '@type': 'Place',
            name: 'Pondicherry & Tamil Nadu (Live Online & Classroom)',
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Pondicherry',
              addressRegion: 'Puducherry',
              addressCountry: 'IN',
            },
          },
        },
      });
      const courseMetaDescriptionOverrides: Record<string, string> = {
        'full-stack-development':
          'Full Stack Development training in Pondicherry and Tamil Nadu by IAMTECHNI. Learn front-end and back-end skills through hands-on, instructor-led projects.',
        'advanced-python':
          'Learn Advanced Python with IAMTECHNI: OOP design patterns, automated scripting, FastAPI backend APIs, web scraping and pytest unit testing, live online.',
        'dotnet-development':
          'Learn .NET development with IAMTECHNI: C#, ASP.NET Core Web APIs, Entity Framework Core, dependency injection and clean architecture, taught live online.',
        'programming-languages':
          'Learn C, C++, Core Java, JavaScript and TypeScript with IAMTECHNI: memory models, OOP, data structures, algorithms and coding labs in live online sessions.',
        'aws':
          'Learn Amazon Web Services (AWS) with IAMTECHNI: EC2 compute, S3 storage, RDS databases, VPC networking, IAM security and Lambda serverless labs, live online.',
        'azure':
          'Master Microsoft Azure with IAMTECHNI: Azure Virtual Machines, App Service, Azure SQL, Microsoft Entra ID, RBAC security and ARM/Bicep templates, live online.',
        'cloud-computing':
          'Learn cloud computing fundamentals, service models and architecture principles across AWS, Azure and Google Cloud in live online IAMTECHNI training courses.',
        'artificial-intelligence':
          'Learn Artificial Intelligence with IAMTECHNI: search algorithms, heuristics, NLP text processing, classification pipelines and neural networks, live online.',
        'machine-learning':
          'Learn machine learning with IAMTECHNI: supervised and unsupervised algorithms using Python, NumPy, Pandas, Scikit-Learn and Matplotlib on real datasets.',
        'generative-ai':
          'Master Generative AI with IAMTECHNI: transformer LLMs, prompt engineering, Retrieval-Augmented Generation (RAG), vector databases and LangChain, taught live.',
        'devops-engineering':
          'Learn DevOps Engineering with IAMTECHNI: Docker containers, Kubernetes orchestration, GitHub Actions CI/CD pipelines, Git workflows and Linux automation labs.',
        'cybersecurity':
          'Learn Cybersecurity with IAMTECHNI: CIA triad, firewalls, TLS encryption, OWASP Top 10 vulnerabilities, Wireshark packet analysis and incident response labs.',
        'digital-marketing':
          'Learn Digital Marketing with IAMTECHNI: technical and on-page SEO audits, content strategy, paid search campaigns, social media and GA4 analytics, live online.',
      };
      const courseSeoTitle = formatSeoTitle(`${course.title} Training Course | IAMTECHNI`);
      return {
        ...baseMeta,
        title: courseSeoTitle,
        description:
          courseMetaDescriptionOverrides[slug] ??
          formatMetaDescription(`${course.title} Training: ${course.description}`),
        canonicalUrl,
        ogType: 'website',
        ogImage: resolveOgImageUrl(course),
        structuredData,
      };
    }
  }

  // 9. Training Directory (/training, /courses)
  if (cleanPath === '/training' || cleanPath === '/courses') {
    const trainingCanonical = `${BASE_URL}/training`;
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Technical Training', path: '/training' },
      ])
    );
    structuredData.push({
      '@type': 'ItemList',
      name: 'IAMTECHNI Technical Training Programs',
      itemListElement: coursesData.map((course, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: course.title,
        url: `${BASE_URL}/training/${course.id}`,
      })),
    });
    for (const course of coursesData) {
      structuredData.push({
        '@type': 'Course',
        '@id': `${BASE_URL}/training/${course.id}#course`,
        name: course.title,
        description: course.description,
        url: `${BASE_URL}/training/${course.id}`,
        provider: {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: COMPANY_CONTACT.name,
          url: `${BASE_URL}/`,
        },
      });
    }
    return {
      ...baseMeta,
      title: formatSeoTitle('IT Training Courses — Full Stack, AI & Cloud | IAMTECHNI'),
      description: formatMetaDescription(
        'Explore 13 live online IT training courses by IAMTECHNI, from Full Stack, Python and .NET to AWS, Azure, AI, DevOps and Cybersecurity, with hands-on projects.'
      ),
      canonicalUrl: trainingCanonical,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 9b. Internship Application Pages (/internship/student, /internship/professional)
  if (cleanPath === '/internship/student') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Technical Training', path: '/training' },
        { name: 'Student Internship', path: '/internship/student' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Student Internship Application | IAMTECHNI'),
      description: formatMetaDescription(
        'Apply for the IAMTECHNI Student Internship program for college students seeking hands-on software, AI, and cloud project experience.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  if (cleanPath === '/internship/professional') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Technical Training', path: '/training' },
        { name: 'Professional Internship', path: '/internship/professional' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Professional Internship Application | IAMTECHNI'),
      description: formatMetaDescription(
        'Apply for the IAMTECHNI Professional Internship program for graduates and working professionals building practical engineering and industry skills.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 10. Individual Insight Article Page (/insights/:slug)
  if (cleanPath.startsWith('/insights/')) {
    const slug = cleanPath.replace('/insights/', '');
    const article: ArticleItem | undefined = insightsData.find((a) => a.slug === slug);
    if (article) {
      const insightSeoTitles: Record<string, string> = {
        'modern-rag-architecture': 'Architecting Enterprise RAG Systems | IAMTECHNI',
        'cloud-cost-optimization': 'Practical FinOps: Disciplines to Reduce Cloud Waste | IAMTECHNI',
        'web-performance-core-vitals': 'Fast Web Performance & Core Web Vitals | IAMTECHNI',
      };
      const insightMetaDescriptionOverrides: Record<string, string> = {
        'modern-rag-architecture':
          'Naive vector search often fails on enterprise queries. See how hybrid lexical ranking, contextual chunking and citation reranking build reliable AI assistants.',
        'cloud-cost-optimization':
          'Cloud bills grow silently through over-provisioned instances, orphaned volumes and unindexed database queries. Learn FinOps disciplines that reduce waste.',
        'web-performance-core-vitals':
          'Why corporate websites suffer layout shifts and slow interaction response, and how clean components and asset optimization improve site speed and Web Vitals.',
      };
      structuredData.push(
        buildBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Insights', path: '/insights' },
          { name: article.title, path: cleanPath },
        ])
      );
      const parsedPublishedDate = article.publishedDate
        ? new Date(article.publishedDate)
        : null;
      const isoPublishedDate =
        parsedPublishedDate && !Number.isNaN(parsedPublishedDate.getTime())
          ? parsedPublishedDate.toISOString().split('T')[0]
          : undefined;
      structuredData.push({
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: article.title,
        description: article.excerpt,
        url: canonicalUrl,
        image: resolveOgImageUrl(article),
        ...(isoPublishedDate
          ? { datePublished: isoPublishedDate, dateModified: isoPublishedDate }
          : {}),
        author: {
          '@type': 'Organization',
          name: article.author.name,
        },
        publisher: {
          '@id': `${BASE_URL}/#organization`,
        },
        mainEntityOfPage: canonicalUrl,
      });
      return {
        ...baseMeta,
        title: formatSeoTitle(insightSeoTitles[slug] || `${article.title} | IAMTECHNI`),
        description: insightMetaDescriptionOverrides[slug] ?? formatMetaDescription(article.excerpt),
        canonicalUrl,
        ogType: 'article',
        ogImage: resolveOgImageUrl(article),
        structuredData,
      };
    }
  }

  // 11. Insights Directory (/insights)
  if (cleanPath === '/insights') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Insights & Research', path: '/insights' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Engineering Insights: AI, Cloud & Web Speed | IAMTECHNI'),
      description: formatMetaDescription(
        'Read IAMTECHNI engineering articles on enterprise RAG architecture, cloud FinOps cost optimization, Core Web Vitals performance and modern software engineering.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 12. Case Study / Project Detail (/case-studies/:slug)
  if (cleanPath.startsWith('/case-studies/')) {
    const slug = cleanPath.replace('/case-studies/', '');
    const project = projectsData.find((p) => p.id === slug);
    if (project) {
      const caseStudySeoTitles: Record<string, string> = {
        'omnichannel-retail-engine': 'Omnichannel Retail & B2B Commerce Platform | IAMTECHNI',
        'enterprise-rag-assistant': 'Enterprise Technical Knowledge & SOP Assistant | IAMTECHNI',
        'healthcare-scheduling-portal': 'Patient Scheduling & Clinical Operations Portal | IAMTECHNI',
        'finops-cloud-dashboard': 'Multi-Cloud Cost & Health Telemetry Dashboard | IAMTECHNI',
        'manufacturing-iot-tracker': 'Manufacturing Line Telemetry & Quality Tracker | IAMTECHNI',
        'edtech-learning-platform': 'EdTech Curriculum & Lab Management Platform | IAMTECHNI',
      };
      const caseStudyMetaDescriptionOverrides: Record<string, string> = {
        'omnichannel-retail-engine':
          'Case study: Next.js headless commerce platform with Redis inventory sync, tiered B2B pricing, and Stripe or Razorpay checkout engineered by IAMTECHNI.',
        'enterprise-rag-assistant':
          'Case study: a Retrieval-Augmented Generation platform delivering grounded answers from technical manuals and SOPs, with direct source citations, by IAMTECHNI.',
        'healthcare-scheduling-portal':
          'Case study: a secure, accessible web portal coordinating doctor appointments, clinic room availability and automated SMS reminders, built by IAMTECHNI.',
        'finops-cloud-dashboard':
          'Case study: a unified operational dashboard aggregating multi-cloud resource spend, idle instances and deployment health, built by IAMTECHNI for FinOps teams.',
        'manufacturing-iot-tracker':
          'Manufacturing telemetry case study by IAMTECHNI: React, Node.js WebSockets and PostgreSQL tracking batch cycles, scrap rates and live OEE every 30 seconds.',
        'edtech-learning-platform':
          'Case study: Next.js educational portal for structured syllabus delivery, coding lab submissions, mentor rubrics, and verifiable certificates by IAMTECHNI.',
      };
      structuredData.push(
        buildBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Case Studies', path: '/case-studies' },
          { name: project.title, path: cleanPath },
        ])
      );
      return {
        ...baseMeta,
        title: formatSeoTitle(caseStudySeoTitles[slug] || `${project.title} | IAMTECHNI`),
        description:
          caseStudyMetaDescriptionOverrides[slug] ??
          formatMetaDescription(`${project.title}: ${project.tagline}`),
        canonicalUrl,
        ogType: 'website',
        ogImage: resolveOgImageUrl(project),
        structuredData,
      };
    }
  }

  // 13. Case Studies Directory (/case-studies)
  if (cleanPath === '/case-studies') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Case Studies', path: '/case-studies' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Engineering Case Studies & Architectures | IAMTECHNI'),
      description: formatMetaDescription(
        'Read 6 IAMTECHNI case studies covering headless commerce, enterprise AI assistants, cloud cost dashboards, healthcare scheduling, IoT tracking and EdTech.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 14. Portfolio (/portfolio)
  if (cleanPath === '/portfolio') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Portfolio', path: '/portfolio' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Portfolio & Engineered Digital Products | IAMTECHNI'),
      description: formatMetaDescription(
        `Review ${projectsData.length} production architectures and software solutions delivered by IAMTECHNI across AI, e-commerce, cloud, and enterprise portals.`
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 15. Technology Stack (/technology)
  if (cleanPath === '/technology') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Technology Stack', path: '/technology' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Technology Stack: React, Python, AI & Cloud | IAMTECHNI'),
      description: formatMetaDescription(
        'Explore the production technologies powering IAMTECHNI solutions: React, Next.js, TypeScript, Python, FastAPI, LangChain, AWS, Azure, Docker, and Kubernetes.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 16. About (/about)
  if (cleanPath === '/about') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'About IAMTECHNI', path: '/about' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('About IAMTECHNI Software & AI Engineering | IAMTECHNI'),
      description: formatMetaDescription(
        'Learn about IAMTECHNI’s engineering principles, 7-stage agile delivery lifecycle, and commitment to building resilient software, AI, and cloud platforms.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 17. Careers (/careers)
  if (cleanPath === '/careers') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Careers', path: '/careers' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Careers & Open Engineering Roles | IAMTECHNI'),
      description: formatMetaDescription(
        `Join IAMTECHNI's engineering team in Pondicherry & Tamil Nadu. Explore ${careersData.length} open roles across Full-Stack Development, AI & RAG Engineering, and Cloud DevOps.`
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 18. Contact & Consultation (/contact, /contact/consultation)
  if (cleanPath === '/contact/consultation') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Contact', path: '/contact' },
        { name: 'Request Consultation', path: '/contact/consultation' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Book an Architecture & Engineering Consultation | IAMTECHNI'),
      description: formatMetaDescription(
        `Schedule a 1-on-1 technical discovery session with IAMTECHNI architects for software, AI, and cloud projects. Call ${PRIMARY_PHONE} or email ${COMPANY_CONTACT.email}.`
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  if (cleanPath === '/contact') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Contact Us', path: '/contact' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Contact IAMTECHNI — Start Your Software, AI or Cloud Project'),
      description: formatMetaDescription(
        'Contact IAMTECHNI in Pondicherry. Call +91 93859 48951 or +91 74181 20053, or email info@iamtechni.in to discuss software, AI, or cloud projects today.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 19. FAQ Page (/faq)
  if (cleanPath === '/faq') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Frequently Asked Questions', path: '/faq' },
      ])
    );
    structuredData.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ_PAGE_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
    return {
      ...baseMeta,
      title: formatSeoTitle('Frequently Asked Questions (FAQ) | IAMTECHNI Engineering'),
      description: formatMetaDescription(
        'Find transparent answers about IAMTECHNI’s software engineering services, 100% IP ownership, 7-stage delivery lifecycle, AI data privacy, and engagement models.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // Locations Directory (/locations)
  if (cleanPath === '/locations') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Locations', path: '/locations' },
      ])
    );
    return {
      ...baseMeta,
      title: 'Locations: Puducherry, Chennai & Tamil Nadu | IAMTECHNI',
      description: formatMetaDescription(
        'IAMTECHNI is based in Puducherry and serves Chennai, Coimbatore, Madurai, Trichy, Salem, Erode, Vellore, Cuddalore and Villupuram with software and training.'
      ),
      canonicalUrl: `${BASE_URL}/locations`,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // 20. Legal Pages (/privacy-policy, /terms)
  if (cleanPath === '/privacy-policy') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Privacy Policy', path: '/privacy-policy' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Privacy Policy & Data Protection Standards | IAMTECHNI'),
      description: formatMetaDescription(
        'Read how IAMTECHNI collects, protects and processes inquiry data, cookies and security safeguards, and how we keep enterprise client information confidential.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  if (cleanPath === '/terms') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Terms of Use', path: '/terms' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Terms of Use & Service Conditions | IAMTECHNI'),
      description: formatMetaDescription(
        'Review IAMTECHNI’s Terms of Use governing website access, intellectual property ownership, software engineering deliverables, and technology services.'
      ),
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  // Public Certificate Verification (/verify and /verify/:certificateId)
  if (cleanPath === '/verify') {
    structuredData.push(
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Technical Training', path: '/training' },
        { name: 'Verify Certificate', path: '/verify' },
      ])
    );
    return {
      ...baseMeta,
      title: formatSeoTitle('Verify Certificate | IAMTECHNI'),
      description: formatMetaDescription(
        'Verify an IAMTECHNI internship or training certificate. Enter the credential ID or QR code to confirm it is genuine and officially issued by IAMTECHNI.'
      ),
      canonicalUrl: `${BASE_URL}/verify`,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData,
    };
  }

  if (cleanPath.startsWith('/verify/')) {
    return {
      ...baseMeta,
      title: formatSeoTitle('Verify Certificate | IAMTECHNI'),
      description: formatMetaDescription(
        'Enter the certificate number to check that an IAMTECHNI internship or training certificate is genuine and officially issued.'
      ),
      canonicalUrl: `${BASE_URL}/verify`,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData: [],
      noIndex: true,
    };
  }

  // Certificate Generator Studio (/certificate-generator) — noindex
  if (cleanPath === '/certificate-generator') {
    return {
      ...baseMeta,
      title: 'Certificate Generator | IAMTECHNI Studio',
      description:
        'Generate, preview, and export official IAMTECHNI internship and training certificates using the classic or modern template.',
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData: [],
      noIndex: true,
    };
  }

  // Admin Console (/admin) — noindex, nofollow
  if (cleanPath === '/admin') {
    return {
      ...baseMeta,
      title: 'Admin | IAMTECHNI',
      description: 'Secure private administration console and dashboard for managing project enquiries, client credentials and internal operations securely at IAMTECHNI.',
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      structuredData: [],
      noIndex: true,
    };
  }

  // Fallback (404 / Unknown Route)
  return {
    ...baseMeta,
    title: '404 Page Not Found | IAMTECHNI',
    description: formatMetaDescription(
      'The requested page could not be found in the IAMTECHNI directory. Explore our web development, custom software, AI, and digital marketing services.'
    ),
    canonicalUrl: '',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    structuredData,
    noIndex: true,
  };
}

export interface SeoHeadProps {
  currentRoute: PageRoute;
}

function isReactManagedNode(el: Element): boolean {
  if (el.hasAttribute('data-rh')) return true;
  return Object.keys(el).some((key) => key.startsWith('__react'));
}

let cachedBaseOrgGraph: Record<string, unknown>[] | null = null;

function getBaseOrgGraphFromHead(): Record<string, unknown>[] {
  if (cachedBaseOrgGraph) return cachedBaseOrgGraph;
  if (typeof document === 'undefined') return [];
  const orgEl = document.head.querySelector('script#organization-jsonld[type="application/ld+json"]');
  if (orgEl?.textContent) {
    try {
      const parsed = JSON.parse(orgEl.textContent) as { '@graph'?: Record<string, unknown>[] };
      if (Array.isArray(parsed['@graph'])) {
        cachedBaseOrgGraph = parsed['@graph'].filter((node) => {
          const t = node['@type'];
          if (Array.isArray(t)) {
            return t.includes('Organization') || t.includes('ProfessionalService') || t.includes('WebSite');
          }
          return t === 'Organization' || t === 'ProfessionalService' || t === 'WebSite';
        });
        return cachedBaseOrgGraph;
      }
    } catch {
      // Ignore malformed JSON
    }
  }
  return [];
}

function stripContextForGraph(node: Record<string, unknown>): Record<string, unknown> {
  if (!('@context' in node)) return node;
  const { '@context': _ignored, ...rest } = node;
  return rest;
}

export const SeoHead: React.FC<SeoHeadProps> = ({ currentRoute }) => {
  const cleanPath = currentRoute === '/' ? '/' : currentRoute.replace(/\/+$/, '');
  // Location SEO data is loaded only on the matching location URL, not in the main bundle.
  const locationSlug = cleanPath.replace(/^\/+/, '');
  const isLocationRoute = LOCATION_SLUGS.includes(locationSlug);
  const [locationPage, setLocationPage] = useState<LocationSeoPageData | undefined>(undefined);
  useEffect(() => {
    if (!isLocationRoute) {
      setLocationPage(undefined);
      return;
    }
    let active = true;
    import('../../data/location-seo').then((m) => {
      if (active) setLocationPage(m.getLocationSeoPageBySlug(locationSlug));
    });
    return () => {
      active = false;
    };
  }, [isLocationRoute, locationSlug]);
  const seo = resolveRouteSeo(currentRoute, isLocationRoute ? locationPage : undefined);
  const routeGraphItems = seo.structuredData.map(stripContextForGraph);
  const routeGraphJson = JSON.stringify(routeGraphItems);

  // Synchronize head tags and unified single-block JSON-LD across all pages from the shared SeoHead template
  useEffect(() => {
    const robotsValue = seo.noIndex
      ? cleanPath.startsWith('/verify/')
        ? 'noindex'
        : 'noindex, nofollow'
      : 'index, follow';

    const syncStaticTags = () => {
      document.title = seo.title;

      const ensureHeadTag = (
        selector: string,
        tagName: 'meta' | 'link',
        createAttrs: Record<string, string>,
        attrName: 'content' | 'href',
        attrValue: string
      ) => {
        const staticMatches = Array.from(document.head.querySelectorAll(selector)).filter(
          (el) => !isReactManagedNode(el)
        );
        if (staticMatches.length > 0) {
          staticMatches[0].setAttribute(attrName, attrValue);
          staticMatches.slice(1).forEach((el) => el.remove());
        } else {
          const el = document.createElement(tagName);
          Object.entries(createAttrs).forEach(([key, val]) => el.setAttribute(key, val));
          el.setAttribute(attrName, attrValue);
          document.head.appendChild(el);
        }
      };

      ensureHeadTag('meta[name="robots"]', 'meta', { name: 'robots' }, 'content', robotsValue);
      ensureHeadTag('meta[name="description"]', 'meta', { name: 'description' }, 'content', seo.description);
      if (seo.canonicalUrl) {
        ensureHeadTag('link[rel="canonical"]', 'link', { rel: 'canonical' }, 'href', seo.canonicalUrl);
        ensureHeadTag('meta[property="og:url"]', 'meta', { property: 'og:url' }, 'content', seo.canonicalUrl);
        ensureHeadTag('meta[name="twitter:url"]', 'meta', { name: 'twitter:url' }, 'content', seo.canonicalUrl);
      } else {
        document.head.querySelectorAll('link[rel="canonical"]').forEach((el) => { if (!isReactManagedNode(el)) el.remove(); });
        document.head.querySelectorAll('meta[property="og:url"]').forEach((el) => { if (!isReactManagedNode(el)) el.remove(); });
        document.head.querySelectorAll('meta[name="twitter:url"]').forEach((el) => { if (!isReactManagedNode(el)) el.remove(); });
      }
      ensureHeadTag('meta[property="og:title"]', 'meta', { property: 'og:title' }, 'content', seo.title);
      ensureHeadTag('meta[property="og:description"]', 'meta', { property: 'og:description' }, 'content', seo.description);
      ensureHeadTag('meta[property="og:image"]', 'meta', { property: 'og:image' }, 'content', seo.ogImage);
      ensureHeadTag('meta[name="twitter:title"]', 'meta', { name: 'twitter:title' }, 'content', seo.title);
      ensureHeadTag('meta[name="twitter:description"]', 'meta', { name: 'twitter:description' }, 'content', seo.description);
      ensureHeadTag('meta[name="twitter:image"]', 'meta', { name: 'twitter:image' }, 'content', seo.ogImage);

      // Remove any secondary JSON-LD blocks so strictly ONE clean schema block (#organization-jsonld) exists per page
      document.head
        .querySelectorAll('script[type="application/ld+json"]:not([id="organization-jsonld"])')
        .forEach((el) => {
          if (!isReactManagedNode(el)) {
            el.remove();
          }
        });

      const baseOrgGraph = getBaseOrgGraphFromHead();
      const orgJsonLdEl = document.head.querySelector(
        'script#organization-jsonld[type="application/ld+json"]'
      ) as HTMLScriptElement | null;
      if (orgJsonLdEl && baseOrgGraph.length > 0) {
        const mergedGraph = [...baseOrgGraph, ...routeGraphItems];
        orgJsonLdEl.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': mergedGraph,
        });
      }
    };

    syncStaticTags();
    const timer = window.setTimeout(syncStaticTags, 50);
    return () => window.clearTimeout(timer);
  }, [
    currentRoute,
    seo.noIndex,
    cleanPath,
    seo.title,
    seo.description,
    seo.canonicalUrl,
    seo.ogType,
    routeGraphJson,
  ]);

  return null;
};
