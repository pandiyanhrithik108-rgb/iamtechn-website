export interface LocationSummaryItem {
  slug: string;
  path: string;
  h1: string;
  category: 'Service' | 'Training';
  city: string;
}

export const BATCH1_SLUGS = new Set<string>([
  'web-development-company-pondicherry',
  'ecommerce-website-development-pondicherry',
  'software-development-company-pondicherry',
  'mobile-app-development-pondicherry',
  'digital-marketing-agency-pondicherry',
  'local-seo-services-pondicherry',
  'aws-training-pondicherry',
  'devops-training-pondicherry',
  'generative-ai-training-pondicherry',
  'web-development-cuddalore',
  'web-development-villupuram',
  'it-training-cuddalore',
]);

export const BATCH2_SLUGS = new Set<string>([
  'web-development-company-chennai',
  'ecommerce-website-development-chennai',
  'software-development-company-chennai',
  'mobile-app-development-chennai',
  'digital-marketing-agency-chennai',
  'seo-company-chennai',
  'aws-training-chennai',
  'devops-training-chennai',
]);

export const BATCH3_SLUGS = new Set<string>([
  'web-development-coimbatore',
  'digital-marketing-coimbatore',
  'web-development-madurai',
  'it-training-madurai',
  'web-development-trichy',
  'aws-training-coimbatore',
  'web-development-salem',
  'web-development-erode',
  'web-development-vellore',
  'generative-ai-training-tamil-nadu',
]);

export const ALL_LOCATION_SUMMARIES: LocationSummaryItem[] = [
  { slug: 'web-development-company-pondicherry', path: '/web-development-company-pondicherry', h1: 'Web Development Company in Pondicherry', category: 'Service', city: 'Pondicherry' },
  { slug: 'ecommerce-website-development-pondicherry', path: '/ecommerce-website-development-pondicherry', h1: 'E-Commerce Website Development in Pondicherry', category: 'Service', city: 'Pondicherry' },
  { slug: 'software-development-company-pondicherry', path: '/software-development-company-pondicherry', h1: 'Software Development Company in Pondicherry', category: 'Service', city: 'Pondicherry' },
  { slug: 'mobile-app-development-pondicherry', path: '/mobile-app-development-pondicherry', h1: 'Mobile App Development Company in Pondicherry', category: 'Service', city: 'Pondicherry' },
  { slug: 'digital-marketing-agency-pondicherry', path: '/digital-marketing-agency-pondicherry', h1: 'Digital Marketing Agency in Pondicherry', category: 'Service', city: 'Pondicherry' },
  { slug: 'local-seo-services-pondicherry', path: '/local-seo-services-pondicherry', h1: 'Local SEO Services in Pondicherry', category: 'Service', city: 'Pondicherry' },
  { slug: 'aws-training-pondicherry', path: '/aws-training-pondicherry', h1: 'AWS Cloud Training in Pondicherry', category: 'Training', city: 'Pondicherry' },
  { slug: 'devops-training-pondicherry', path: '/devops-training-pondicherry', h1: 'DevOps Training Course in Pondicherry', category: 'Training', city: 'Pondicherry' },
  { slug: 'generative-ai-training-pondicherry', path: '/generative-ai-training-pondicherry', h1: 'Generative AI Training in Pondicherry', category: 'Training', city: 'Pondicherry' },
  { slug: 'web-development-cuddalore', path: '/web-development-cuddalore', h1: 'Web Development Services in Cuddalore', category: 'Service', city: 'Cuddalore' },
  { slug: 'web-development-villupuram', path: '/web-development-villupuram', h1: 'Web Development Services in Villupuram', category: 'Service', city: 'Villupuram' },
  { slug: 'it-training-cuddalore', path: '/it-training-cuddalore', h1: 'IT Training & Software Courses in Cuddalore', category: 'Training', city: 'Cuddalore' },
  { slug: 'web-development-company-chennai', path: '/web-development-company-chennai', h1: 'Web Development Company in Chennai', category: 'Service', city: 'Chennai' },
  { slug: 'ecommerce-website-development-chennai', path: '/ecommerce-website-development-chennai', h1: 'E-Commerce Website Development in Chennai', category: 'Service', city: 'Chennai' },
  { slug: 'software-development-company-chennai', path: '/software-development-company-chennai', h1: 'Software Development Company in Chennai', category: 'Service', city: 'Chennai' },
  { slug: 'mobile-app-development-chennai', path: '/mobile-app-development-chennai', h1: 'Mobile App Development in Chennai', category: 'Service', city: 'Chennai' },
  { slug: 'digital-marketing-agency-chennai', path: '/digital-marketing-agency-chennai', h1: 'Digital Marketing Agency in Chennai', category: 'Service', city: 'Chennai' },
  { slug: 'seo-company-chennai', path: '/seo-company-chennai', h1: 'SEO Company in Chennai', category: 'Service', city: 'Chennai' },
  { slug: 'aws-training-chennai', path: '/aws-training-chennai', h1: 'AWS Cloud Training in Chennai', category: 'Training', city: 'Chennai' },
  { slug: 'devops-training-chennai', path: '/devops-training-chennai', h1: 'DevOps Training in Chennai', category: 'Training', city: 'Chennai' },
  { slug: 'web-development-coimbatore', path: '/web-development-coimbatore', h1: 'Web Development Services in Coimbatore', category: 'Service', city: 'Coimbatore' },
  { slug: 'digital-marketing-coimbatore', path: '/digital-marketing-coimbatore', h1: 'Digital Marketing Agency in Coimbatore', category: 'Service', city: 'Coimbatore' },
  { slug: 'web-development-madurai', path: '/web-development-madurai', h1: 'Web Development Company in Madurai', category: 'Service', city: 'Madurai' },
  { slug: 'it-training-madurai', path: '/it-training-madurai', h1: 'IT Training & Software Courses in Madurai', category: 'Training', city: 'Madurai' },
  { slug: 'web-development-trichy', path: '/web-development-trichy', h1: 'Web Development Services in Trichy', category: 'Service', city: 'Trichy' },
  { slug: 'aws-training-coimbatore', path: '/aws-training-coimbatore', h1: 'AWS Cloud Training in Coimbatore', category: 'Training', city: 'Coimbatore' },
  { slug: 'web-development-salem', path: '/web-development-salem', h1: 'Web Development Services in Salem', category: 'Service', city: 'Salem' },
  { slug: 'web-development-erode', path: '/web-development-erode', h1: 'Web Development Services in Erode', category: 'Service', city: 'Erode' },
  { slug: 'web-development-vellore', path: '/web-development-vellore', h1: 'Web Development Services in Vellore', category: 'Service', city: 'Vellore' },
  { slug: 'generative-ai-training-tamil-nadu', path: '/generative-ai-training-tamil-nadu', h1: 'Generative AI & LLM Training in Tamil Nadu', category: 'Training', city: 'Tamil Nadu' },
];
