import type { Category, EntryType, InspiraExportPayload, InspirationItem } from '../types/inspira';

export const MAX_UPLOAD_BYTES = 40 * 1024 * 1024; // 40 MB

export function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function isLocalAssetPath(value: string): boolean {
  return value.startsWith('/media/') || value.startsWith('./media/');
}

export function validateSourceUrl(raw: string, allowRelativeMedia = true): { valid: boolean; normalized: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }
  if (allowRelativeMedia && isLocalAssetPath(trimmed)) {
    return { valid: true, normalized: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, normalized: trimmed, error: 'Only http:// and https:// URLs are supported.' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, normalized: trimmed, error: 'Enter a valid URL starting with https:// or http://' };
  }
}

export function isSafeDisplayUrl(raw: string): boolean {
  if (!raw) return false;
  if (isLocalAssetPath(raw)) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getDomain(url: string): string {
  if (!url) return '';
  if (isLocalAssetPath(url)) return 'local archive';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.slice(0, 40);
  }
}

export type MediaEmbed =
  | { kind: 'youtube'; embedUrl: string; videoId: string }
  | { kind: 'vimeo'; embedUrl: string; videoId: string }
  | { kind: 'video'; src: string };

export function parseVideoUrl(url: string): MediaEmbed | null {
  if (!isSafeDisplayUrl(url)) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) {
    return {
      kind: 'youtube',
      videoId: yt[1],
      embedUrl: `https://www.youtube.com/embed/${yt[1]}`,
    };
  }
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) {
    return {
      kind: 'vimeo',
      videoId: vm[1],
      embedUrl: `https://player.vimeo.com/video/${vm[1]}`,
    };
  }
  return { kind: 'video', src: url };
}

export function parseTagsInput(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim().toLowerCase().replace(/^#+/, '');
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      tags.push(clean.slice(0, 28));
    }
    if (tags.length >= 10) break;
  }
  return tags;
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateUploadFile(file: File): string | null {
  if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
    return 'Only image and video files (PNG, JPG, GIF, WEBP, MP4, WEBM) can be attached.';
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `File exceeds the 40 MB limit (${formatBytes(file.size)}).`;
  }
  return null;
}

const VALID_TYPES = new Set<EntryType>(['image', 'video', 'link', 'text']);

export interface ParsedImportResult {
  validEntries: Array<Omit<InspirationItem, 'blobId'> & { blobDataUrl?: string | null }>;
  customCategories: Category[];
  skippedCount: number;
  error?: string;
}

export function validateArchiveImport(rawJson: string): ParsedImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      validEntries: [],
      customCategories: [],
      skippedCount: 0,
      error: 'Invalid JSON syntax. Please choose a valid Inspira JSON export.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      validEntries: [],
      customCategories: [],
      skippedCount: 0,
      error: 'Archive root must be a JSON object.',
    };
  }

  const obj = parsed as Partial<InspiraExportPayload> & { entries?: unknown[] };
  if (!Array.isArray(obj.entries)) {
    return {
      validEntries: [],
      customCategories: [],
      skippedCount: 0,
      error: 'Missing "entries" array in archive payload.',
    };
  }

  const validEntries: ParsedImportResult['validEntries'] = [];
  let skippedCount = 0;

  for (const rawEntry of obj.entries) {
    if (!rawEntry || typeof rawEntry !== 'object') {
      skippedCount += 1;
      continue;
    }
    const item = rawEntry as Record<string, unknown>;
    const type = VALID_TYPES.has(item.type as EntryType) ? (item.type as EntryType) : null;
    if (!type) {
      skippedCount += 1;
      continue;
    }

    const rawUrl = typeof item.url === 'string' ? item.url.trim() : '';
    const urlCheck = validateSourceUrl(rawUrl, true);
    if (rawUrl && !urlCheck.valid) {
      skippedCount += 1;
      continue;
    }

    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const description = typeof item.description === 'string' ? item.description.trim() : '';
    const blobDataUrl =
      typeof item.blobDataUrl === 'string' && item.blobDataUrl.startsWith('data:')
        ? item.blobDataUrl
        : null;

    if (!title && !description && !urlCheck.normalized && !blobDataUrl) {
      skippedCount += 1;
      continue;
    }

    const tags = Array.isArray(item.tags)
      ? item.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 10)
      : [];

    validEntries.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : generateId('insp'),
      type,
      title: title || (urlCheck.normalized ? getDomain(urlCheck.normalized) : 'Untitled'),
      description,
      url: urlCheck.normalized,
      category: typeof item.category === 'string' && item.category.trim() ? item.category.trim() : 'abstract',
      tags,
      favorite: Boolean(item.favorite),
      createdAt: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
      updatedAt: typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt) ? item.updatedAt : undefined,
      blobDataUrl,
    });
  }

  const customCategories: Category[] = Array.isArray(obj.customCategories)
    ? obj.customCategories
        .filter(
          (cat): cat is Category =>
            Boolean(cat && typeof cat === 'object' && typeof cat.id === 'string' && typeof cat.name === 'string'),
        )
        .map((cat) => ({
          id: cat.id,
          name: cat.name.trim().slice(0, 32),
          icon: cat.icon || 'star',
          custom: true,
        }))
    : [];

  return { validEntries, customCategories, skippedCount };
}
