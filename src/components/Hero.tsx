import type { InspirationItem } from '../types/inspira';
import { Icon } from './Icon';

interface HeroProps {
  items: InspirationItem[];
  onCapture: () => void;
  onBrowse: () => void;
}

export function Hero({ items, onCapture, onBrowse }: HeroProps) {
  const totalCount = items.length;
  const favCount = items.filter((i) => i.favorite).length;
  const usedCategories = new Set(items.map((i) => i.category)).size;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weekCount = items.filter((i) => i.createdAt > weekAgo).length;

  return (
    <section className="hero">
      <div className="hero-badge">
        <span className="dot" />
        The Inspira Archive
      </div>
      <h1>
        A Living Map Of
        <br />
        Your Creative
        <br />
        <em>Universe</em>
      </h1>
      <p className="hero-sub">
        See every spark, every reference, every thread of thought — collected continuously and kept
        in one place you can actually return to.
      </p>
      <div className="hero-actions">
        <button type="button" className="btn btn-solid" onClick={onCapture}>
          <Icon name="plus" />
          Capture Inspiration
        </button>
        <button type="button" className="btn btn-outline" onClick={onBrowse}>
          <Icon name="search" />
          Browse Archive
        </button>
      </div>
      <div className="hero-meta">
        <div className="hero-stat">
          <span className="n">{totalCount}</span>
          <span className="l">Entries</span>
        </div>
        <div className="hero-stat">
          <span className="n">{usedCategories}</span>
          <span className="l">Categories</span>
        </div>
        <div className="hero-stat">
          <span className="n">{favCount}</span>
          <span className="l">Favorites</span>
        </div>
        <div className="hero-stat">
          <span className="n">{weekCount}</span>
          <span className="l">This week</span>
        </div>
      </div>
    </section>
  );
}
