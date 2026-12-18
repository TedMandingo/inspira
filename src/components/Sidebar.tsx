import type { Category, FilterValue, InspirationItem, ThemeMode } from '../types/inspira';
import { Icon } from './Icon';

interface SidebarProps {
  open: boolean;
  activeFilter: FilterValue;
  items: InspirationItem[];
  categories: Category[];
  theme: ThemeMode;
  onCloseMobile: () => void;
  onSelectFilter: (filter: FilterValue) => void;
  onToggleTheme: () => void;
  onExport: () => void;
  onOpenImport: () => void;
  onOpenCreateCategory: () => void;
  onRequestDeleteCategory: (cat: Category) => void;
}

const LIBRARY_FILTERS: Array<{
  filter: Exclude<FilterValue, `cat:${string}`>;
  label: string;
  icon: 'grid' | 'heart' | 'image' | 'video' | 'link' | 'text';
}> = [
  { filter: 'all', label: 'All Inspirs', icon: 'grid' },
  { filter: 'favorites', label: 'Favorites', icon: 'heart' },
  { filter: 'image', label: 'Images', icon: 'image' },
  { filter: 'video', label: 'Video', icon: 'video' },
  { filter: 'link', label: 'Links', icon: 'link' },
  { filter: 'text', label: 'Ideas', icon: 'text' },
];

export function Sidebar({
  open,
  activeFilter,
  items,
  categories,
  theme,
  onCloseMobile,
  onSelectFilter,
  onToggleTheme,
  onExport,
  onOpenImport,
  onOpenCreateCategory,
  onRequestDeleteCategory,
}: SidebarProps) {
  const counts: Record<string, number> = {
    all: items.length,
    favorites: items.filter((i) => i.favorite).length,
    image: items.filter((i) => i.type === 'image').length,
    video: items.filter((i) => i.type === 'video').length,
    link: items.filter((i) => i.type === 'link').length,
    text: items.filter((i) => i.type === 'text').length,
  };

  const catCounts = new Map<string, number>();
  for (const item of items) {
    catCounts.set(item.category, (catCounts.get(item.category) ?? 0) + 1);
  }

  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Archive navigation">
        <div className="sb-group">
          <div className="sb-label">Library</div>
          {LIBRARY_FILTERS.map((entry) => (
            <button
              key={entry.filter}
              type="button"
              className={`nav-item ${activeFilter === entry.filter ? 'active' : ''}`}
              onClick={() => onSelectFilter(entry.filter)}
            >
              <span className="nav-icon">
                <Icon name={entry.icon} />
              </span>
              <span className="nav-label">{entry.label}</span>
              <span className="nav-count">{counts[entry.filter] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="sb-group">
          <div className="sb-label">
            <span>Categories</span>
            <button
              type="button"
              className="sb-add-cat"
              onClick={onOpenCreateCategory}
              title="New custom category"
              aria-label="Create custom category"
            >
              <Icon name="plus" />
            </button>
          </div>
          <div id="category-nav">
            {categories.map((cat) => {
              const filterKey: FilterValue = `cat:${cat.id}`;
              const count = catCounts.get(cat.id) ?? 0;
              return (
                <div key={cat.id} className="cat-nav-row">
                  <button
                    type="button"
                    className={`nav-item ${activeFilter === filterKey ? 'active' : ''}`}
                    onClick={() => onSelectFilter(filterKey)}
                  >
                    <span className="nav-icon">
                      <Icon name={cat.icon} />
                    </span>
                    <span className="nav-label">{cat.name}</span>
                    <span className="nav-count">{count || ''}</span>
                  </button>
                  {cat.custom && (
                    <button
                      type="button"
                      className="cat-del-btn"
                      title={`Delete ${cat.name}`}
                      aria-label={`Delete category ${cat.name}`}
                      onClick={() => onRequestDeleteCategory(cat)}
                    >
                      <Icon name="close" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="sb-foot">
          <button type="button" className="sb-btn" onClick={onToggleTheme}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button type="button" className="sb-btn" onClick={onOpenImport}>
            <Icon name="upload" />
            <span>Import archive</span>
          </button>
          <button type="button" className="sb-btn" onClick={onExport}>
            <Icon name="download" />
            <span>Export archive</span>
          </button>
        </div>
      </aside>
      <div
        className={`scrim ${open ? 'on' : ''}`}
        onClick={onCloseMobile}
        aria-hidden={!open}
      />
    </>
  );
}
