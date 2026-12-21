import type { LocationSeoPageData } from './types';
import { BATCH1_SLUGS, BATCH2_SLUGS, BATCH3_SLUGS } from './summaries';

export async function loadLocationSeoPageBySlug(
  slug: string
): Promise<LocationSeoPageData | undefined> {
  const cleanSlug = slug.replace(/^\/+|\/+$/g, '');
  if (BATCH1_SLUGS.has(cleanSlug)) {
    const { LOCATION_PAGES_BATCH1: batch } = await import('./batch1');
    return batch.find((p) => p.slug === cleanSlug);
  }
  if (BATCH2_SLUGS.has(cleanSlug)) {
    const { LOCATION_PAGES_BATCH2: batch } = await import('./batch2');
    return batch.find((p) => p.slug === cleanSlug);
  }
  if (BATCH3_SLUGS.has(cleanSlug)) {
    const { LOCATION_PAGES_BATCH3: batch } = await import('./batch3');
    return batch.find((p) => p.slug === cleanSlug);
  }
  return undefined;
}
