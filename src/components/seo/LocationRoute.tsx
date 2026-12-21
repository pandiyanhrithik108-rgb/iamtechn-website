import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { PageRoute } from '../../types';
import { LOCATION_SLUGS } from '../../data/location-seo/location-slugs';
import type { LocationSeoPageData } from '../../data/location-seo/types';
import { LocationLandingPage } from './LocationLandingPage';

interface LocationRouteProps {
  onNavigate: (route: PageRoute) => void;
  onStartProject: (serviceName?: string) => void;
  notFound: React.ReactNode;
}

// Renders a location landing page for /:locationSlug. The page data is loaded on demand,
// so the location data is not part of the main bundle.
export const LocationRoute: React.FC<LocationRouteProps> = ({ onNavigate, onStartProject, notFound }) => {
  const { locationSlug = '' } = useParams<{ locationSlug: string }>();
  const isLocation = LOCATION_SLUGS.includes(locationSlug);
  const [page, setPage] = useState<LocationSeoPageData | undefined>(undefined);

  useEffect(() => {
    if (!isLocation) return;
    let active = true;
    import('../../data/location-seo').then((m) => {
      if (active) setPage(m.getLocationSeoPageBySlug(locationSlug));
    });
    return () => {
      active = false;
    };
  }, [isLocation, locationSlug]);

  if (!isLocation) return <>{notFound}</>;
  if (!page || page.slug !== locationSlug) return null;
  return <LocationLandingPage page={page} onNavigate={onNavigate} onStartProject={onStartProject} />;
};

export default LocationRoute;
