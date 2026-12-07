'use strict';

    /* =====================================================================
       6. BRANDING & AUTHENTICATION
    ===================================================================== */
    function applyBranding() {
      if (EMBEDDED_LOGO_DATA_URL && state.settings && (!state.settings.logoUrl || /postimg\.cc/.test(state.settings.logoUrl))) {
        state.settings.logoUrl = EMBEDDED_LOGO_DATA_URL;
      }
      const s = state.settings;
      const logo = s.logoUrl || DEFAULT_LOGO_URL;
      ['login-logo-img', 'sidebar-logo-img', 'header-logo-img'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.src = logo;
      });
      document.getElementById('app-favicon').href = logo;
      document.getElementById('app-touch-icon').href = logo;
      document.getElementById('login-app-name').textContent = s.appName || 'KM Check';
      document.getElementById('login-app-subtitle').textContent = s.appSubtitle || 'ระบบบันทึกการมาสาย • สภานักเรียนโรงเรียนคำม่วง';
      document.getElementById('login-footer-school').textContent = s.schoolName || 'โรงเรียนคำม่วง';
      document.getElementById('sidebar-app-name').textContent = s.appName || 'KM Check';
      document.getElementById('sidebar-school-name').textContent = s.schoolName || 'โรงเรียนคำม่วง';
      const fullSchool = s.schoolName || 'โรงเรียนคำม่วง';
      const shortSchool = fullSchool.replace(/^โรงเรียน\s*/, '').trim() || s.schoolShort || 'คำม่วง';
      const headerShort = document.getElementById('header-school-short');
      if (headerShort) headerShort.textContent = shortSchool;
      const headerFull = document.getElementById('header-school-full');
      if (headerFull) headerFull.textContent = fullSchool;
      document.title = `${s.appName || 'KM Check'} — ${s.appSubtitle || ''}`;
      const termEl = document.getElementById('header-term-label');
      if (termEl) termEl.textContent = getCurrentAY().displayName || '2/2569';
      updateNotificationBadge();
    }

    function buildSmartNotifications() {
      const ay = getCurrentAY();
      const todayStr = getBangkokDateParts().dateStr;
      const items = [];
      const activeStudents = state.students.filter(s => s.status !== 'INACTIVE');

      // 0. คำขอส่งขวดจากนักเรียนที่สแกน QR (รอยืนยัน)
      const pendingReqs = state.bottleRequests.filter(r => r.status === 'PENDING' && (!r.academicYearId || r.academicYearId === ay.id));
      pendingReqs.forEach(req => {
        items.push({
          id: `qrreq_${req.id}`,
          type: 'QR_REQ',
          title: `รอยืนยันส่งขวด +${req.quantity} ขวด (สแกน QR)`,
          message: `${req.studentName} • ห้อง ${req.classroom || '-'}`,
          time: req.requestedAt || '',
          studentId: req.studentId,
          goBottles: true
        });
      });

      // 1. นักเรียนที่มาสายครบ 3 ครั้งขึ้นไปและยังค้างส่งขวด (เร่งด่วน)
      activeStudents.forEach(st => {
        const stats = getStudentStats(st.id, ay.id);
        const fullName = `${st.prefix || ''}${st.firstName} ${st.lastName}`;
        if (stats.lateCount >= 3 && stats.remainingBottles > 0) {
          items.push({
            id: `risk_${st.id}_${stats.lateCount}_${stats.remainingBottles}`,
            type: 'URGENT',
            title: `มาสายสะสม ${stats.lateCount} ครั้ง (ค้าง ${stats.remainingBottles} ขวด)`,
            message: `${fullName} • ห้อง ${getRoomLabel(st)}`,
            time: stats.latestLate?.recordedAt || '',
            studentId: st.id
          });
        } else if (stats.remainingBottles > 0) {
          items.push({
            id: `pending_${st.id}_${stats.remainingBottles}`,
            type: 'PENDING',
            title: `ค้างส่งขวด ${stats.remainingBottles} ขวด`,
            message: `${fullName} • ห้อง ${getRoomLabel(st)} (ส่งแล้ว ${stats.submittedBottles}/${stats.requiredBottles})`,
            time: stats.latestLate?.recordedAt || '',
            studentId: st.id
          });
        }
      });

      // 2. รายการมาสายล่าสุดวันนี้
      const todayLates = state.lateRecords
        .filter(r => r.status === 'ACTIVE' && r.academicYearId === ay.id && r.lateDate === todayStr)
        .sort((a, b) => (b.recordedAt || '').localeCompare(a.recordedAt || ''))
        .slice(0, 8);

      todayLates.forEach(r => {
        items.push({
          id: `late_${r.id}`,
          type: 'TODAY',
          title: `บันทึกมาสายวันนี้ เวลา ${r.lateTime} น.`,
          message: `${r.studentName} (${r.classroom}) • ครั้งที่ ${r.cumulativeCountSnapshot} โดย ${r.recordedByName}`,
          time: r.recordedAt || '',
          studentId: r.studentId
        });
      });

      return items;
    }

    function getReadNotifSet() {
      try { return new Set(JSON.parse(localStorage.getItem('kmcheck_read_notifs') || '[]')); }
      catch { return new Set(); }
    }

    function updateNotificationBadge() {
      const badge = document.getElementById('header-notif-badge');
      if (!badge) return;
      const items = buildSmartNotifications();
      const readSet = getReadNotifSet();
      const unreadCount = items.filter(x => !readSet.has(x.id)).length;
      if (unreadCount > 0) {
        badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }

    function markAllNotificationsRead() {
      const items = buildSmartNotifications();
      const ids = items.map(x => x.id);
      localStorage.setItem('kmcheck_read_notifs', JSON.stringify(ids));
      updateNotificationBadge();
      openNotificationsModal();
      showToast('ทำเครื่องหมายว่าอ่านแล้วทั้งหมด');
    }

    function openNotificationsModal() {
      const items = buildSmartNotifications();
      const readSet = getReadNotifSet();
      const unreadCount = items.filter(x => !readSet.has(x.id)).length;

      const html = `
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-slate-500">ทั้งหมด ${items.length} รายการ (ยังไม่อ่าน ${unreadCount})</span>
            ${unreadCount > 0 ? `<button type="button" onclick="markAllNotificationsRead()" class="text-xs font-bold text-brand-700 hover:underline">อ่านแล้วทั้งหมด</button>` : ''}
          </div>
          ${items.length === 0 ? `
            <div class="py-10 text-center text-xs text-slate-400">
              <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-2.5"><i data-lucide="bell-off" class="w-5 h-5"></i></div>
              ยังไม่มีการแจ้งเตือนในขณะนี้
            </div>
          ` : `
            <div class="space-y-2 max-h-[60vh] overflow-y-auto pr-0.5">
              ${items.slice(0, 40).map(n => {
                const isUnread = !readSet.has(n.id);
                const styleMap = {
                  QR_REQ: { bg: 'bg-emerald-50 border-emerald-300', icon: 'qr-code', iconCls: 'bg-emerald-600 text-white' },
                  URGENT: { bg: 'bg-red-50/70 border-red-200', icon: 'alert-triangle', iconCls: 'bg-red-100 text-red-700' },
                  PENDING: { bg: 'bg-amber-50/60 border-amber-200', icon: 'recycle', iconCls: 'bg-amber-100 text-amber-700' },
                  TODAY: { bg: 'bg-slate-50 border-slate-200/80', icon: 'clock-alert', iconCls: 'bg-brand-100 text-brand-700' }
                };
                const st = styleMap[n.type] || styleMap.TODAY;
                const clickAction = n.goBottles
                  ? `markSingleNotifRead('${escapeHtml(n.id)}'); closeModal(); navigateTo('bottles');`
                  : `markSingleNotifRead('${escapeHtml(n.id)}'); closeModal(); openStudentProfileModal('${escapeHtml(n.studentId)}');`;
                return `
                  <button type="button" onclick="${clickAction}" class="w-full p-3 rounded-2xl border text-left flex items-start gap-3 transition hover:brightness-95 ${st.bg} ${isUnread ? '' : 'opacity-70'}">
                    <div class="w-9 h-9 rounded-xl ${st.iconCls} flex items-center justify-center shrink-0 mt-0.5">
                      <i data-lucide="${st.icon}" class="w-4 h-4"></i>
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(n.title)}</span>
                        ${isUnread ? '<span class="w-2 h-2 rounded-full bg-brand-600 shrink-0"></span>' : ''}
                      </div>
                      <div class="text-[11px] text-slate-600 mt-0.5 leading-snug">${escapeHtml(n.message)}</div>
                      ${n.time ? `<div class="text-[10px] text-slate-400 mt-1">${formatThaiDateTime(n.time)}</div>` : ''}
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
      openModal('ศูนย์แจ้งเตือน', html, 'max-w-md');
    }

    function markSingleNotifRead(notifId) {
      const set = getReadNotifSet();
      set.add(notifId);
      localStorage.setItem('kmcheck_read_notifs', JSON.stringify(Array.from(set).slice(-300)));
      updateNotificationBadge();
    }

    function renderLoginUserDropdown(query = '') {
      const dd = document.getElementById('login-user-dropdown');
      const q = query.trim().toLowerCase();
      if (q.length < 3) {
        dd.innerHTML = `<div class="p-4 text-center text-xs text-slate-400">พิมพ์ชื่อหรือนามสกุลอย่างน้อย 3 ตัวอักษร</div>`;
        return;
      }
      const filtered = state.users
        .filter(u => u.isActive !== false && (u.fullName || '').toLowerCase().includes(q))
        .slice(0, 3);

      if (filtered.length === 0) {
        dd.innerHTML = `<div class="p-4 text-center text-xs text-slate-400">ไม่พบรายชื่อที่ค้นหา</div>`;
        return;
      }
      dd.innerHTML = filtered.map(u => `
        <button type="button" onclick="selectLoginUser('${u.id}')" class="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-brand-50/70 transition text-left">
          <div class="w-9 h-9 shrink-0 rounded-full bg-brand-100 text-brand-800 font-bold text-xs flex items-center justify-center">${escapeHtml((u.fullName || 'U').replace(/^(นาย|นางสาว|นาง|เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.|น\.ส\.)\s*/, '').slice(0, 2))}</div>
          <div class="min-w-0 flex-1">
            <div class="text-sm font-bold text-slate-800 truncate">${escapeHtml(u.fullName)}</div>
            <div class="text-[11px] text-slate-500 truncate">${escapeHtml(u.position || defaultPositionFor(u))}</div>
          </div>
        </button>
      `).join('');
    }

    function openLoginUserDropdown() {
      renderLoginUserDropdown(document.getElementById('login-user-search').value);
      document.getElementById('login-user-dropdown').classList.remove('hidden');
    }

    function toggleLoginUserDropdown() {
      const dd = document.getElementById('login-user-dropdown');
      if (dd.classList.contains('hidden')) openLoginUserDropdown();
      else dd.classList.add('hidden');
    }

    let _loginSearchTimer = null;
    function filterLoginUsers(val) {
      document.getElementById('login-selected-user-id').value = '';
      document.getElementById('login-user-dropdown').classList.remove('hidden');
      clearTimeout(_loginSearchTimer);
      _loginSearchTimer = setTimeout(() => renderLoginUserDropdown(val), 120);
    }

    function selectLoginUser(userId) {
      const u = state.users.find(x => x.id === userId);
      if (!u) return;
      document.getElementById('login-selected-user-id').value = u.id;
      document.getElementById('login-user-search').value = u.fullName;
      document.getElementById('login-user-dropdown').classList.add('hidden');
      document.getElementById('login-error').classList.add('hidden');
      document.getElementById('login-password').focus();
    }

    function togglePasswordVisibility() {
      const inp = document.getElementById('login-password');
      const eye = document.getElementById('login-pw-eye');
      if (inp.type === 'password') { inp.type = 'text'; eye.setAttribute('data-lucide', 'eye-off'); }
      else { inp.type = 'password'; eye.setAttribute('data-lucide', 'eye'); }
      refreshIcons();
    }

    async function handleLogin(e) {
      e.preventDefault();
      const errBox = document.getElementById('login-error');
      const errText = document.getElementById('login-error-text');
      errBox.classList.add('hidden');

      let userId = document.getElementById('login-selected-user-id').value;
      const typedName = document.getElementById('login-user-search').value.trim();
      const password = document.getElementById('login-password').value;

      if (!userId && typedName) {
        const matched = state.users.find(u => u.isActive !== false && u.fullName.trim() === typedName);
        if (matched) userId = matched.id;
      }

      const user = state.users.find(u => u.id === userId && u.isActive !== false);
      if (!user) {
        errText.textContent = 'กรุณาเลือกรายชื่อผู้ใช้งานจากรายการ';
        errBox.classList.remove('hidden');
        return;
      }

      const inputHash = await hashPassword(password);
      const validHash = user.useSharedPassword ? state.settings.defaultCouncilPasswordHash : user.passwordHash;
      if (inputHash !== validHash) {
        errText.textContent = 'รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง';
        errBox.classList.remove('hidden');
        return;
      }

      state.currentUser = user;
      sessionStorage.setItem('kmcheck_session_uid', user.id);
      await addAuditLog('LOGIN', 'USER', user.id, `${user.fullName} เข้าสู่ระบบ`);
      document.getElementById('login-password').value = '';
      enterApp();
    }

    async function handleLogout() {
      const ok = await showConfirm({ title: 'ออกจากระบบ', message: `ต้องการออกจากระบบบัญชี "${state.currentUser?.fullName || ''}" ใช่หรือไม่?`, okText: 'ออกจากระบบ' });
      if (!ok) return;
      await addAuditLog('LOGOUT', 'USER', state.currentUser?.id || '', `${state.currentUser?.fullName || ''} ออกจากระบบ`);
      state.currentUser = null;
      sessionStorage.removeItem('kmcheck_session_uid');
      document.getElementById('app-shell').classList.add('hidden');
      document.getElementById('login-view').classList.remove('hidden');
      document.getElementById('login-user-search').value = '';
      document.getElementById('login-selected-user-id').value = '';
      document.body.classList.remove('viewer-mode');
      refreshIcons();
    }

    function enterApp() {
      document.body.classList.toggle('viewer-mode', isViewer());
      if (isViewer() && !VIEWER_PAGES.includes(state.currentPage)) state.currentPage = 'dashboard';
      document.getElementById('login-view').classList.add('hidden');
      document.getElementById('app-shell').classList.remove('hidden');
      updateUserChrome();
      renderSidebarNav();
      navigateTo(state.currentPage || 'checkin', false);
      scrollToTopNow();
    }

    function updateUserChrome() {
      const u = state.currentUser;
      if (!u) return;
      document.getElementById('sidebar-user-avatar').innerHTML = renderAvatarHTML(u, 'w-9 h-9');
      document.getElementById('sidebar-user-name').textContent = u.fullName;
      document.getElementById('sidebar-user-role').textContent = u.position || defaultPositionFor(u);
      document.getElementById('header-user-avatar').innerHTML = renderAvatarHTML(u, 'w-full h-full');
      updateHeaderAY();
    }

    function updateHeaderAY() {
      try {
        const el = document.getElementById('header-ay-label');
        if (el) el.textContent = getCurrentAY().displayName;
      } catch (e) {}
    }

    function isAdmin() { return state.currentUser?.role === 'ADMIN'; }
    function isViewer() { return state.currentUser?.role === 'VIEWER'; }
    const VIEWER_PAGES = ['dashboard', 'students', 'history', 'reports'];
    function roleLabel(u) {
      if (!u) return '';
      if (u.role === 'ADMIN') return 'Admin';
      if (u.role === 'VIEWER') return 'ครู / ผู้บริหาร (ดูอย่างเดียว)';
      return 'สภานักเรียน';
    }
    function defaultPositionFor(u) {
      if (u?.role === 'ADMIN') return 'ผู้ดูแลระบบ';
      if (u?.role === 'VIEWER') return 'ครู / ผู้บริหาร';
      return 'สภานักเรียน';
    }
