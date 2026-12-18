import type { Category, IconKey } from '../types/inspira';

export const ICON_KEYS: IconKey[] = [
  'grid',
  'type',
  'camera',
  'brush',
  'building',
  'sofa',
  'shirt',
  'music',
  'film',
  'leaf',
  'plane',
  'food',
  'chip',
  'game',
  'mask',
  'quote',
  'scissors',
  'chart',
  'star',
  'spiral',
];

export const BUILTIN_CATEGORIES: Category[] = [
  { id: 'design', name: 'Design', icon: 'grid' },
  { id: 'typography', name: 'Typography', icon: 'type' },
  { id: 'photography', name: 'Photography', icon: 'camera' },
  { id: 'illustration', name: 'Illustration', icon: 'brush' },
  { id: 'architecture', name: 'Architecture', icon: 'building' },
  { id: 'interior', name: 'Interior', icon: 'sofa' },
  { id: 'fashion', name: 'Fashion', icon: 'shirt' },
  { id: 'music', name: 'Music', icon: 'music' },
  { id: 'film', name: 'Film & Cinema', icon: 'film' },
  { id: 'nature', name: 'Nature', icon: 'leaf' },
  { id: 'travel', name: 'Travel', icon: 'plane' },
  { id: 'food', name: 'Food & Drink', icon: 'food' },
  { id: 'tech', name: 'Technology', icon: 'chip' },
  { id: 'games', name: 'Games', icon: 'game' },
  { id: 'art', name: 'Fine Art', icon: 'mask' },
  { id: 'quotes', name: 'Quotes', icon: 'quote' },
  { id: 'crafts', name: 'Crafts & DIY', icon: 'scissors' },
  { id: 'business', name: 'Business', icon: 'chart' },
  { id: 'lifestyle', name: 'Lifestyle', icon: 'star' },
  { id: 'abstract', name: 'Abstract', icon: 'spiral' },
];

export function slugifyCategoryId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `cat-${Date.now().toString(36)}`;
}

export function buildCategoryMap(categories: Category[]): Record<string, Category> {
  return Object.fromEntries(categories.map((cat) => [cat.id, cat]));
}
