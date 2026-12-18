import type { InspirationItem } from '../types/inspira';

interface SeedDraft {
  type: InspirationItem['type'];
  title: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  favorite: boolean;
  daysAgo: number;
}

const DEMO_DRAFTS: SeedDraft[] = [
  {
    type: 'image',
    title: 'Mountain Layers at Dawn',
    description: 'Incredible use of atmospheric perspective and layered silhouettes.',
    url: '/media/mountain-layers.webp',
    category: 'photography',
    tags: ['landscape', 'atmosphere', 'dawn'],
    favorite: true,
    daysAgo: 1,
  },
  {
    type: 'image',
    title: 'Minimalist Poster Series',
    description: 'Negative space done right. The typography integration is seamless.',
    url: '/media/minimalist-poster.webp',
    category: 'design',
    tags: ['poster', 'minimal', 'grid'],
    favorite: true,
    daysAgo: 2,
  },
  {
    type: 'image',
    title: 'Brutalist Concrete Forms',
    description: 'The raw texture and geometric repetition create a powerful rhythm.',
    url: '/media/brutalist-concrete.webp',
    category: 'architecture',
    tags: ['brutalism', 'concrete', 'geometry'],
    favorite: false,
    daysAgo: 3,
  },
  {
    type: 'image',
    title: 'Soft Interior Palette',
    description: 'Warm tones, natural light, and organic materials — a perfect calm space.',
    url: '/media/soft-interior.webp',
    category: 'interior',
    tags: ['warmth', 'light', 'spatial'],
    favorite: false,
    daysAgo: 4,
  },
  {
    type: 'image',
    title: 'Street Style Color Blocking',
    description: 'Bold color combinations that push boundaries while staying wearable.',
    url: '/media/street-style.webp',
    category: 'fashion',
    tags: ['palette', 'editorial', 'silhouette'],
    favorite: false,
    daysAgo: 5,
  },
  {
    type: 'image',
    title: 'Abstract Paint Textures',
    description: 'The way the paint cracks and peels creates an organic, unrepeatable pattern.',
    url: '/media/abstract-paint.webp',
    category: 'art',
    tags: ['texture', 'pigment', 'tactile'],
    favorite: true,
    daysAgo: 5,
  },
  {
    type: 'image',
    title: 'Forest Light Rays',
    description: "God rays through the canopy — nature's own lighting design.",
    url: '/media/forest-light.webp',
    category: 'nature',
    tags: ['lighting', 'canopy', 'volumetric'],
    favorite: false,
    daysAgo: 6,
  },
  {
    type: 'image',
    title: 'Neon City Night',
    description: 'The reflections on wet pavement create a cyberpunk aesthetic.',
    url: '/media/neon-city.webp',
    category: 'photography',
    tags: ['night', 'neon', 'reflections'],
    favorite: true,
    daysAgo: 7,
  },
  {
    type: 'image',
    title: 'Geometric Tile Patterns',
    description: 'Islamic geometric art — mathematical precision meeting spiritual beauty.',
    url: '/media/geometric-tiles.webp',
    category: 'art',
    tags: ['tessellation', 'pattern', 'craft'],
    favorite: false,
    daysAgo: 8,
  },
  {
    type: 'image',
    title: 'Coffee Shop Typography',
    description: 'The hand-lettered menu board is a masterclass in casual serif work.',
    url: '/media/coffee-typography.webp',
    category: 'typography',
    tags: ['lettering', 'serif', 'signage'],
    favorite: false,
    daysAgo: 9,
  },
  {
    type: 'link',
    title: 'Refactoring UI',
    description: 'Excellent resource for learning how to make interfaces look designed, not just functional.',
    url: 'https://www.refactoringui.com/',
    category: 'design',
    tags: ['ui', 'systems', 'hierarchy'],
    favorite: true,
    daysAgo: 10,
  },
  {
    type: 'link',
    title: 'Awwwards Collections',
    description: 'Always my go-to for cutting-edge web design inspiration.',
    url: 'https://www.awwwards.com/websites/',
    category: 'design',
    tags: ['web', 'motion', 'showcase'],
    favorite: false,
    daysAgo: 11,
  },
  {
    type: 'text',
    title: 'Constraint Breeds Creativity',
    description:
      'Working within tight limitations often produces the most innovative solutions. When you remove options, you force creative problem-solving.',
    url: '',
    category: 'quotes',
    tags: ['process', 'mindset'],
    favorite: false,
    daysAgo: 11,
  },
  {
    type: 'text',
    title: 'Color Palette Idea: Earth & Sky',
    description:
      'Terracotta #C66B3D, Sage #B2AC88, Cream #F5E6D3, Deep Navy #1B2A41. Grounded but with a lift.',
    url: '',
    category: 'design',
    tags: ['palette', 'hex', 'brand'],
    favorite: false,
    daysAgo: 12,
  },
  {
    type: 'image',
    title: 'Game Environment Concept',
    description: 'Atmospheric world-building with incredible depth and mood.',
    url: '/media/game-environment.webp',
    category: 'games',
    tags: ['environment', 'mood', 'concept'],
    favorite: false,
    daysAgo: 13,
  },
  {
    type: 'image',
    title: 'Plated Dessert Art',
    description: 'Food as fine art — the composition, color, and negative space.',
    url: '/media/plated-dessert.webp',
    category: 'food',
    tags: ['plating', 'composition', 'editorial'],
    favorite: false,
    daysAgo: 14,
  },
];

export function createDemoSeedItems(now = Date.now()): InspirationItem[] {
  const dayMs = 24 * 60 * 60 * 1000;
  return DEMO_DRAFTS.map((draft, index) => ({
    id: `insp_seed_${String(index + 1).padStart(2, '0')}`,
    type: draft.type,
    title: draft.title,
    description: draft.description,
    url: draft.url,
    category: draft.category,
    tags: [...draft.tags],
    favorite: draft.favorite,
    createdAt: now - draft.daysAgo * dayMs - index * 1000,
    blobId: null,
  }));
}
