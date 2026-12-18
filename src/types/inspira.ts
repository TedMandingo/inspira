export type EntryType = 'image' | 'video' | 'link' | 'text';

export type ThemeMode = 'dark' | 'light';

export type ViewMode = 'grid' | 'list';

export type SortMode = 'newest' | 'oldest' | 'title' | 'favorites';

export type IconKey =
  | 'grid'
  | 'type'
  | 'camera'
  | 'brush'
  | 'building'
  | 'sofa'
  | 'shirt'
  | 'music'
  | 'film'
  | 'leaf'
  | 'plane'
  | 'food'
  | 'chip'
  | 'game'
  | 'mask'
  | 'quote'
  | 'scissors'
  | 'chart'
  | 'star'
  | 'spiral';

export interface Category {
  id: string;
  name: string;
  icon: IconKey;
  custom?: boolean;
}

export interface InspirationItem {
  id: string;
  type: EntryType;
  title: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  favorite: boolean;
  createdAt: number;
  updatedAt?: number;
  blobId: string | null;
}

export type FilterValue =
  | 'all'
  | 'favorites'
  | 'image'
  | 'video'
  | 'link'
  | 'text'
  | `cat:${string}`;

export type RouteResult =
  | { kind: 'filter'; filter: FilterValue }
  | { kind: 'entry'; entryId: string }
  | { kind: 'not-found'; rawHash: string };

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'info' | 'warn';
}

export interface ActivityLogEntry {
  id: string;
  timestamp: number;
  action: string;
  detail: string;
  level: 'info' | 'warn';
}

export interface StorageStats {
  entryCount: number;
  blobCount: number;
  blobBytes: number;
  customCategoryCount: number;
}

export interface InspiraExportPayload {
  app: 'Inspira';
  version: number;
  exportedAt: string;
  customCategories?: Category[];
  entries: Array<Omit<InspirationItem, 'blobId'> & { blobDataUrl?: string | null; blobMime?: string | null }>;
}
