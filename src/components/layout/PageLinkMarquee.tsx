import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

const MARQUEE_LINKS = [
  { label: 'Web Development', to: '/services/web-development' },
  { label: 'AI & Machine Learning', to: '/services/ai-machine-learning' },
  { label: 'Custom Software', to: '/services/custom-software' },
  { label: 'Cloud & DevOps', to: '/services/cloud-devops' },
  { label: 'E-Commerce', to: '/services/ecommerce' },
  { label: 'Mobile Apps', to: '/services/mobile-apps' },
  { label: 'Training & Internships', to: '/training' },
  { label: 'Verify Certificate', to: '/verify' },
  { label: 'Portfolio', to: '/portfolio' },
  { label: 'Contact Us', to: '/contact' },
];

export const PageLinkMarquee: React.FC = () => {
  const repeatedLinks = [...MARQUEE_LINKS, ...MARQUEE_LINKS];

  return (
    <div
      aria-label="Quick navigation links"
      className="w-full overflow-hidden border-t border-slate-200/80 bg-white/90 py-3"
    >
      <div className="animate-tech-marquee flex items-center gap-6 px-4">
        {repeatedLinks.map((item, index) => (
          <Link
            key={`${item.to}-${index}`}
            to={item.to}
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-600 hover:text-[#1C35EA] whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{item.label}</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-65" />
          </Link>
        ))}
      </div>
    </div>
  );
};

export default PageLinkMarquee;
