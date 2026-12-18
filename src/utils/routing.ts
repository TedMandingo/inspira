import type { FilterValue, RouteResult } from '../types/inspira';

const FILTER_PATHS: Record<Exclude<FilterValue, `cat:${string}`>, string> = {
  all: '#/archive',
  favorites: '#/favorites',
  image: '#/images',
  video: '#/video',
  link: '#/links',
  text: '#/ideas',
};

const PATH_TO_FILTER: Record<string, Exclude<FilterValue, `cat:${string}`>> = {
  '': 'all',
  '/': 'all',
  '/archive': 'all',
  '/favorites': 'favorites',
  '/images': 'image',
  '/video': 'video',
  '/links': 'link',
  '/ideas': 'text',
};

export function filterToHash(filter: FilterValue): string {
  if (filter.startsWith('cat:')) {
    return `#/category/${encodeURIComponent(filter.slice(4))}`;
  }
  return FILTER_PATHS[filter as Exclude<FilterValue, `cat:${string}`>] ?? '#/archive';
}

export function entryToHash(entryId: string): string {
  return `#/entry/${encodeURIComponent(entryId)}`;
}

export function parseHashRoute(rawHash: string, validCategoryIds: Set<string>): RouteResult {
  if (!rawHash || rawHash === '#' || rawHash === '#/') {
    return { kind: 'filter', filter: 'all' };
  }

  const normalized = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
  const cleanPath = normalized.startsWith('/') ? normalized : `/${normalized}`;

  if (cleanPath in PATH_TO_FILTER) {
    return { kind: 'filter', filter: PATH_TO_FILTER[cleanPath] };
  }

  if (cleanPath.startsWith('/category/')) {
    const catId = decodeURIComponent(cleanPath.slice('/category/'.length));
    if (catId && validCategoryIds.has(catId)) {
      return { kind: 'filter', filter: `cat:${catId}` };
    }
    return { kind: 'not-found', rawHash };
  }

  if (cleanPath.startsWith('/entry/')) {
    const entryId = decodeURIComponent(cleanPath.slice('/entry/'.length));
    if (entryId) {
      return { kind: 'entry', entryId };
    }
    return { kind: 'not-found', rawHash };
  }

  return { kind: 'not-found', rawHash };
}
