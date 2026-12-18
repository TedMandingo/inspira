import type { Category, InspirationItem, StorageStats } from '../types/inspira';

const DB_NAME = 'inspira_db';
const DB_VERSION = 2;
const STORE_ITEMS = 'inspirations';
const STORE_BLOBS = 'blobs';
const STORE_CATEGORIES = 'categories';

interface BlobRecord {
  id: string;
  blob: Blob;
}

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Failed to open IndexedDB'));
    };
    req.onsuccess = () => {
      const database = req.result;
      database.onversionchange = () => {
        database.close();
        dbPromise = null;
      };
      resolve(database);
    };
    req.onupgradeneeded = () => {
      const database = req.result;
      if (!database.objectStoreNames.contains(STORE_ITEMS)) {
        const store = database.createObjectStore(STORE_ITEMS, { keyPath: 'id' });
        store.createIndex('category', 'category', { unique: false });
        store.createIndex('type', 'type', { unique: false });
        store.createIndex('favorite', 'favorite', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!database.objectStoreNames.contains(STORE_BLOBS)) {
        database.createObjectStore(STORE_BLOBS, { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains(STORE_CATEGORIES)) {
        database.createObjectStore(STORE_CATEGORIES, { keyPath: 'id' });
      }
    };
  });
  return dbPromise;
}

async function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = operation(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error(`IndexedDB operation failed on ${storeName}`));
  });
}

export async function dbGetAllItems(): Promise<InspirationItem[]> {
  const rows = await runTx<Array<Partial<InspirationItem>>>(STORE_ITEMS, 'readonly', (s) => s.getAll());
  return (rows || []).map((row) => ({
    id: row.id || '',
    type: row.type || 'text',
    title: row.title || 'Untitled',
    description: row.description || '',
    url: row.url || '',
    category: row.category || 'abstract',
    tags: Array.isArray(row.tags) ? row.tags : [],
    favorite: Boolean(row.favorite),
    createdAt: typeof row.createdAt === 'number' ? row.createdAt : Date.now(),
    updatedAt: row.updatedAt,
    blobId: row.blobId ?? null,
  }));
}

export async function dbPutItem(item: InspirationItem): Promise<void> {
  await runTx(STORE_ITEMS, 'readwrite', (s) => s.put(item));
}

export async function dbDeleteItem(id: string): Promise<void> {
  await runTx(STORE_ITEMS, 'readwrite', (s) => s.delete(id));
}

export async function dbClearItems(): Promise<void> {
  await runTx(STORE_ITEMS, 'readwrite', (s) => s.clear());
}

export async function dbPutBlob(id: string, blob: Blob): Promise<void> {
  await runTx(STORE_BLOBS, 'readwrite', (s) => s.put({ id, blob } satisfies BlobRecord));
}

export async function dbGetBlob(id: string): Promise<Blob | null> {
  const rec = await runTx<BlobRecord | undefined>(STORE_BLOBS, 'readonly', (s) => s.get(id));
  return rec ? rec.blob : null;
}

export async function dbDeleteBlob(id: string): Promise<void> {
  await runTx(STORE_BLOBS, 'readwrite', (s) => s.delete(id));
}

export async function dbClearBlobs(): Promise<void> {
  await runTx(STORE_BLOBS, 'readwrite', (s) => s.clear());
}

export async function dbGetCustomCategories(): Promise<Category[]> {
  const cats = await runTx<Category[]>(STORE_CATEGORIES, 'readonly', (s) => s.getAll());
  return (cats || []).map((c) => ({ ...c, custom: true }));
}

export async function dbPutCustomCategory(category: Category): Promise<void> {
  await runTx(STORE_CATEGORIES, 'readwrite', (s) => s.put({ ...category, custom: true }));
}

export async function dbDeleteCustomCategory(id: string): Promise<void> {
  await runTx(STORE_CATEGORIES, 'readwrite', (s) => s.delete(id));
}

export async function dbGetStorageStats(): Promise<StorageStats> {
  const [items, blobs, cats] = await Promise.all([
    dbGetAllItems(),
    runTx<BlobRecord[]>(STORE_BLOBS, 'readonly', (s) => s.getAll()),
    dbGetCustomCategories(),
  ]);
  const blobBytes = (blobs || []).reduce((acc, rec) => acc + (rec.blob?.size || 0), 0);
  return {
    entryCount: items.length,
    blobCount: (blobs || []).length,
    blobBytes,
    customCategoryCount: cats.length,
  };
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}
