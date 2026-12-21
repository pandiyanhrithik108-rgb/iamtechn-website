import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { PageRoute, ProjectItem } from './types';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { PageLinkMarquee } from './components/layout/PageLinkMarquee';

import { HomePage } from './pages/HomePage';
import { SeoHead } from './components/common/SeoHead';

const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ServicesDirectoryPage = lazy(() =>
  import('./pages/ServicesDirectoryPage').then((m) => ({ default: m.ServicesDirectoryPage }))
);
const ServicePage = lazy(() =>
  import('./pages/ServicePage').then((m) => ({ default: m.ServicePage }))
);
const IndustriesPage = lazy(() =>
  import('./pages/IndustriesPage').then((m) => ({ default: m.IndustriesPage }))
);
const IndustryDetailPage = lazy(() =>
  import('./pages/IndustryDetailPage').then((m) => ({ default: m.IndustryDetailPage }))
);
const SolutionsPage = lazy(() =>
  import('./pages/SolutionsPage').then((m) => ({ default: m.SolutionsPage }))
);
const PortfolioPage = lazy(() =>
  import('./pages/PortfolioPage').then((m) => ({ default: m.PortfolioPage }))
);
const CaseStudiesPage = lazy(() =>
  import('./pages/CaseStudiesPage').then((m) => ({ default: m.CaseStudiesPage }))
);
const TechnologyPage = lazy(() =>
  import('./pages/TechnologyPage').then((m) => ({ default: m.TechnologyPage }))
);
const InsightsPage = lazy(() =>
  import('./pages/InsightsPage').then((m) => ({ default: m.InsightsPage }))
);
const ArticleDetailPage = lazy(() =>
  import('./pages/ArticleDetailPage').then((m) => ({ default: m.ArticleDetailPage }))
);
const CareersPage = lazy(() =>
  import('./pages/CareersPage').then((m) => ({ default: m.CareersPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const ConsultationPage = lazy(() =>
  import('./pages/ConsultationPage').then((m) => ({ default: m.ConsultationPage }))
);
const FaqPage = lazy(() =>
  import('./pages/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const LegalPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.LegalPage }))
);
const TrainingPage = lazy(() =>
  import('./pages/TrainingPage').then((m) => ({ default: m.TrainingPage }))
);
const InternshipForm = lazy(() =>
  import('./components/internship/InternshipForm').then((m) => ({ default: m.InternshipForm }))
);
const LocationsPage = lazy(() =>
  import('./pages/LocationsPage').then((m) => ({ default: m.LocationsPage }))
);
const LocationRoute = lazy(() =>
  import('./components/seo/LocationRoute').then((m) => ({ default: m.LocationRoute }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const ProjectModal = lazy(() =>
  import('./components/common/ProjectModal').then((m) => ({ default: m.ProjectModal }))
);
const CaseStudyModal = lazy(() =>
  import('./components/common/CaseStudyModal').then((m) => ({ default: m.CaseStudyModal }))
);
const IamtechniChatbot = lazy(() =>
  import('./components/chat/IamtechniChatbot').then((m) => ({ default: m.IamtechniChatbot }))
);

const AdminPage = lazy(() => import('./pages/AdminPage'));
const VerifyCertificatePage = lazy(() => import('./pages/VerifyCertificatePage'));
const CertificateGeneratorPage = lazy(() => import('./pages/CertificateGeneratorPage'));

import { servicesData, getCanonicalServiceSlug } from './data/servicesData';
import {
  webDevelopmentSeoPage,
  ecommerceSeoPage,
  customSoftwareSeoPage,
  mobileAppsSeoPage,
  aiMachineLearningSeoPage,
  dataAnalyticsSeoPage,
  cloudDevopsSeoPage,
  cybersecuritySeoPage,
  digitalMarketingSeoPage,
  uiUxDesignSeoPage,
  itConsultingSeoPage,
  trainingSeoPage,
  roboticsSeoPage,
  getSeoServicePageBySlug,
} from './data/seo-pages';
import { insightsData } from './data/insightsData';
import { industriesData } from './data/industriesData';
import { LOCATION_SLUGS } from './data/location-seo/location-slugs';

interface RoutePageWrapperProps {
  onNavigate: (route: PageRoute) => void;
  onStartProject: (serviceName?: string) => void;
}

const DynamicServiceRoute: React.FC<RoutePageWrapperProps> = ({
  onNavigate,
  onStartProject,
}) => {
  const { slug = '' } = useParams<{ slug: string }>();
  const canonicalSlug = getCanonicalServiceSlug(slug);

  if (canonicalSlug !== slug) {
    return <Navigate to={`/services/${canonicalSlug}`} replace />;
  }

  const seoPage = getSeoServicePageBySlug(canonicalSlug);
  const service = servicesData.find(
    (s) => s.slug === canonicalSlug || s.id === canonicalSlug
  );

  if (seoPage) {
    return (
      <ServicePage
        {...seoPage}
        service={service}
        onNavigate={onNavigate}
        onStartProject={onStartProject}
      />
    );
  }

  if (service) {
    return (
      <ServicePage
        slug={service.slug}
        seoTitle={`${service.title} Services | IAMTECHNI`}
        metaDescription={service.summary}
        h1={service.title}
        sections={[]}
        faqs={service.faqs}
        service={service}
        onNavigate={onNavigate}
        onStartProject={onStartProject}
      />
    );
  }

  return (
    <ServicesDirectoryPage
      onNavigate={onNavigate}
      onStartProject={onStartProject}
    />
  );
};

const DynamicIndustryRoute: React.FC<RoutePageWrapperProps> = ({
  onNavigate,
  onStartProject,
}) => {
  const { slug = '' } = useParams<{ slug: string }>();
  const industry = industriesData.find((i) => i.id === slug);
  if (industry) {
    return (
      <IndustryDetailPage
        industry={industry}
        onNavigate={onNavigate}
        onStartProject={onStartProject}
      />
    );
  }
  return <IndustriesPage onNavigate={onNavigate} onStartProject={onStartProject} />;
};

const DynamicSolutionRoute: React.FC<RoutePageWrapperProps> = ({
  onNavigate,
  onStartProject,
}) => {
  const { slug = '' } = useParams<{ slug: string }>();
  return (
    <SolutionsPage
      slug={slug}
      onNavigate={onNavigate}
      onStartProject={onStartProject}
    />
  );
};

const DynamicCaseStudyRoute: React.FC<RoutePageWrapperProps> = ({
  onNavigate,
  onStartProject,
}) => {
  const { slug = '' } = useParams<{ slug: string }>();
  return (
    <CaseStudiesPage
      slug={slug}
      onNavigate={onNavigate}
      onStartProject={onStartProject}
    />
  );
};

const DynamicArticleRoute: React.FC<RoutePageWrapperProps> = ({
  onNavigate,
  onStartProject,
}) => {
  const { slug = '' } = useParams<{ slug: string }>();
  const article = insightsData.find((a) => a.slug === slug);
  if (article) {
    return (
      <ArticleDetailPage
        article={article}
        onNavigate={onNavigate}
        onStartProject={() => onStartProject('Architecture Advisory')}
      />
    );
  }
  return <InsightsPage onNavigate={onNavigate} />;
};

const DynamicTrainingCourseRoute: React.FC<{
  onNavigate: (route: PageRoute) => void;
  onOpenProjectModal: (serviceName?: string) => void;
}> = ({ onNavigate, onOpenProjectModal }) => {
  const { slug = '' } = useParams<{ slug: string }>();
  return (
    <TrainingPage
      courseSlug={slug}
      onNavigate={onNavigate}
      onOpenProjectModal={onOpenProjectModal}
    />
  );
};

export default function App() {
  const location = useLocation();
  const routerNavigate = useNavigate();

  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [modalDefaultService, setModalDefaultService] = useState('Web Development');
  const [activeCaseStudy, setActiveCaseStudy] = useState<ProjectItem | null>(null);

  const normalizeRoute = useCallback((rawPath: string): PageRoute => {
    const cleanPath = (rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '')) as PageRoute;
    if (cleanPath.startsWith('/services/')) {
      const slug = cleanPath.replace('/services/', '');
      const canonicalSlug = getCanonicalServiceSlug(slug);
      return `/services/${canonicalSlug}` as PageRoute;
    }
    const locSlug = cleanPath.replace(/^\/+/, '');
    if (LOCATION_SLUGS.includes(locSlug)) {
      return `/${locSlug}` as PageRoute;
    }
    return cleanPath;
  }, []);

  const currentRoute: PageRoute = normalizeRoute(location.pathname);

  // Dismiss branded preloader with a minimum display time of 1.5 seconds (1500ms)
  useEffect(() => {
    const preloader = document.getElementById('iamtechni-preloader');
    if (preloader) {
      const win = window as unknown as {
        __clearPreloaderFallbackTimer?: () => void;
        __preloaderStartTime?: number;
      };

      const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      const startTime = typeof win.__preloaderStartTime === 'number' ? win.__preloaderStartTime : now;
      const elapsed = Math.max(0, now - startTime);
      const remaining = Math.max(0, 120 - elapsed);

      let removalTimer: ReturnType<typeof setTimeout> | undefined;

      const dismissTimer = setTimeout(() => {
        if (typeof win.__clearPreloaderFallbackTimer === 'function') {
          win.__clearPreloaderFallbackTimer();
        }
        preloader.classList.add('iamtechni-preloader-hidden');
        removalTimer = setTimeout(() => {
          if (preloader && preloader.parentNode) {
            preloader.parentNode.removeChild(preloader);
          }
        }, 300);
      }, remaining);

      return () => {
        clearTimeout(dismissTimer);
        if (removalTimer) {
          clearTimeout(removalTimer);
        }
      };
    }
  }, []);

  // Redirect any #services/xyz hash URL to /services/xyz
  useEffect(() => {
    const redirectHashService = () => {
      const hash = window.location.hash || location.hash || '';
      const match = hash.match(/#\/?services\/([^/?#]+)/i);
      if (match && match[1]) {
        const rawSlug = decodeURIComponent(match[1].trim());
        const canonicalSlug = getCanonicalServiceSlug(rawSlug);
        routerNavigate(`/services/${canonicalSlug}`, { replace: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    redirectHashService();
    window.addEventListener('hashchange', redirectHashService);
    return () => window.removeEventListener('hashchange', redirectHashService);
  }, [location.hash, routerNavigate]);

  // Section Heading Zoom-in / Zoom-out Scroll Animation (Strictly h2 below Hero)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let observer: IntersectionObserver | null = null;
    const timer = setTimeout(() => {
      // Strictly section h2 elements below hero
      const headings = document.querySelectorAll<HTMLElement>('main section h2, main div[id] h2');

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('heading-in-view');
            } else {
              entry.target.classList.remove('heading-in-view');
            }
          });
        },
        { threshold: 0.25, rootMargin: '0px 0px -30px 0px' }
      );

      headings.forEach((h) => {
        // Strict exclusions: hero section, cards, header, nav, footer, chat widget, articles
        if (
          h.closest('section[aria-label*="Hero"]') ||
          h.closest('#hero') ||
          h.closest('[data-hero]') ||
          h.closest('header') ||
          h.closest('nav') ||
          h.closest('footer') ||
          h.closest('.card') ||
          h.closest('[data-card]') ||
          h.closest('.showcase-card') ||
          h.closest('article') ||
          h.closest('#mobile-navigation-panel') ||
          h.closest('[aria-label*="IAMTECHNI AI Assistant"]') ||
          h.hasAttribute('data-no-scroll-zoom')
        ) {
          return;
        }
        h.classList.add('heading-scroll-zoom');
        observer?.observe(h);
      });
    }, 120);

    return () => {
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [location.pathname]);

  // Navigate helper keeping all existing onNavigate(route) calls working
  const navigate = useCallback(
    (route: PageRoute) => {
      const strRoute = String(route || '/');
      const hashMatch = strRoute.match(/#\/?services\/([^/?#]+)/i);
      if (hashMatch && hashMatch[1]) {
        const canonicalSlug = getCanonicalServiceSlug(decodeURIComponent(hashMatch[1].trim()));
        routerNavigate(`/services/${canonicalSlug}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const canonicalRoute = normalizeRoute(strRoute);
      routerNavigate(canonicalRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [normalizeRoute, routerNavigate]
  );

  const handleOpenProjectModal = useCallback((serviceName?: string) => {
    if (serviceName) setModalDefaultService(serviceName);
    setIsProjectModalOpen(true);
  }, []);

  const handleOpenCaseStudy = useCallback((project: ProjectItem) => {
    setActiveCaseStudy(project);
  }, []);

  const isStudioRoute = currentRoute === '/certificate-generator';

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#141A24] w-full overflow-x-clip">
      {/* Dynamic Per-Page Title, Meta Description, Canonical URL, OpenGraph & JSON-LD */}
      <SeoHead currentRoute={currentRoute} />

      {/* Top Global Navigation */}
      {!isStudioRoute && (
        <Header
          currentRoute={currentRoute}
          onNavigate={navigate}
          onStartProject={() => handleOpenProjectModal()}
        />
      )}

      {/* Main Page Content Body via react-router-dom Routes */}
      <main className="flex-1 w-full overflow-x-clip">
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center bg-[#F4F7FC] text-sm font-medium text-slate-600">
              Loading page…
            </div>
          }
        >
        <Routes>
          {/* 1. Home */}
          <Route
            path="/"
            element={
              <HomePage
                onNavigate={navigate}
                onOpenProjectModal={handleOpenProjectModal}
                onOpenCaseStudy={handleOpenCaseStudy}
              />
            }
          />

          {/* 2. About */}
          <Route
            path="/about"
            element={
              <AboutPage
                onNavigate={navigate}
                onStartProject={() => handleOpenProjectModal('Enterprise Consultation')}
              />
            }
          />

          {/* 3. Services Directory */}
          <Route
            path="/services"
            element={
              <ServicesDirectoryPage
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />

          {/* 4. Explicit Route per Existing Service using ServicePage template */}
          <Route
            path="/services/web-development"
            element={
              <ServicePage
                {...webDevelopmentSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/ecommerce"
            element={
              <ServicePage
                {...ecommerceSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/custom-software"
            element={
              <ServicePage
                {...customSoftwareSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/mobile-apps"
            element={
              <ServicePage
                {...mobileAppsSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/ai-machine-learning"
            element={
              <ServicePage
                {...aiMachineLearningSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/data-analytics"
            element={
              <ServicePage
                {...dataAnalyticsSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/cloud-devops"
            element={
              <ServicePage
                {...cloudDevopsSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/cybersecurity"
            element={
              <ServicePage
                {...cybersecuritySeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/digital-marketing"
            element={
              <ServicePage
                {...digitalMarketingSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/ui-ux-design"
            element={
              <ServicePage
                {...uiUxDesignSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/it-consulting"
            element={
              <ServicePage
                {...itConsultingSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/training"
            element={
              <ServicePage
                {...trainingSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/services/robotics"
            element={
              <ServicePage
                {...roboticsSeoPage}
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />

          {/* Dynamic fallback & canonical redirect for service alias slugs */}
          <Route
            path="/services/:slug"
            element={
              <DynamicServiceRoute
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />

          {/* 5. Industries Directory & Individual Industry */}
          <Route
            path="/industries"
            element={
              <IndustriesPage
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/industries/:slug"
            element={
              <DynamicIndustryRoute
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />

          {/* 6. Solutions & Individual Solution Blueprints */}
          <Route
            path="/solutions"
            element={
              <SolutionsPage
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/solutions/:slug"
            element={
              <DynamicSolutionRoute
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />

          {/* 7. Portfolio */}
          <Route
            path="/portfolio"
            element={
              <PortfolioPage
                onNavigate={navigate}
                onOpenCaseStudy={handleOpenCaseStudy}
                onStartProject={handleOpenProjectModal}
              />
            }
          />

          {/* 8. Case Studies Directory & Details */}
          <Route
            path="/case-studies"
            element={
              <CaseStudiesPage
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/case-studies/:slug"
            element={
              <DynamicCaseStudyRoute
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />

          {/* 9. Technology Ecosystem */}
          <Route
            path="/technology"
            element={
              <TechnologyPage
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />

          {/* 10. Insights Directory & Individual Articles */}
          <Route
            path="/insights"
            element={<InsightsPage onNavigate={navigate} />}
          />
          <Route
            path="/insights/:slug"
            element={
              <DynamicArticleRoute
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />

          {/* 11. Careers */}
          <Route
            path="/careers"
            element={<CareersPage onNavigate={navigate} />}
          />

          {/* 12. Contact & Consultation */}
          <Route
            path="/contact/consultation"
            element={<ConsultationPage onNavigate={navigate} />}
          />
          <Route
            path="/contact"
            element={<ContactPage onNavigate={navigate} />}
          />

          {/* 13. Training & Professional Courses */}
          <Route
            path="/training/:slug"
            element={
              <DynamicTrainingCourseRoute
                onNavigate={navigate}
                onOpenProjectModal={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/training"
            element={
              <TrainingPage
                onNavigate={navigate}
                onOpenProjectModal={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/courses"
            element={<Navigate to="/training" replace />}
          />
          <Route
            path="/courses/"
            element={<Navigate to="/training" replace />}
          />
          <Route
            path="/internship/student"
            element={<InternshipForm type="student" onNavigate={navigate} />}
          />
          <Route
            path="/internship/professional"
            element={<InternshipForm type="professional" onNavigate={navigate} />}
          />
          <Route
            path="/verify/:certificateId"
            element={
              <Suspense
                fallback={
                  <div className="min-h-[70vh] flex items-center justify-center bg-[#F4F7FC] text-sm font-medium text-slate-600">
                    Loading certificate verification…
                  </div>
                }
              >
                <VerifyCertificatePage onNavigate={navigate} />
              </Suspense>
            }
          />
          <Route
            path="/verify"
            element={
              <Suspense
                fallback={
                  <div className="min-h-[70vh] flex items-center justify-center bg-[#F4F7FC] text-sm font-medium text-slate-600">
                    Loading certificate verification…
                  </div>
                }
              >
                <VerifyCertificatePage onNavigate={navigate} />
              </Suspense>
            }
          />
          <Route
            path="/admin"
            element={
              <Suspense
                fallback={
                  <div className="min-h-[70vh] flex items-center justify-center bg-[#F4F7FC] text-sm font-medium text-slate-600">
                    Loading admin console…
                  </div>
                }
              >
                <AdminPage />
              </Suspense>
            }
          />
          <Route
            path="/certificate-generator"
            element={
              <Suspense
                fallback={
                  <div className="min-h-[70vh] flex items-center justify-center bg-[#F8FAFC] text-sm font-medium text-slate-600">
                    Loading certificate studio…
                  </div>
                }
              >
                <CertificateGeneratorPage />
              </Suspense>
            }
          />

          {/* 14. FAQ */}
          <Route
            path="/faq"
            element={
              <FaqPage
                onNavigate={navigate}
                onOpenProjectModal={handleOpenProjectModal}
              />
            }
          />

          {/* 15. Legal Policies */}
          <Route
            path="/locations"
            element={
              <LocationsPage
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
              />
            }
          />
          <Route
            path="/privacy-policy"
            element={<LegalPage type="privacy" onNavigate={navigate} />}
          />
          <Route
            path="/terms"
            element={<LegalPage type="terms" onNavigate={navigate} />}
          />

          {/* 16. Location-Based Landing Pages: one dynamic route, data loaded on demand */}
          <Route
            path="/:locationSlug"
            element={
              <LocationRoute
                onNavigate={navigate}
                onStartProject={handleOpenProjectModal}
                notFound={<NotFoundPage onNavigate={navigate} />}
              />
            }
          />

          {/* Legacy / Alias Route Redirects */}
          <Route
            path="/custom-software-development-pondicherry"
            element={<Navigate to="/software-development-company-pondicherry" replace />}
          />
          <Route
            path="/custom-software-development-pondicherry/"
            element={<Navigate to="/software-development-company-pondicherry" replace />}
          />
          <Route
            path="/seo-company-pondicherry"
            element={<Navigate to="/local-seo-services-pondicherry" replace />}
          />
          <Route
            path="/seo-company-pondicherry/"
            element={<Navigate to="/local-seo-services-pondicherry" replace />}
          />
          <Route
            path="/consultation"
            element={<Navigate to="/contact/consultation" replace />}
          />
          <Route
            path="/consultation/"
            element={<Navigate to="/contact/consultation" replace />}
          />
          <Route
            path="/services/mobile"
            element={<Navigate to="/services/mobile-apps" replace />}
          />
          <Route
            path="/services/mobile/"
            element={<Navigate to="/services/mobile-apps" replace />}
          />
          <Route
            path="/services/cloud"
            element={<Navigate to="/services/cloud-devops" replace />}
          />
          <Route
            path="/services/cloud/"
            element={<Navigate to="/services/cloud-devops" replace />}
          />
          <Route
            path="/services/marketing"
            element={<Navigate to="/services/digital-marketing" replace />}
          />
          <Route
            path="/services/marketing/"
            element={<Navigate to="/services/digital-marketing" replace />}
          />

          {/* Fallback 404 */}
          <Route
            path="*"
            element={<NotFoundPage onNavigate={navigate} />}
          />
        </Routes>
        </Suspense>
      </main>

      {/* Continuous Page-Link Marquee Strip Above Footer */}
      {!isStudioRoute && <PageLinkMarquee />}

      {/* Shared Global Footer */}
      {!isStudioRoute && (
        <Footer
          onNavigate={navigate}
          onStartProject={() => handleOpenProjectModal()}
        />
      )}

      {/* Project Quotation / Scope Modal */}
      {isProjectModalOpen && (
        <Suspense fallback={null}>
          <ProjectModal
            isOpen={isProjectModalOpen}
            onClose={() => setIsProjectModalOpen(false)}
            defaultService={modalDefaultService}
          />
        </Suspense>
      )}

      {/* Deep-Dive Case Study Modal */}
      {activeCaseStudy && (
        <Suspense fallback={null}>
          <CaseStudyModal
            project={activeCaseStudy}
            onClose={() => setActiveCaseStudy(null)}
            onNavigate={navigate}
            onStartProject={handleOpenProjectModal}
          />
        </Suspense>
      )}

      {/* IAMTECHNI Enterprise AI Chatbot (hidden on /admin and /certificate-generator) */}
      {currentRoute !== '/admin' && !isStudioRoute && (
        <Suspense fallback={null}>
          <IamtechniChatbot
            onNavigate={navigate}
            onOpenProjectModal={handleOpenProjectModal}
          />
        </Suspense>
      )}
    </div>
  );
}
