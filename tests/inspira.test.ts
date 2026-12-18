import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { BUILTIN_CATEGORIES, slugifyCategoryId } from '../src/data/categories.ts';
import { createDemoSeedItems } from '../src/data/seedData.ts';
import { entryToHash, filterToHash, parseHashRoute } from '../src/utils/routing.ts';
import {
  getDomain,
  isSafeDisplayUrl,
  parseTagsInput,
  parseVideoUrl,
  validateArchiveImport,
  validateSourceUrl,
} from '../src/utils/validation.ts';

test('demo seed data uses local media assets that all exist on disk', () => {
  const items = createDemoSeedItems(1_700_000_000_000);
  assert.equal(items.length, 16);

  const imageItems = items.filter((item) => item.type === 'image');
  assert.equal(imageItems.length, 12);

  for (const item of imageItems) {
    assert.ok(item.url.startsWith('/media/'), `expected local /media/ path, got ${item.url}`);
    const assetPath = path.join(process.cwd(), 'public', item.url.replace(/^\//, ''));
    assert.ok(fs.existsSync(assetPath), `missing localized media file: ${assetPath}`);
  }
});

test('URL validation accepts safe URLs and rejects dangerous schemes', () => {
  assert.equal(validateSourceUrl('https://example.com/ref.png').valid, true);
  assert.equal(validateSourceUrl('/media/mountain-layers.webp').valid, true);
  assert.equal(validateSourceUrl('javascript:alert(1)').valid, false);
  assert.equal(validateSourceUrl('not a url').valid, false);
  assert.equal(isSafeDisplayUrl('javascript:alert(1)'), false);
  assert.equal(isSafeDisplayUrl('https://www.refactoringui.com/'), true);
  assert.equal(getDomain('https://www.awwwards.com/websites/'), 'awwwards.com');
});

test('video parser recognizes YouTube, Vimeo, and direct video URLs', () => {
  const yt = parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.deepEqual(yt, {
    kind: 'youtube',
    videoId: 'dQw4w9WgXcQ',
    embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
  });

  const vm = parseVideoUrl('https://vimeo.com/123456789');
  assert.deepEqual(vm, {
    kind: 'vimeo',
    videoId: '123456789',
    embedUrl: 'https://player.vimeo.com/video/123456789',
  });

  const direct = parseVideoUrl('https://cdn.example.com/clip.mp4');
  assert.deepEqual(direct, {
    kind: 'video',
    src: 'https://cdn.example.com/clip.mp4',
  });
});

test('tag parser deduplicates, trims, lowercases, and strips leading hashes', () => {
  assert.deepEqual(parseTagsInput(' #Palette, grid, palette,  Motion  '), [
    'palette',
    'grid',
    'motion',
  ]);
});

test('routing parses archive, category, entry, and unknown 404 routes accurately', () => {
  const validCats = new Set(BUILTIN_CATEGORIES.map((c) => c.id));

  assert.deepEqual(parseHashRoute('', validCats), { kind: 'filter', filter: 'all' });
  assert.deepEqual(parseHashRoute('#/favorites', validCats), {
    kind: 'filter',
    filter: 'favorites',
  });
  assert.deepEqual(parseHashRoute(filterToHash('cat:typography'), validCats), {
    kind: 'filter',
    filter: 'cat:typography',
  });
  assert.deepEqual(parseHashRoute(entryToHash('insp_seed_01'), validCats), {
    kind: 'entry',
    entryId: 'insp_seed_01',
  });
  assert.deepEqual(parseHashRoute('#/category/nonexistent', validCats), {
    kind: 'not-found',
    rawHash: '#/category/nonexistent',
  });
  assert.deepEqual(parseHashRoute('#/unknown-route', validCats), {
    kind: 'not-found',
    rawHash: '#/unknown-route',
  });
});

test('archive import validation filters unsafe URLs and malformed rows', () => {
  const payload = JSON.stringify({
    app: 'Inspira',
    customCategories: [{ id: 'motion', name: 'Motion', icon: 'film' }],
    entries: [
      {
        id: 'ok-1',
        type: 'link',
        title: 'Valid Link',
        description: 'Helpful reference',
        url: 'https://example.com',
        category: 'design',
        tags: ['ui'],
        favorite: true,
        createdAt: 1700000000000,
      },
      {
        id: 'bad-xss',
        type: 'link',
        title: 'Bad Link',
        url: 'javascript:alert(1)',
        category: 'design',
      },
      {
        id: 'bad-type',
        type: 'audio',
        title: 'Unsupported type',
      },
    ],
  });

  const result = validateArchiveImport(payload);
  assert.equal(result.error, undefined);
  assert.equal(result.validEntries.length, 1);
  assert.equal(result.skippedCount, 2);
  assert.equal(result.customCategories.length, 1);
  assert.equal(slugifyCategoryId('Motion Systems!'), 'motion-systems');
});
