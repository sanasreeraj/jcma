const DB_NAME = 'jcma_directory_db';
const DB_VERSION = 2;
const STORE_LOCAL = 'local_members';
const STORE_NATIONAL = 'national_members';
const STORE_AOCPA = 'aocpa_members';
const STORE_META = 'meta';

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/**
 * Encapsulates IndexedDB offline read/write operations for all directories.
 */
class DirectoryCacheStore {
  open() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_LOCAL)) {
          const localStore = db.createObjectStore(STORE_LOCAL, { keyPath: 'id' });
          localStore.createIndex('slNo', 'slNo', { unique: false });
          localStore.createIndex('cluster', 'cluster', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_NATIONAL)) {
          const natStore = db.createObjectStore(STORE_NATIONAL, { keyPath: 'id' });
          natStore.createIndex('state', 'state', { unique: false });
          natStore.createIndex('association', 'association', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_AOCPA)) {
          const aocpaStore = db.createObjectStore(STORE_AOCPA, { keyPath: 'id' });
          aocpaStore.createIndex('category', 'category', { unique: false });
          aocpaStore.createIndex('zone', 'zone', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async readDirectories() {
    try {
      const db = await this.open();
      const tx = db.transaction([STORE_LOCAL, STORE_NATIONAL, STORE_AOCPA], 'readonly');
      const [localRows, natRows, aocpaRows] = await Promise.all([
        reqToPromise(tx.objectStore(STORE_LOCAL).getAll()),
        reqToPromise(tx.objectStore(STORE_NATIONAL).getAll()),
        reqToPromise(tx.objectStore(STORE_AOCPA).getAll()),
      ]);
      localRows.sort((a, b) => (a.slNo || 0) - (b.slNo || 0));
      aocpaRows.sort((a, b) => (a.passId || '').localeCompare(b.passId || ''));
      return { localMembers: localRows, nationalMembers: natRows, aocpaMembers: aocpaRows };
    } catch {
      return { localMembers: [], nationalMembers: [], aocpaMembers: [] };
    }
  }

  async writeDirectories(localMembers, nationalMembers, aocpaMembers) {
    try {
      const db = await this.open();
      const tx = db.transaction(
        [STORE_LOCAL, STORE_NATIONAL, STORE_AOCPA, STORE_META],
        'readwrite'
      );
      const localStore = tx.objectStore(STORE_LOCAL);
      const natStore = tx.objectStore(STORE_NATIONAL);
      const aocpaStore = tx.objectStore(STORE_AOCPA);

      await reqToPromise(localStore.clear());
      for (const item of localMembers) localStore.put(item);

      await reqToPromise(natStore.clear());
      for (const item of nationalMembers) natStore.put(item);

      await reqToPromise(aocpaStore.clear());
      for (const item of aocpaMembers) aocpaStore.put(item);

      tx.objectStore(STORE_META).put({ key: 'lastSyncedAt', value: Date.now() });
      await txDone(tx);
    } catch {
      // Ignore cache write failures in restricted browsing contexts
    }
  }
}

const cacheStore = new DirectoryCacheStore();

async function fetchScope(scope) {
  const res = await fetch(`/api/members?scope=${scope}`, { method: 'GET' });
  if (!res.ok) return null;
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  const payload = await res.json();
  if (!payload?.configured || !Array.isArray(payload.records)) return null;
  return payload.records;
}

export async function loadDirectories() {
  try {
    const [localRows, natRows, aocpaRows] = await Promise.all([
      fetchScope('local'),
      fetchScope('national'),
      fetchScope('aocpa'),
    ]);
    if (localRows && natRows && aocpaRows) {
      cacheStore.writeDirectories(localRows, natRows, aocpaRows);
      return {
        localMembers: localRows,
        nationalMembers: natRows,
        aocpaMembers: aocpaRows,
        cloudAvailable: true,
      };
    }
  } catch {
    // API unavailable; fall back to local IndexedDB cache
  }

  const cached = await cacheStore.readDirectories();
  return { ...cached, cloudAvailable: false };
}

export async function submitChangeRequest(entry) {
  try {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.configured && data.request) {
        return { mode: 'neon', request: data.request };
      }
    }
  } catch {
    // Offline fallback below
  }

  return {
    mode: 'offline',
    request: {
      id: `req-local-${Date.now()}`,
      ...entry,
      status: 'pending',
      createdAt: new Date().toISOString(),
    },
  };
}
