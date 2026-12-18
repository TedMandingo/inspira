import { useEffect, useState } from 'react';
import type { FilterValue } from '../types/inspira';
import { Icon } from './Icon';

interface TopRailProps {
  activeFilter: FilterValue;
  logCount: number;
  onSelectFilter: (filter: FilterValue) => void;
  onOpenConsole: () => void;
}

const RAIL_ITEMS: Array<{ filter: Exclude<FilterValue, `cat:${string}`>; label: string }> = [
  { filter: 'all', label: 'Archive.page' },
  { filter: 'favorites', label: 'Favorites.section' },
  { filter: 'image', label: 'Images.section' },
  { filter: 'video', label: 'Video.section' },
  { filter: 'link', label: 'Links.section' },
  { filter: 'text', label: 'Ideas.section' },
];

function formatClock(now: Date): string {
  const datePart = now
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
    .toUpperCase();
  return `${datePart} · ${now.toTimeString().slice(0, 8)}`;
}

export function TopRail({
  activeFilter,
  logCount,
  onSelectFilter,
  onOpenConsole,
}: TopRailProps) {
  const [clock, setClock] = useState<string>(() => formatClock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatClock(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="rail">
      <button
        type="button"
        className="rail-brand"
        onClick={() => onSelectFilter('all')}
        title="Inspira Home"
      >
        <span className="rail-mark">
          <Icon name="brand" />
        </span>
        <span>Inspira</span>
      </button>

      <nav className="rail-links" aria-label="Primary sections">
        {RAIL_ITEMS.map((item) => (
          <button
            key={item.filter}
            type="button"
            className={`rail-link ${activeFilter === item.filter ? 'active' : ''}`}
            onClick={() => onSelectFilter(item.filter)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="rail-right">
        <span className="rail-clock" aria-label="Current local time">
          {clock}
        </span>
        <button
          type="button"
          className="rail-console"
          onClick={onOpenConsole}
          aria-label="Open archive console"
        >
          <Icon name="console" />
          <span>Console.log</span>
          {logCount > 0 && <span className="rail-console-count">{logCount}</span>}
        </button>
      </div>
    </header>
  );
}
