/**
 * Database layer: fetches live directory records from `/api/members` (Neon Postgres)
 * and caches them in browser IndexedDB for fast subsequent & offline loads.
 */

const DB_NAME = 'jcma_directory_db';
const DB_VERSION = 1;
const STORE_LOCAL = 'local_members';
const STORE_NATIONAL = 'national_members';
const STORE_META = 'meta';

function openDb() {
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
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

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

async function cacheInIndexedDb(localMembers, nationalMembers) {
  try {
    const db = await openDb();
    const tx = db.transaction([STORE_LOCAL, STORE_NATIONAL, STORE_META], 'readwrite');
    const localStore = tx.objectStore(STORE_LOCAL);
    const natStore = tx.objectStore(STORE_NATIONAL);

    await reqToPromise(localStore.clear());
    for (const item of localMembers) {
      localStore.put(item);
    }

    await reqToPromise(natStore.clear());
    for (const item of nationalMembers) {
      natStore.put(item);
    }

    tx.objectStore(STORE_META).put({ key: 'lastSyncedAt', value: Date.now() });
    await txDone(tx);
  } catch {
    // Ignore cache write errors in restricted browsing contexts
  }
}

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
    const [localRows, natRows] = await Promise.all([
      fetchScope('local'),
      fetchScope('national'),
    ]);
    if (localRows && natRows && (localRows.length > 0 || natRows.length > 0)) {
      cacheInIndexedDb(localRows, natRows);
      return {
        localMembers: localRows,
        nationalMembers: natRows,
        cloudAvailable: true,
      };
    }
  } catch {
    // API unavailable; fall back to local IndexedDB cache
  }

  try {
    const db = await openDb();
    const tx = db.transaction([STORE_LOCAL, STORE_NATIONAL], 'readonly');
    const [localRows, natRows] = await Promise.all([
      reqToPromise(tx.objectStore(STORE_LOCAL).getAll()),
      reqToPromise(tx.objectStore(STORE_NATIONAL).getAll()),
    ]);
    localRows.sort((a, b) => (a.slNo || 0) - (b.slNo || 0));
    return {
      localMembers: localRows,
      nationalMembers: natRows,
      cloudAvailable: false,
    };
  } catch {
    return {
      localMembers: [],
      nationalMembers: [],
      cloudAvailable: false,
    };
  }
}

export async function addLocalMember(entry, currentCount, cloudAvailable) {
  let record = null;

  if (cloudAvailable) {
    const res = await fetch('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.record) record = data.record;
    }
  }

  if (!record) {
    record = {
      id: `jcma-custom-${Date.now()}`,
      slNo: currentCount + 1,
      companyName: entry.companyName.trim(),
      proprietor: entry.proprietor.trim(),
      address: (entry.address || '').trim(),
      cluster: (entry.cluster || 'Jeypore').trim(),
      mobile: (entry.mobile || '').replace(/\s+/g, '').trim(),
      district: 'Koraput',
      state: 'Odisha',
      isCustom: true,
    };
  }

  try {
    const db = await openDb();
    const tx = db.transaction([STORE_LOCAL], 'readwrite');
    tx.objectStore(STORE_LOCAL).put(record);
    await txDone(tx);
  } catch {
    // Ignore storage error in restricted mode
  }
  return record;
}

export async function resetLocalDatabase() {
  try {
    const freshLocal = await fetchScope('local');
    if (freshLocal && freshLocal.length > 0) {
      const db = await openDb();
      const tx = db.transaction([STORE_LOCAL], 'readwrite');
      const store = tx.objectStore(STORE_LOCAL);
      await reqToPromise(store.clear());
      for (const item of freshLocal) {
        store.put(item);
      }
      await txDone(tx);
      return freshLocal;
    }
  } catch {
    // Fallback to clearing custom-only entries from IndexedDB
  }

  try {
    const db = await openDb();
    const tx = db.transaction([STORE_LOCAL], 'readwrite');
    const store = tx.objectStore(STORE_LOCAL);
    const all = await reqToPromise(store.getAll());
    const baseOnly = all.filter((item) => !item.isCustom);
    await reqToPromise(store.clear());
    for (const item of baseOnly) {
      store.put(item);
    }
    await txDone(tx);
    baseOnly.sort((a, b) => (a.slNo || 0) - (b.slNo || 0));
    return baseOnly;
  } catch {
    return [];
  }
}
