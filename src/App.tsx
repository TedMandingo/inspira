import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AddEditModal, type SaveInspirationDraft } from './components/AddEditModal';
import { CategoryModal } from './components/CategoryModal';
import { ConfirmModal, type ConfirmDialogState } from './components/ConfirmModal';
import { ConsoleDrawer } from './components/ConsoleDrawer';
import { DetailModal } from './components/DetailModal';
import { EmptyState } from './components/EmptyState';
import { EntryCard } from './components/EntryCard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Hero } from './components/Hero';
import { ImportModal } from './components/ImportModal';
import { NotFoundState } from './components/NotFoundState';
import { PaginationBar } from './components/PaginationBar';
import { Sidebar } from './components/Sidebar';
import { SkeletonGrid } from './components/SkeletonGrid';
import { ToastStack } from './components/ToastStack';
import { Toolbar } from './components/Toolbar';
import { TopRail } from './components/TopRail';
import { BUILTIN_CATEGORIES, buildCategoryMap, slugifyCategoryId } from './data/categories';
import { createDemoSeedItems } from './data/seedData';
import type {
  ActivityLogEntry,
  Category,
  FilterValue,
  IconKey,
  InspiraExportPayload,
  InspirationItem,
  SortMode,
  StorageStats,
  ThemeMode,
  ToastMessage,
  ViewMode,
} from './types/inspira';
import {
  blobToDataUrl,
  dataUrlToBlob,
  dbClearBlobs,
  dbClearItems,
  dbDeleteBlob,
  dbDeleteCustomCategory,
  dbDeleteItem,
  dbGetAllItems,
  dbGetBlob,
  dbGetCustomCategories,
  dbGetStorageStats,
  dbPutBlob,
  dbPutCustomCategory,
  dbPutItem,
  openDB,
} from './utils/db';
import { entryToHash, filterToHash, parseHashRoute } from './utils/routing';
import { generateId, type ParsedImportResult } from './utils/validation';

const HEADERS: Record<Exclude<FilterValue, `cat:${string}`>, [string, string]> = {
  all: ['All Inspirs', 'Every creative spark in your archive'],
  favorites: ['Favorites', 'The entries you keep coming back to'],
  image: ['Images', 'Visual references and still frames'],
  video: ['Video', 'Motion, sequence and film'],
  link: ['Links', 'Sources worth a second visit'],
  text: ['Ideas', 'Fragments, notes and half-thoughts'],
};

const SEEDED_FLAG = 'inspira-seeded';

export function App() {
  const [items, setItems] = useState<InspirationItem[]>([]);
  const [customCategories, setCustomCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [notFoundRoute, setNotFoundRoute] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem('inspira-view');
    return saved === 'list' ? 'list' : 'grid';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('inspira-theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(() => {
    const raw = Number(localStorage.getItem('inspira-page-size'));
    return [12, 24, 48, 1000].includes(raw) ? raw : 12;
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InspirationItem | null>(null);
  const [detailItem, setDetailItem] = useState<InspirationItem | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [storageStats, setStorageStats] = useState<StorageStats>({
    entryCount: 0,
    blobCount: 0,
    blobBytes: 0,
    customCategoryCount: 0,
  });

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  const categories = useMemo(
    () => [...BUILTIN_CATEGORIES, ...customCategories],
    [customCategories],
  );
  const categoryMap = useMemo(() => buildCategoryMap(categories), [categories]);
  const validCategoryIds = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);

  const addLog = useCallback((action: string, detail: string, level: 'info' | 'warn' = 'info') => {
    setLogs((prev) => [
      { id: generateId('log'), timestamp: Date.now(), action, detail, level },
      ...prev.slice(0, 49),
    ]);
  }, []);

  const showToast = useCallback((text: string, kind: 'info' | 'warn' = 'info') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const stats = await dbGetStorageStats();
      setStorageStats(stats);
    } catch {
      // ignore non-fatal stats failure
    }
  }, []);

  const loadArchive = useCallback(async () => {
    setLoading(true);
    try {
      await openDB();
      const [loadedItems, loadedCats] = await Promise.all([
        dbGetAllItems(),
        dbGetCustomCategories(),
      ]);

      let finalItems = loadedItems;
      if (finalItems.length === 0 && !localStorage.getItem(SEEDED_FLAG)) {
        const seeded = createDemoSeedItems();
        await Promise.all(seeded.map((item) => dbPutItem(item)));
        localStorage.setItem(SEEDED_FLAG, '1');
        finalItems = seeded;
        addLog('seed', `Initialized archive with ${seeded.length} local demo entries`);
      } else {
        addLog('sync', `Loaded ${finalItems.length} entries from IndexedDB`);
      }

      setCustomCategories(loadedCats);
      setItems(finalItems);
      await refreshStats();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to initialize IndexedDB';
      addLog('error', msg, 'warn');
      showToast('Failed to open local database', 'warn');
    } finally {
      setLoading(false);
    }
  }, [addLog, refreshStats, showToast]);

  useEffect(() => {
    void loadArchive();
  }, [loadArchive]);

  // Apply theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('inspira-theme', theme);
  }, [theme]);

  // Hash route sync
  useEffect(() => {
    if (loading) return;

    const applyHash = () => {
      const result = parseHashRoute(window.location.hash, validCategoryIds);
      if (result.kind === 'filter') {
        setNotFoundRoute(null);
        setFilter(result.filter);
        setDetailItem(null);
      } else if (result.kind === 'entry') {
        const found = items.find((i) => i.id === result.entryId);
        if (found) {
          setNotFoundRoute(null);
          setDetailItem(found);
        } else {
          setDetailItem(null);
          setNotFoundRoute(window.location.hash);
        }
      } else {
        setDetailItem(null);
        setNotFoundRoute(result.rawHash);
      }
    };

    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [loading, items, validCategoryIds]);

  // Reset pagination when filters/search/sort change
  useEffect(() => {
    setPage(1);
  }, [filter, search, sortMode]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDialog) {
          setConfirmDialog(null);
        } else if (categoryModalOpen) {
          setCategoryModalOpen(false);
        } else if (importModalOpen) {
          setImportModalOpen(false);
        } else if (consoleOpen) {
          setConsoleOpen(false);
        } else if (addModalOpen) {
          setAddModalOpen(false);
          setEditingItem(null);
        } else if (detailItem) {
          setDetailItem(null);
          window.location.hash = filterToHash(filter);
        } else {
          setMobileMenuOpen(false);
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setEditingItem(null);
        setAddModalOpen(true);
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addModalOpen, categoryModalOpen, confirmDialog, consoleOpen, detailItem, filter, importModalOpen]);

  const navigateFilter = (nextFilter: FilterValue) => {
    setNotFoundRoute(null);
    setFilter(nextFilter);
    setDetailItem(null);
    setMobileMenuOpen(false);
    window.location.hash = filterToHash(nextFilter);
  };

  const openDetailModal = (item: InspirationItem) => {
    setNotFoundRoute(null);
    setDetailItem(item);
    window.location.hash = entryToHash(item.id);
  };

  const closeDetailModal = () => {
    setDetailItem(null);
    window.location.hash = filterToHash(filter);
  };

  const handleSaveEntry = async (draft: SaveInspirationDraft) => {
    const existing = draft.id ? items.find((i) => i.id === draft.id) : undefined;
    let nextBlobId: string | null = draft.keepBlobId;

    if (draft.pendingFile) {
      nextBlobId = generateId('blob');
      await dbPutBlob(nextBlobId, draft.pendingFile);
      if (existing?.blobId && existing.blobId !== nextBlobId) {
        await dbDeleteBlob(existing.blobId);
      }
    } else if (existing?.blobId && existing.blobId !== nextBlobId) {
      // Old blob was replaced with a URL or removed
      await dbDeleteBlob(existing.blobId);
    }

    const savedItem: InspirationItem = {
      id: existing ? existing.id : generateId('insp'),
      type: draft.type,
      title: draft.title,
      description: draft.description,
      url: draft.url,
      category: draft.category,
      tags: draft.tags,
      favorite: existing ? existing.favorite : false,
      createdAt: existing ? existing.createdAt : Date.now(),
      updatedAt: existing ? Date.now() : undefined,
      blobId: nextBlobId,
    };

    await dbPutItem(savedItem);
    setItems((prev) =>
      existing
        ? prev.map((it) => (it.id === savedItem.id ? savedItem : it))
        : [savedItem, ...prev],
    );
    await refreshStats();

    setAddModalOpen(false);
    setEditingItem(null);

    if (existing) {
      addLog('update', `Updated "${savedItem.title}"`);
      showToast('Entry updated');
    } else {
      addLog('create', `Saved "${savedItem.title}" (${savedItem.type})`);
      showToast('Entry saved');
    }
  };

  const handleToggleFavorite = async (id: string) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    const updated: InspirationItem = { ...target, favorite: !target.favorite };
    await dbPutItem(updated);
    setItems((prev) => prev.map((i) => (i.id === id ? updated : i)));
    if (detailItem?.id === id) setDetailItem(updated);
    addLog('favorite', `${updated.favorite ? 'Starred' : 'Unstarred'} "${updated.title}"`);
    showToast(updated.favorite ? 'Added to favorites' : 'Removed from favorites');
  };

  const handleDuplicate = async (source: InspirationItem) => {
    let copiedBlobId: string | null = null;
    if (source.blobId) {
      const blob = await dbGetBlob(source.blobId);
      if (blob) {
        copiedBlobId = generateId('blob');
        await dbPutBlob(copiedBlobId, blob);
      }
    }
    const copy: InspirationItem = {
      ...source,
      id: generateId('insp'),
      title: `${source.title} (Copy)`,
      createdAt: Date.now(),
      updatedAt: undefined,
      blobId: copiedBlobId,
    };
    await dbPutItem(copy);
    setItems((prev) => [copy, ...prev]);
    await refreshStats();
    addLog('duplicate', `Duplicated "${source.title}"`);
    showToast('Entry duplicated');
  };

  const requestDeleteEntry = (item: InspirationItem) => {
    setConfirmDialog({
      title: 'Delete entry',
      message: `Delete "${item.title || 'this inspiration'}"? This cannot be undone.`,
      confirmLabel: 'Delete entry',
      danger: true,
      onConfirm: async () => {
        await dbDeleteItem(item.id);
        if (item.blobId) await dbDeleteBlob(item.blobId);
        setItems((prev) => prev.filter((i) => i.id !== item.id));
        if (detailItem?.id === item.id) closeDetailModal();
        await refreshStats();
        addLog('delete', `Deleted "${item.title}"`, 'warn');
        showToast('Entry deleted');
      },
    });
  };

  const handleExport = async () => {
    if (items.length === 0) {
      showToast('Nothing to export yet', 'warn');
      return;
    }

    const exportedEntries = await Promise.all(
      items.map(async ({ blobId, ...rest }) => {
        let blobDataUrl: string | null = null;
        let blobMime: string | null = null;
        if (blobId) {
          const blob = await dbGetBlob(blobId);
          if (blob) {
            blobMime = blob.type;
            blobDataUrl = await blobToDataUrl(blob);
          }
        }
        return { ...rest, blobDataUrl, blobMime };
      }),
    );

    const payload: InspiraExportPayload = {
      app: 'Inspira',
      version: 2,
      exportedAt: new Date().toISOString(),
      customCategories,
      entries: exportedEntries,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = `inspira-archive-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);

    addLog('export', `Exported ${exportedEntries.length} entries to JSON`);
    showToast(`Archive exported · ${exportedEntries.length} entries`);
  };

  const handleImport = async (parsed: ParsedImportResult, mode: 'merge' | 'replace') => {
    if (mode === 'replace') {
      await dbClearItems();
      await dbClearBlobs();
      for (const existingCustom of customCategories) {
        await dbDeleteCustomCategory(existingCustom.id);
      }
    }

    for (const cat of parsed.customCategories) {
      if (!BUILTIN_CATEGORIES.some((b) => b.id === cat.id)) {
        await dbPutCustomCategory(cat);
      }
    }

    const existingIds = mode === 'replace' ? new Set<string>() : new Set(items.map((i) => i.id));
    const importedItems: InspirationItem[] = [];

    for (const raw of parsed.validEntries) {
      if (mode === 'merge' && existingIds.has(raw.id)) continue;
      let blobId: string | null = null;
      if (raw.blobDataUrl) {
        const blob = await dataUrlToBlob(raw.blobDataUrl);
        blobId = generateId('blob');
        await dbPutBlob(blobId, blob);
      }
      const nextItem: InspirationItem = {
        id: raw.id,
        type: raw.type,
        title: raw.title,
        description: raw.description,
        url: raw.url,
        category: raw.category,
        tags: raw.tags,
        favorite: raw.favorite,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
        blobId,
      };
      await dbPutItem(nextItem);
      importedItems.push(nextItem);
    }

    localStorage.setItem(SEEDED_FLAG, '1');
    const [allItems, allCustom] = await Promise.all([
      dbGetAllItems(),
      dbGetCustomCategories(),
    ]);
    setItems(allItems);
    setCustomCategories(allCustom);
    await refreshStats();

    addLog(
      'import',
      `Imported ${importedItems.length} entries (${mode})${parsed.skippedCount ? `, skipped ${parsed.skippedCount}` : ''}`,
    );
    showToast(`Imported ${importedItems.length} entries`);
  };

  const handleCreateCategory = async (name: string, icon: IconKey) => {
    const baseId = slugifyCategoryId(name);
    const id = validCategoryIds.has(baseId) ? `${baseId}-${Date.now().toString(36)}` : baseId;
    const category: Category = { id, name, icon, custom: true };
    await dbPutCustomCategory(category);
    setCustomCategories((prev) => [...prev, category]);
    await refreshStats();
    addLog('category', `Created custom category "${name}"`);
    showToast(`Category "${name}" created`);
  };

  const requestDeleteCategory = (cat: Category) => {
    setConfirmDialog({
      title: 'Delete category',
      message: `Delete custom category "${cat.name}"? Entries in this category will be reassigned to Abstract.`,
      confirmLabel: 'Delete category',
      danger: true,
      onConfirm: async () => {
        await dbDeleteCustomCategory(cat.id);
        const affected = items.filter((i) => i.category === cat.id);
        await Promise.all(
          affected.map((item) => dbPutItem({ ...item, category: 'abstract' })),
        );
        setCustomCategories((prev) => prev.filter((c) => c.id !== cat.id));
        setItems((prev) =>
          prev.map((i) => (i.category === cat.id ? { ...i, category: 'abstract' } : i)),
        );
        if (filter === `cat:${cat.id}`) navigateFilter('all');
        await refreshStats();
        addLog('category', `Deleted custom category "${cat.name}"`, 'warn');
        showToast(`Deleted "${cat.name}"`);
      },
    });
  };

  const requestResetDemo = () => {
    setConfirmDialog({
      title: 'Reset demo archive',
      message:
        'Restore the 16 curated Inspira demo entries? Existing items will remain unless their IDs collide.',
      confirmLabel: 'Restore demo entries',
      onConfirm: async () => {
        const seeded = createDemoSeedItems();
        await Promise.all(seeded.map((item) => dbPutItem(item)));
        localStorage.setItem(SEEDED_FLAG, '1');
        const reloaded = await dbGetAllItems();
        setItems(reloaded);
        await refreshStats();
        addLog('seed', 'Restored 16 demo entries');
        showToast('Demo archive restored');
      },
    });
  };

  const requestClearArchive = () => {
    setConfirmDialog({
      title: 'Clear entire archive',
      message: 'Remove every entry and uploaded file from IndexedDB? This cannot be undone.',
      confirmLabel: 'Clear everything',
      danger: true,
      onConfirm: async () => {
        await Promise.all([dbClearItems(), dbClearBlobs()]);
        localStorage.setItem(SEEDED_FLAG, '1');
        setItems([]);
        await refreshStats();
        addLog('clear', 'Cleared all entries and blobs from IndexedDB', 'warn');
        showToast('Archive cleared');
      },
    });
  };

  const filteredItems = useMemo(() => {
    let list = items;
    if (filter === 'favorites') {
      list = list.filter((i) => i.favorite);
    } else if (
      filter === 'image' ||
      filter === 'video' ||
      filter === 'link' ||
      filter === 'text'
    ) {
      list = list.filter((i) => i.type === filter);
    } else if (filter.startsWith('cat:')) {
      const catId = filter.slice(4);
      list = list.filter((i) => i.category === catId);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter((i) => {
        const catName = (categoryMap[i.category]?.name || '').toLowerCase();
        return (
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.url.toLowerCase().includes(q) ||
          catName.includes(q) ||
          i.tags.some((t) => t.toLowerCase().includes(q))
        );
      });
    }

    const sorted = [...list];
    if (sortMode === 'newest') sorted.sort((a, b) => b.createdAt - a.createdAt);
    else if (sortMode === 'oldest') sorted.sort((a, b) => a.createdAt - b.createdAt);
    else if (sortMode === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortMode === 'favorites') {
      sorted.sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.createdAt - a.createdAt);
    }
    return sorted;
  }, [categoryMap, filter, items, search, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, pageSize, safePage]);

  const [sectionTitle, sectionSubtitle] = useMemo(() => {
    if (filter.startsWith('cat:')) {
      const cat = categoryMap[filter.slice(4)];
      if (cat) return [cat.name, `All ${cat.name.toLowerCase()} references in your archive`];
    }
    return HEADERS[filter as Exclude<FilterValue, `cat:${string}`>] ?? HEADERS.all;
  }, [categoryMap, filter]);

  return (
    <ErrorBoundary>
      <div className="scanfield" aria-hidden="true" />

      <TopRail
        activeFilter={filter}
        logCount={logs.length}
        onSelectFilter={navigateFilter}
        onOpenConsole={() => {
          void refreshStats();
          setConsoleOpen(true);
        }}
      />

      <div className="shell">
        <Sidebar
          open={mobileMenuOpen}
          activeFilter={filter}
          items={items}
          categories={categories}
          theme={theme}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onSelectFilter={navigateFilter}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onExport={() => void handleExport()}
          onOpenImport={() => setImportModalOpen(true)}
          onOpenCreateCategory={() => setCategoryModalOpen(true)}
          onRequestDeleteCategory={requestDeleteCategory}
        />

        <main className="main">
          <div className="wrap">
            <Hero
              items={items}
              onCapture={() => {
                setEditingItem(null);
                setAddModalOpen(true);
              }}
              onBrowse={() => {
                toolbarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />

            <Toolbar
              search={search}
              sortMode={sortMode}
              viewMode={viewMode}
              searchInputRef={searchInputRef}
              toolbarRef={toolbarRef}
              onSearchChange={setSearch}
              onSortChange={setSortMode}
              onViewChange={(mode) => {
                setViewMode(mode);
                localStorage.setItem('inspira-view', mode);
              }}
              onOpenMenu={() => setMobileMenuOpen(true)}
              onNewEntry={() => {
                setEditingItem(null);
                setAddModalOpen(true);
              }}
            />

            <div className="sec-head">
              <div>
                <h2>
                  <span className="slash">/</span>
                  <span>{notFoundRoute ? 'Not Found' : sectionTitle}</span>
                </h2>
                <div className="sec-desc">
                  {notFoundRoute ? 'Requested route could not be resolved' : sectionSubtitle}
                </div>
              </div>

              <div className="sec-head-right">
                {(filter !== 'all' || search.trim() !== '') && !notFoundRoute && (
                  <button
                    type="button"
                    className="filter-reset-pill"
                    onClick={() => {
                      setSearch('');
                      navigateFilter('all');
                    }}
                  >
                    Clear filter
                  </button>
                )}
                <div className="meta">
                  {filteredItems.length} {filteredItems.length === 1 ? 'entry' : 'entries'}
                </div>
              </div>
            </div>

            {notFoundRoute ? (
              <NotFoundState
                routeLabel={notFoundRoute}
                onBackHome={() => navigateFilter('all')}
              />
            ) : loading ? (
              <SkeletonGrid viewMode={viewMode} />
            ) : filteredItems.length === 0 ? (
              <EmptyState
                hasAnyItems={items.length > 0}
                onCreateFirst={() => {
                  setEditingItem(null);
                  setAddModalOpen(true);
                }}
                onResetFilters={() => {
                  setSearch('');
                  navigateFilter('all');
                }}
              />
            ) : (
              <>
                <div className={`masonry ${viewMode === 'list' ? 'list' : ''}`}>
                  {pagedItems.map((item, idx) => (
                    <EntryCard
                      key={item.id}
                      item={item}
                      index={(safePage - 1) * pageSize + idx}
                      category={categoryMap[item.category] ?? categoryMap.abstract ?? categories[0]}
                      onOpenDetail={openDetailModal}
                      onToggleFavorite={(id) => void handleToggleFavorite(id)}
                      onEdit={(target) => {
                        setEditingItem(target);
                        setAddModalOpen(true);
                      }}
                      onDelete={requestDeleteEntry}
                      onSelectTag={(tag) => setSearch(tag)}
                    />
                  ))}
                </div>

                <PaginationBar
                  page={safePage}
                  totalPages={totalPages}
                  pageSize={pageSize}
                  totalItems={filteredItems.length}
                  onPageChange={(nextPage) => {
                    setPage(nextPage);
                    toolbarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  onPageSizeChange={(nextSize) => {
                    setPageSize(nextSize);
                    setPage(1);
                    localStorage.setItem('inspira-page-size', String(nextSize));
                  }}
                />
              </>
            )}
          </div>
        </main>
      </div>

      <AddEditModal
        open={addModalOpen}
        editingItem={editingItem}
        categories={categories}
        onClose={() => {
          setAddModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveEntry}
        onNotify={showToast}
        onOpenCreateCategory={() => setCategoryModalOpen(true)}
      />

      <DetailModal
        item={detailItem}
        category={
          detailItem
            ? (categoryMap[detailItem.category] ?? categoryMap.abstract ?? categories[0])
            : categories[0]
        }
        onClose={closeDetailModal}
        onToggleFavorite={(id) => void handleToggleFavorite(id)}
        onEdit={(target) => {
          setEditingItem(target);
          setAddModalOpen(true);
        }}
        onDuplicate={(target) => void handleDuplicate(target)}
        onDelete={requestDeleteEntry}
        onCopyPermalink={(target) => {
          const shareUrl = `${window.location.origin}${window.location.pathname}${entryToHash(target.id)}`;
          void navigator.clipboard?.writeText(shareUrl).then(() => {
            showToast('Entry link copied');
          });
        }}
        onSelectTag={(tag) => setSearch(tag)}
      />

      <ImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImport}
      />

      <ConsoleDrawer
        open={consoleOpen}
        logs={logs}
        stats={storageStats}
        onClose={() => setConsoleOpen(false)}
        onReloadDB={() => {
          void loadArchive().then(() => showToast('Archive reloaded from IndexedDB'));
        }}
        onRequestResetDemo={requestResetDemo}
        onRequestClearArchive={requestClearArchive}
        onClearLogs={() => setLogs([])}
      />

      <CategoryModal
        open={categoryModalOpen}
        existingCategories={categories}
        onClose={() => setCategoryModalOpen(false)}
        onCreate={handleCreateCategory}
      />

      <ConfirmModal dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />

      <ToastStack toasts={toasts} />
    </ErrorBoundary>
  );
}
export default App;
