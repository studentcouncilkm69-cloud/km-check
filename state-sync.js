'use strict';

    /* =====================================================================
       3. IN-MEMORY STATE & AUTO-SYNC ENGINE
    ===================================================================== */
    const state = {
      settings: {
        key: 'main',
        schoolName: 'โรงเรียนคำม่วง',
        schoolShort: 'คำม่วง',
        appName: 'KM Check',
        appSubtitle: 'ระบบบันทึกการมาสาย • สภานักเรียนโรงเรียนคำม่วง',
        logoUrl: DEFAULT_LOGO_URL,
        defaultCouncilPasswordHash: '',
        preventDuplicateSameDay: true,
        currentAcademicYearId: 'ay_2569_2'
      },
      academicYears: [],
      classrooms: [],
      users: [],
      students: [],
      lateRecords: [],
      bottleRules: [],
      bottleSubmissions: [],
      bottleRequests: [],
      auditLogs: [],

      currentUser: null,
      currentPage: sessionStorage.getItem('kmcheck_last_page') || 'checkin',
      checkinDate: getBangkokDateParts().dateStr,
      checkinTab: 'gate',
      checkinRoomFilter: '',
      checkinSelectedRoom: '',
      studentSearch: '',
      studentFilterGrade: '',
      studentFilterRoom: '',
      studentPage: 1,
      historySearch: '',
      historyDateFilter: '',
      bottleSearch: '',
      bottleStatusFilter: '',
      bottleQRAutoMode: localStorage.getItem('kmcheck_qr_auto_mode') !== '0',
      dashCharts: {}
    };

    /* =====================================================================
       DYNAMIC 60-SECOND QR TOKEN (ANTI-CHEAT AUTO-APPROVE)
    ===================================================================== */
    const QR_ROTATE_SECONDS = 60;
    let bottleQRRefreshInterval = null;
    let bottleQRCurrentSlot = -1;

    function computeQRSlotToken(slot) {
      const str = `KMCHECK_BOTTLE_2569_${slot}_KHAMMUANG`;
      let h1 = 0x811c9dc5;
      for (let i = 0; i < str.length; i++) {
        h1 ^= str.charCodeAt(i);
        h1 = Math.imul(h1, 0x01000193);
      }
      return (h1 >>> 0).toString(36).toUpperCase().padStart(7, '0');
    }

    function getCurrentQRSlot() {
      return Math.floor(Date.now() / (QR_ROTATE_SECONDS * 1000));
    }

    function getQRSecondsRemaining() {
      return QR_ROTATE_SECONDS - (Math.floor(Date.now() / 1000) % QR_ROTATE_SECONDS);
    }

    function verifyDynamicQRToken(token) {
      if (!token) return false;
      const cur = getCurrentQRSlot();
      // อนุญาตรอบปัจจุบัน และเผื่อรอบก่อนหน้า 1 รอบสำหรับคนที่เพิ่งสแกนก่อนเปลี่ยนรหัส
      return token === computeQRSlotToken(cur) || token === computeQRSlotToken(cur - 1);
    }

    function stopBottleQRClock() {
      if (bottleQRRefreshInterval) {
        clearInterval(bottleQRRefreshInterval);
        bottleQRRefreshInterval = null;
      }
      bottleQRCurrentSlot = -1;
    }

    async function createDefaultInitialData(pushToCloud = false) {
      const defaultHash = await hashPassword('1234');
      const defaultSettings = {
        key: 'main',
        schoolName: 'โรงเรียนคำม่วง',
        schoolShort: 'คำม่วง',
        appName: 'KM Check',
        appSubtitle: 'ระบบบันทึกการมาสาย • สภานักเรียนโรงเรียนคำม่วง',
        logoUrl: DEFAULT_LOGO_URL,
        defaultCouncilPasswordHash: defaultHash,
        preventDuplicateSameDay: true,
        currentAcademicYearId: 'ay_2569_2'
      };
      const defaultAY = { id: 'ay_2569_2', yearLabel: '2569', term: '2', displayName: '2/2569', isCurrent: true, status: 'ACTIVE' };
      const defaultAdmin = {
        id: 'user_admin', fullName: 'ผู้ดูแลระบบ', position: 'ผู้ดูแลระบบ (Admin)', role: 'ADMIN',
        avatarUrl: DEFAULT_LOGO_URL, passwordHash: defaultHash, useSharedPassword: false,
        isActive: true, createdAt: getBangkokDateParts().iso
      };
      const defaultRule = {
        id: 'rule_v1', version: 1, name: 'เกณฑ์มาตรฐานปีการศึกษา 2569', mode: 'TIERED_CUMULATIVE',
        tiers: [{ min: 1, max: 1, bottles: 3 }, { min: 2, max: 2, bottles: 5 }, { min: 3, max: null, bottles: 10 }],
        effectiveFrom: '2026-05-01', isActive: true, createdAt: getBangkokDateParts().iso
      };

      await Promise.all([
        localPut('settings', defaultSettings),
        localPut('academicYears', defaultAY),
        localPut('users', defaultAdmin),
        localPut('bottleRules', defaultRule)
      ]);

      if (pushToCloud && cloudConnected) {
        await dbPut('settings', defaultSettings, true);
        await dbPut('academicYears', defaultAY, true);
        await dbPut('users', defaultAdmin, true);
        await dbPut('bottleRules', defaultRule, true);
      }

      state.settings = defaultSettings;
      state.academicYears = [defaultAY];
      state.classrooms = [];
      state.users = [defaultAdmin];
      state.students = [];
      state.lateRecords = [];
      state.bottleRules = [defaultRule];
      state.bottleSubmissions = [];
      state.bottleRequests = [];
      state.auditLogs = [];
    }

    async function loadLocalDataIntoState() {
      const dataMap = {};
      const arrs = await Promise.all(STORES.map(s => localGetAll(s)));
      STORES.forEach((s, idx) => { dataMap[s] = arrs[idx]; });
      await hydrateStateFromDataMap(dataMap, false);
    }

    async function hydrateStateFromDataMap(dataMap, pushIfEmpty = false) {
      if (!dataMap.settings || dataMap.settings.length === 0 || !dataMap.users || dataMap.users.length === 0) {
        await createDefaultInitialData(pushIfEmpty);
      } else {
        const sObj = dataMap.settings.find(x => x.key === 'main') || dataMap.settings[0];
        state.settings = { ...state.settings, ...sObj };
        if (!state.settings.logoUrl) state.settings.logoUrl = DEFAULT_LOGO_URL;
        state.academicYears = (dataMap.academicYears || []).map(normalizeAY);
        state.classrooms = (dataMap.classrooms || []).filter(c => c.isActive !== false);
        state.users = (dataMap.users || []).map(u => ({
          ...u,
          position: u.position === 'สภานักเรียน / ผู้ตรวจ' ? 'สภานักเรียน' : u.position
        }));
        state.students = dataMap.students || [];
        state.lateRecords = dataMap.lateRecords || [];
        state.bottleRules = dataMap.bottleRules || [];
        state.bottleSubmissions = dataMap.bottleSubmissions || [];
        state.bottleRequests = (dataMap.bottleRequests || []).sort((a, b) => (b.requestedAt || '').localeCompare(a.requestedAt || ''));
        state.auditLogs = (dataMap.auditLogs || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      }
      updateCloudStatusUI();
    }

    function computeFingerprint(dataMap) {
      try {
        return JSON.stringify([
          (dataMap.students || []).length,
          (dataMap.lateRecords || []).length,
          (dataMap.lateRecords || []).filter(r => r.status === 'ACTIVE').length,
          (dataMap.bottleSubmissions || []).length,
          (dataMap.bottleSubmissions || []).filter(s => s.status === 'ACTIVE').length,
          (dataMap.bottleRequests || []).length,
          (dataMap.bottleRequests || []).filter(r => r.status === 'PENDING').length,
          (dataMap.users || []).length,
          (dataMap.classrooms || []).length,
          (dataMap.auditLogs || []).length
        ]);
      } catch {
        return String(Date.now());
      }
    }

    async function loadAllData(isBackgroundAuto = false) {
      if (isSyncingNow) return false;
      if (!getGasApiUrl()) {
        if (!isBackgroundAuto) await loadLocalDataIntoState();
        return false;
      }

      isSyncingNow = true;
      if (!isBackgroundAuto) setTopSyncLoading(true);
      let changed = false;

      try {
        const res = await gasGet('syncAll');
        if (res && res.data) {
          cloudConnected = true;
          cloudSheetName = res.spreadsheetName || '';
          const nextFp = computeFingerprint(res.data);
          changed = (nextFp !== lastDataFingerprint);
          lastDataFingerprint = nextFp;

          for (const s of STORES) {
            await localClear(s);
            if (Array.isArray(res.data[s]) && res.data[s].length > 0) {
              await localPutMany(s, res.data[s]);
            }
          }
          await hydrateStateFromDataMap(res.data, true);
        }
      } catch (err) {
        console.warn('Cloud sync failed:', err);
        cloudConnected = false;
        updateCloudStatusUI();
        if (!isBackgroundAuto) await loadLocalDataIntoState();
      } finally {
        isSyncingNow = false;
        if (!isBackgroundAuto) setTopSyncLoading(false);
      }
      return changed;
    }

    function isUserInteractingWithForm() {
      const modalOpen = !document.getElementById('app-modal').classList.contains('hidden');
      const confirmOpen = !document.getElementById('confirm-modal').classList.contains('hidden');
      if (modalOpen || confirmOpen) return true;
      const activeEl = document.activeElement;
      if (activeEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName)) return true;
      return false;
    }

    async function runBackgroundAutoSync() {
      if (document.hidden || !getGasApiUrl() || isSyncingNow) return;
      const changed = await loadAllData(true);
      if (!changed) return;

      applyBranding();
      if (state.currentUser) {
        const fresh = state.users.find(u => u.id === state.currentUser.id);
        if (fresh) { state.currentUser = fresh; updateUserChrome(); }
        // อัปเดตหน้าปัจจุบันเฉพาะเมื่อไม่ได้กำลังพิมพ์ เปิด Modal หรือเพิ่งเลื่อนหน้าจออยู่
        if (!isUserInteractingWithForm() && (Date.now() - lastUserScrollAt > 4000)) {
          renderCurrentPagePreserveScroll();
        }
      } else {
        const dd = document.getElementById('login-user-dropdown');
        if (dd && !dd.classList.contains('hidden')) {
          renderLoginUserDropdown(document.getElementById('login-user-search')?.value || '');
        }
      }
    }

    function startAutoSyncLoop() {
      if (autoSyncTimer) clearInterval(autoSyncTimer);
      autoSyncTimer = setInterval(runBackgroundAutoSync, AUTO_SYNC_INTERVAL_MS);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && getGasApiUrl()) {
        runBackgroundAutoSync();
      }
    });

    function openGasConfigModal() {
      const currentUrl = getGasApiUrl();
      const html = `
        <div class="space-y-4">
          <div class="p-3.5 rounded-2xl bg-brand-50/70 border border-brand-100 text-xs text-brand-900 leading-relaxed">
            นำ <b>Web App URL (/exec)</b> จาก Google Apps Script มาวางด้านล่าง ระบบจะซิงก์ข้อมูลกับ Google Sheets อัตโนมัติทุก 15 วินาที
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">Google Apps Script Web App URL</label>
            <input id="gas-url-input" type="url" value="${escapeHtml(currentUrl)}" placeholder="https://script.google.com/macros/s/.../exec" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-brand-600" />
          </div>
          <div class="flex items-center justify-between gap-2 pt-2">
            <button type="button" onclick="testGasConnection()" class="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">ทดสอบการเชื่อมต่อ</button>
            <div class="flex items-center gap-2">
              <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">ปิด</button>
              <button type="button" onclick="saveGasConnection()" class="px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">บันทึกและเชื่อมต่อ</button>
            </div>
          </div>
        </div>
      `;
      openModal('เชื่อมต่อ Google Apps Script & Google Sheets', html, 'max-w-lg');
    }

    async function testGasConnection() {
      const url = document.getElementById('gas-url-input').value.trim();
      if (!url) return showToast('กรุณาวาง Web App URL ก่อนทดสอบ', 'warning');
      try {
        const sep = url.includes('?') ? '&' : '?';
        const res = await fetchTimeout(`${url}${sep}action=ping&t=${Date.now()}`, { method: 'GET', credentials: 'omit', redirect: 'follow' });
        const json = await res.json();
        if (json.ok) showToast(`เชื่อมต่อสำเร็จ! ไฟล์ชีต: ${json.spreadsheetName || 'Google Sheets'}`);
        else showToast('เชื่อมต่อไม่ได้: ' + (json.error || 'Unknown error'), 'error');
      } catch (err) {
        showToast('เชื่อมต่อไม่สำเร็จ: ตรวจสอบสิทธิ์ Anyone หรือลองเปิดใน Safari/Chrome', 'error');
      }
    }

    async function saveGasConnection() {
      const url = document.getElementById('gas-url-input').value.trim();
      setGasApiUrl(url);
      closeModal();
      await loadAllData(false);
      applyBranding();
      if (state.currentUser) renderCurrentPagePreserveScroll();
      showToast(url ? (cloudConnected ? 'เชื่อมต่อ Google Sheets เรียบร้อยแล้ว' : 'บันทึก URL แล้ว แต่ยังเชื่อมต่อไม่ได้') : 'เปลี่ยนเป็นโหมดในเครื่องแล้ว', cloudConnected || !url ? 'success' : 'warning');
    }
