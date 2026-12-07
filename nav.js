'use strict';

    /* =====================================================================
       7. NAVIGATION (PRESERVE SCROLL SUPPORT)
    ===================================================================== */
    const NAV_ITEMS = [
      { id: 'dashboard', label: 'หน้าหลัก / ภาพรวม', icon: 'layout-dashboard', adminOnly: false },
      { id: 'checkin', label: 'บันทึกการมาสาย', icon: 'clock-alert', adminOnly: false },
      { id: 'bottles', label: 'บันทึกส่งขวด', icon: 'recycle', adminOnly: false },
      { id: 'students', label: 'จัดการนักเรียน', icon: 'users', adminOnly: false },
      { id: 'classrooms', label: 'ตั้งค่าห้องเรียน', icon: 'door-open', adminOnly: true },
      { id: 'history', label: 'ประวัติการมาสาย', icon: 'history', adminOnly: false },
      { id: 'reports', label: 'รายงานและส่งออก', icon: 'file-bar-chart', adminOnly: false },
      { id: 'inspectors', label: 'รายชื่อสภานักเรียน', icon: 'user-check', adminOnly: true },
      { id: 'settings', label: 'ตั้งค่าระบบและเกณฑ์', icon: 'settings', adminOnly: true },
      { id: 'audit', label: 'ประวัติการดำเนินงาน', icon: 'shield-check', adminOnly: true },
    ];

    function renderSidebarNav() {
      const nav = document.getElementById('sidebar-nav');
      const items = NAV_ITEMS.filter(item => (!item.adminOnly || isAdmin()) && (!isViewer() || VIEWER_PAGES.includes(item.id)));
      nav.innerHTML = items.map(item => {
        const active = state.currentPage === item.id;
        return `
          <button onclick="navigateTo('${item.id}')" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition ${
            active ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/20' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }">
            <i data-lucide="${item.icon}" class="w-4 h-4 shrink-0"></i>
            <span class="truncate">${item.label}</span>
          </button>
        `;
      }).join('');
      refreshIcons();
    }

    function updateBottomNavActive() {
      document.querySelectorAll('.bnav-item').forEach(btn => {
        const key = btn.getAttribute('data-nav');
        const isMorePage = ['classrooms', 'history', 'reports', 'inspectors', 'settings', 'audit'].includes(state.currentPage);
        const active = key === state.currentPage || (key === 'more' && isMorePage);
        btn.classList.toggle('text-brand-700', active);
        btn.classList.toggle('text-slate-500', !active);
      });
    }

    function openSidebar() {
      document.getElementById('app-sidebar').classList.remove('-translate-x-full');
      document.getElementById('sidebar-backdrop').classList.remove('hidden');
    }
    function closeSidebar() {
      document.getElementById('app-sidebar').classList.add('-translate-x-full');
      document.getElementById('sidebar-backdrop').classList.add('hidden');
    }

    function renderPageById(pageId) {
      const container = document.getElementById('page-content');
      try {
        switch (pageId) {
          case 'dashboard': renderDashboardPage(container); break;
          case 'checkin': renderCheckinPage(container); break;
          case 'bottles': renderBottlesPage(container); break;
          case 'students': renderStudentsPage(container); break;
          case 'classrooms': renderClassroomsPage(container); break;
          case 'history': renderHistoryPage(container); break;
          case 'reports': renderReportsPage(container); break;
          case 'inspectors': renderInspectorsPage(container); break;
          case 'settings': renderSettingsPage(container); break;
          case 'audit': renderAuditPage(container); break;
          default: renderCheckinPage(container);
        }
      } catch (err) {
        console.error(err);
        container.innerHTML = `<div class="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-800 text-sm">เกิดข้อผิดพลาดในการแสดงผล: ${escapeHtml(err.message)}</div>`;
      }
      refreshIcons();
    }

    function renderCurrentPagePreserveScroll() {
      updateHeaderAY();
      const savedY = window.scrollY;
      renderPageById(state.currentPage);
      requestAnimationFrame(() => window.scrollTo(0, savedY));
    }

    function navigateTo(pageId, preserveScroll = false) {
      updateHeaderAY();
      const item = NAV_ITEMS.find(x => x.id === pageId);
      if ((item?.adminOnly && !isAdmin()) || (isViewer() && !VIEWER_PAGES.includes(pageId))) {
        if (isViewer() && state.currentPage !== 'dashboard' && !VIEWER_PAGES.includes(state.currentPage)) state.currentPage = 'dashboard';
        return showToast('สิทธิ์การใช้งานของคุณไม่สามารถเข้าถึงหน้านี้ได้', 'warning');
      }
      const savedY = window.scrollY;
      if (state.currentPage === 'bottles' && pageId !== 'bottles') stopBottleQRClock();
      state.currentPage = pageId;
      sessionStorage.setItem('kmcheck_last_page', pageId);
      closeSidebar();
      renderSidebarNav();
      updateBottomNavActive();
      renderPageById(pageId);
      if (preserveScroll) requestAnimationFrame(() => window.scrollTo(0, savedY));
      else scrollToTopNow();
    }

    function openMoreMenuModal() {
      const items = NAV_ITEMS.filter(x => !['dashboard', 'students', 'checkin', 'bottles'].includes(x.id) && (!x.adminOnly || isAdmin()) && (!isViewer() || VIEWER_PAGES.includes(x.id)));
      const html = `
        <div class="mb-3 p-3 rounded-2xl bg-brand-50/70 border border-brand-100 flex items-center justify-between">
          <div>
            <div class="text-[10px] font-medium text-slate-500">ภาคเรียนที่ใช้งานอยู่</div>
            <div class="text-sm font-extrabold text-brand-800">ปีการศึกษา ${escapeHtml(getCurrentAY().displayName)}</div>
          </div>
          <button onclick="closeModal(); openAcademicYearSwitcher()" class="px-3 py-1.5 rounded-xl bg-white border border-brand-200 text-brand-700 text-xs font-bold">เปลี่ยนปีการศึกษา</button>
        </div>
        <div class="grid grid-cols-2 gap-3">
          ${items.map(item => `
            <button onclick="closeModal(); navigateTo('${item.id}')" class="p-4 rounded-2xl border border-slate-200 hover:border-brand-300 hover:bg-brand-50/40 flex flex-col items-center justify-center gap-2 text-center transition">
              <div class="w-11 h-11 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center">
                <i data-lucide="${item.icon}" class="w-5 h-5"></i>
              </div>
              <span class="text-xs font-bold text-slate-800">${item.label}</span>
            </button>
          `).join('')}
        </div>
        <div class="mt-4 pt-4 border-t border-slate-100">
          <button onclick="closeModal(); handleLogout()" class="w-full py-3 rounded-2xl bg-red-50 hover:bg-red-100 text-red-700 font-bold text-sm flex items-center justify-center gap-2 transition">
            <i data-lucide="log-out" class="w-4 h-4"></i><span>ออกจากระบบ</span>
          </button>
        </div>
      `;
      openModal('เมนูเพิ่มเติม', html, 'max-w-md');
    }

    function openMyProfileModal() {
      const u = state.currentUser;
      if (!u) return;
      const myLateCount = state.lateRecords.filter(r => r.recordedById === u.id && r.status === 'ACTIVE').length;
      const mySubCount = state.bottleSubmissions.filter(s => s.receivedById === u.id && s.status === 'ACTIVE').length;
      openModal('ข้อมูลผู้ใช้งาน', `
        <div class="flex flex-col items-center text-center">
          ${renderAvatarHTML(u, 'w-20 h-20 border-4 border-brand-100 shadow-sm')}
          <h4 class="mt-3 text-lg font-extrabold text-slate-900">${escapeHtml(u.fullName)}</h4>
          <p class="text-xs text-slate-500">${escapeHtml(u.position || defaultPositionFor(u))}</p>
          <div class="grid grid-cols-2 gap-3 w-full mt-5">
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70"><div class="text-[11px] text-slate-500">บันทึกมาสายแล้ว</div><div class="text-xl font-extrabold text-brand-700 mt-0.5">${myLateCount}</div></div>
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70"><div class="text-[11px] text-slate-500">รับส่งขวดแล้ว</div><div class="text-xl font-extrabold text-emerald-700 mt-0.5">${mySubCount}</div></div>
          </div>
          <button onclick="closeModal(); handleLogout()" class="mt-5 w-full py-3 rounded-2xl bg-red-50 hover:bg-red-100 text-red-700 font-bold text-sm flex items-center justify-center gap-2"><i data-lucide="log-out" class="w-4 h-4"></i><span>ออกจากระบบ</span></button>
        </div>
      `, 'max-w-sm');
    }

    function openAcademicYearSwitcher() {
      const currentId = getCurrentAY().id;
      openModal('เลือกปีการศึกษา / ภาคเรียน', `
        <div class="space-y-2.5">
          ${state.academicYears.map(ay => `
            <button onclick="switchAcademicYear('${ay.id}')" class="w-full p-3.5 rounded-2xl border flex items-center justify-between transition ${ay.id === currentId ? 'border-brand-600 bg-brand-50/60' : 'border-slate-200 hover:bg-slate-50'}">
              <div class="text-left"><div class="text-sm font-bold text-slate-900">ปีการศึกษา ${escapeHtml(ay.displayName)}</div><div class="text-xs text-slate-500">ภาคเรียนที่ ${escapeHtml(ay.term)}</div></div>
              ${ay.id === currentId ? '<span class="px-2.5 py-1 rounded-full bg-brand-700 text-white text-[11px] font-bold">ใช้งานอยู่</span>' : ''}
            </button>
          `).join('')}
        </div>
      `, 'max-w-sm');
    }

    async function switchAcademicYear(ayId) {
      state.settings.currentAcademicYearId = ayId;
      await dbPut('settings', state.settings);
      applyBranding();
      closeModal();
      showToast(`สลับเป็นปีการศึกษา ${getCurrentAY().displayName} แล้ว`);
      navigateTo(state.currentPage);
    }
