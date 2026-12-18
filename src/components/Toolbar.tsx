import type { RefObject } from 'react';
import type { SortMode, ViewMode } from '../types/inspira';
import { Icon } from './Icon';

interface ToolbarProps {
  search: string;
  sortMode: SortMode;
  viewMode: ViewMode;
  searchInputRef: RefObject<HTMLInputElement | null>;
  toolbarRef: RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onSortChange: (sort: SortMode) => void;
  onViewChange: (mode: ViewMode) => void;
  onOpenMenu: () => void;
  onNewEntry: () => void;
}

export function Toolbar({
  search,
  sortMode,
  viewMode,
  searchInputRef,
  toolbarRef,
  onSearchChange,
  onSortChange,
  onViewChange,
  onOpenMenu,
  onNewEntry,
}: ToolbarProps) {
  return (
    <div className="toolbar" ref={toolbarRef}>
      <button
        type="button"
        className="menu-btn"
        aria-label="Open navigation"
        onClick={onOpenMenu}
      >
        <Icon name="menu" />
      </button>

      <div className="field">
        <Icon name="search" />
        <input
          ref={searchInputRef}
          type="text"
          id="search-input"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search titles, notes, sources, tags, categories…"
          autoComplete="off"
          aria-label="Search archive"
        />
        {search ? (
          <button
            type="button"
            className="field-clear"
            aria-label="Clear search"
            onClick={() => onSearchChange('')}
          >
            <Icon name="close" />
          </button>
        ) : (
          <span className="kbd">⌘K</span>
        )}
      </div>

      <div className="tb-right">
        <select
          className="sort-select"
          aria-label="Sort entries"
          value={sortMode}
          onChange={(e) => onSortChange(e.target.value as SortMode)}
        >
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
          <option value="title">Sort: Title A–Z</option>
          <option value="favorites">Sort: Favorites</option>
        </select>

        <div className="view-toggle">
          <button
            type="button"
            className={viewMode === 'grid' ? 'on' : ''}
            title="Grid view"
            aria-label="Grid view"
            onClick={() => onViewChange('grid')}
          >
            <Icon name="view-grid" />
          </button>
          <button
            type="button"
            className={viewMode === 'list' ? 'on' : ''}
            title="List view"
            aria-label="List view"
            onClick={() => onViewChange('list')}
          >
            <Icon name="view-list" />
          </button>
        </div>

        <button type="button" className="btn btn-solid" onClick={onNewEntry}>
          <Icon name="plus" />
          New Entry
        </button>
      </div>
    </div>
  );
}
