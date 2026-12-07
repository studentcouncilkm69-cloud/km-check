'use strict';

    /* =====================================================================
       2. HYBRID STORAGE: GOOGLE APPS SCRIPT API + LOCAL INDEXEDDB CACHE
    ===================================================================== */
    const STORES = [
      'settings', 'academicYears', 'classrooms', 'users',
      'students', 'lateRecords', 'bottleRules', 'bottleSubmissions', 'bottleRequests', 'auditLogs'
    ];

    let dbInstance = null;
    let cloudConnected = false;
    let cloudSheetName = '';
    let isSyncingNow = false;
    let lastDataFingerprint = '';
    let autoSyncTimer = null;
    let lastUserScrollAt = 0;

    window.addEventListener('scroll', () => { lastUserScrollAt = Date.now(); }, { passive: true });

    function openDB() {
      return new Promise((resolve) => {
        if (dbInstance) return resolve(dbInstance);
        let settled = false;
        const done = (val) => {
          if (!settled) { settled = true; resolve(val); }
        };
        const timer = setTimeout(() => {
          console.warn('IndexedDB open timeout — fallback to memory/cloud mode');
          done(null);
        }, 3000);
        try {
          const req = indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            STORES.forEach(name => {
              if (!db.objectStoreNames.contains(name)) {
                db.createObjectStore(name, { keyPath: name === 'settings' ? 'key' : 'id' });
              }
            });
          };
          req.onsuccess = (e) => {
            clearTimeout(timer);
            dbInstance = e.target.result;
            dbInstance.onversionchange = () => {
              try { dbInstance.close(); } catch {}
              dbInstance = null;
            };
            done(dbInstance);
          };
          req.onblocked = () => {
            clearTimeout(timer);
            console.warn('IndexedDB blocked by another tab — fallback to memory/cloud mode');
            done(null);
          };
          req.onerror = () => {
            clearTimeout(timer);
            done(null);
          };
        } catch (err) {
          clearTimeout(timer);
          done(null);
        }
      });
    }

    async function localGetAll(storeName) {
      const db = await openDB();
      if (!db || !db.objectStoreNames.contains(storeName)) return [];
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => resolve([]);
        } catch {
          resolve([]);
        }
      });
    }

    async function localPut(storeName, value) {
      const db = await openDB();
      if (!db || !db.objectStoreNames.contains(storeName)) return value;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readwrite');
          const req = tx.objectStore(storeName).put(value);
          req.onsuccess = () => resolve(value);
          req.onerror = () => resolve(value);
        } catch {
          resolve(value);
        }
      });
    }

    async function localPutMany(storeName, items) {
      const db = await openDB();
      if (!db || !db.objectStoreNames.contains(storeName) || !items.length) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          items.forEach(item => store.put(item));
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }

    async function localClear(storeName) {
      const db = await openDB();
      if (!db || !db.objectStoreNames.contains(storeName)) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }

    async function gasGet(action) {
      const base = getGasApiUrl();
      if (!base) return null;
      const sep = base.includes('?') ? '&' : '?';
      const res = await fetchTimeout(`${base}${sep}action=${encodeURIComponent(action)}&t=${Date.now()}`, {
        method: 'GET',
        credentials: 'omit',
        redirect: 'follow'
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'GAS API Error');
      return json;
    }

    async function gasPost(payload) {
      const url = getGasApiUrl();
      if (!url) return null;
      const res = await fetchTimeout(url, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        redirect: 'follow'
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'GAS API Error');
      return json;
    }

    async function dbPut(storeName, value, silentCloudError = false) {
      await localPut(storeName, value);
      if (getGasApiUrl()) {
        try {
          await gasPost({ action: 'put', store: storeName, item: value });
          cloudConnected = true;
        } catch (err) {
          console.error('GAS put error:', err);
          cloudConnected = false;
          if (!silentCloudError) showToast('บันทึกในเครื่องแล้ว แต่ซิงก์ขึ้นชีตไม่สำเร็จ', 'warning');
        }
        updateCloudStatusUI();
      }
      return value;
    }

    async function dbPutMany(storeName, items) {
      await localPutMany(storeName, items);
      if (getGasApiUrl() && items.length > 0) {
        try {
          const chunkSize = 350;
          for (let i = 0; i < items.length; i += chunkSize) {
            await gasPost({ action: 'putMany', store: storeName, items: items.slice(i, i + chunkSize) });
          }
          cloudConnected = true;
        } catch (err) {
          console.error('GAS putMany error:', err);
          cloudConnected = false;
          showToast('ซิงก์ข้อมูลขึ้น Google Sheets ไม่สำเร็จ: ' + err.message, 'warning');
        }
        updateCloudStatusUI();
      }
    }

    async function dbReplaceStore(storeName, items) {
      await localClear(storeName);
      if (items.length > 0) await localPutMany(storeName, items);
      if (getGasApiUrl()) {
        await gasPost({ action: 'replaceStore', store: storeName, items });
      }
    }

    function updateCloudStatusUI() {
      const hasUrl = Boolean(getGasApiUrl());
      const sideEl = document.getElementById('sidebar-cloud-label');
      if (!sideEl) return;
      if (!hasUrl) {
        sideEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-400"></span><span>โหมดในเครื่อง</span>`;
      } else if (cloudConnected) {
        sideEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span><span>ออนไลน์ (Google Sheets)</span>`;
      } else {
        sideEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-red-500"></span><span>กำลังเชื่อมใหม่...</span>`;
      }
    }

    function setTopSyncLoading(isLoading) {
      const bar = document.getElementById('top-sync-bar');
      if (bar) bar.classList.toggle('hidden', !isLoading);
    }
