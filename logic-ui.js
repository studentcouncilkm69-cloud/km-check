'use strict';

    /* =====================================================================
       4. BUSINESS LOGIC: CLASSROOMS, SEAT NUMBERS, RULES, STATS, AUDIT
    ===================================================================== */
    function normalizeAY(ay) {
      if (!ay) return { id: 'ay_2569_2', displayName: '2/2569', yearLabel: '2569', term: '2', isCurrent: true, status: 'ACTIVE' };
      const term = String(ay.term || '2').replace(/^'/, '').trim();
      const year = String(ay.yearLabel || '2569').replace(/^'/, '').trim();
      let disp = String(ay.displayName || '').replace(/^'/, '').trim();
      if (!disp || disp.length > 10 || disp.includes('T') || disp.includes('-') || disp.includes('GMT')) {
        disp = `${term}/${year}`;
      }
      return { ...ay, term, yearLabel: year, displayName: disp };
    }

    function getCurrentAY() {
      const found = state.academicYears.find(a => a.id === state.settings.currentAcademicYearId) || state.academicYears[0];
      return normalizeAY(found);
    }

    function getAllGradeLevels() {
      const set = new Set();
      state.classrooms.filter(c => c.isActive !== false).forEach(c => { if (c.gradeLevel) set.add(c.gradeLevel); });
      state.students.filter(s => s.status !== 'INACTIVE').forEach(s => { if (s.gradeLevel) set.add(s.gradeLevel); });
      return Array.from(set).sort((a, b) => a.localeCompare(b, 'th', { numeric: true }));
    }

    function getAllRoomLabels() {
      const set = new Set();
      state.classrooms.filter(c => c.isActive !== false).forEach(c => {
        const label = c.subgroup ? `${c.name} (${c.subgroup})` : c.name;
        if (label) set.add(label);
      });
      state.students.filter(s => s.status !== 'INACTIVE').forEach(s => {
        const label = getRoomLabel(s);
        if (label && label !== '-') set.add(label);
      });
      return Array.from(set).sort((a, b) => a.localeCompare(b, 'th', { numeric: true }));
    }

    function getStudentSeatNumberMap() {
      const byRoom = new Map();
      state.students
        .filter(s => s.status !== 'INACTIVE')
        .forEach(s => {
          const room = getRoomLabel(s);
          if (!byRoom.has(room)) byRoom.set(room, []);
          byRoom.get(room).push(s);
        });
      const seatMap = new Map();
      byRoom.forEach(list => {
        list.sort((a, b) => String(a.studentCode || '').localeCompare(String(b.studentCode || ''), undefined, { numeric: true }));
        list.forEach((st, idx) => seatMap.set(st.id, idx + 1));
      });
      return seatMap;
    }

    function getStudentSeatNumber(studentId) {
      return getStudentSeatNumberMap().get(studentId) || '-';
    }

    function getActiveRule() {
      return state.bottleRules.find(r => r.isActive) || state.bottleRules[state.bottleRules.length - 1] || {
        id: 'rule_default', version: 1, mode: 'TIERED_CUMULATIVE',
        tiers: [{ min: 1, max: 1, bottles: 3 }, { min: 2, max: 2, bottles: 5 }, { min: 3, max: null, bottles: 10 }]
      };
    }

    function calculateBottlesByRule(lateCount, rule = getActiveRule()) {
      if (lateCount <= 0) return 0;
      const tiers = [...(rule.tiers || [])].sort((a, b) => a.min - b.min);
      if (rule.mode === 'PER_INCIDENT') {
        let total = 0;
        for (let i = 1; i <= lateCount; i++) {
          const t = tiers.find(x => i >= x.min && (x.max === null || x.max === '' || i <= x.max)) || tiers[tiers.length - 1];
          total += Number(t?.bottles || 0);
        }
        return total;
      } else {
        const t = tiers.find(x => lateCount >= x.min && (x.max === null || x.max === '' || lateCount <= x.max)) || tiers[tiers.length - 1];
        return Number(t?.bottles || 0);
      }
    }

    function getStudentStats(studentId, ayId = getCurrentAY().id) {
      const lates = state.lateRecords.filter(r => r.studentId === studentId && r.status === 'ACTIVE' && (!ayId || r.academicYearId === ayId));
      const subs = state.bottleSubmissions.filter(s => s.studentId === studentId && s.status === 'ACTIVE' && (!ayId || s.academicYearId === ayId));
      const lateCount = lates.length;
      const requiredBottles = calculateBottlesByRule(lateCount);
      const submittedBottles = subs.reduce((sum, s) => sum + Number(s.quantity || 0), 0);
      const remainingBottles = Math.max(0, requiredBottles - submittedBottles);

      let bottleStatus = 'NONE', bottleStatusLabel = 'ไม่มีรายการ';
      if (requiredBottles > 0) {
        if (remainingBottles === 0) { bottleStatus = 'COMPLETED'; bottleStatusLabel = 'ส่งครบแล้ว'; }
        else if (submittedBottles > 0) { bottleStatus = 'PARTIAL'; bottleStatusLabel = 'ส่งบางส่วน'; }
        else { bottleStatus = 'PENDING'; bottleStatusLabel = 'รอดำเนินการ'; }
      }
      const latestLate = lates.sort((a, b) => (b.lateDate + b.lateTime).localeCompare(a.lateDate + a.lateTime))[0] || null;
      return { lateCount, requiredBottles, submittedBottles, remainingBottles, bottleStatus, bottleStatusLabel, latestLate };
    }

    function getRoomLabel(st) {
      const base = st.classroom || `${st.gradeLevel || ''}`.trim() || '-';
      return st.subgroup ? `${base} (${st.subgroup})` : base;
    }

    async function addAuditLog(actionType, entityType, entityId, summary, beforeData = null, afterData = null) {
      const entry = {
        id: uid('audit'),
        actorId: state.currentUser?.id || 'system',
        actorName: state.currentUser?.fullName || 'ระบบ',
        actionType, entityType, entityId, summary, beforeData, afterData,
        createdAt: getBangkokDateParts().iso
      };
      state.auditLogs.unshift(entry);
      await dbPut('auditLogs', entry, true);
    }

    /* =====================================================================
       5. UI HELPERS
    ===================================================================== */
    function showToast(message, type = 'success') {
      const container = document.getElementById('toast-container');
      const colors = { success: 'bg-emerald-600 text-white', error: 'bg-red-600 text-white', warning: 'bg-amber-500 text-white', info: 'bg-slate-800 text-white' };
      const icons = { success: 'check-circle-2', error: 'alert-circle', warning: 'alert-triangle', info: 'info' };
      const el = document.createElement('div');
      el.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-lg text-sm font-medium transition-all duration-300 translate-y-2 opacity-0 ${colors[type] || colors.info}`;
      el.innerHTML = `<i data-lucide="${icons[type] || 'info'}" class="w-4 h-4 shrink-0"></i><span class="flex-1">${escapeHtml(message)}</span>`;
      container.appendChild(el);
      refreshIcons();
      requestAnimationFrame(() => el.classList.remove('translate-y-2', 'opacity-0'));
      setTimeout(() => { el.classList.add('opacity-0', 'translate-y-2'); setTimeout(() => el.remove(), 300); }, 3200);
    }

    function showConfirm({ title = 'ยืนยันการทำรายการ', message = '', okText = 'ยืนยัน', requireReason = false } = {}) {
      return new Promise(resolve => {
        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-message').textContent = message;
        document.getElementById('confirm-ok-btn').textContent = okText;
        const rWrap = document.getElementById('confirm-reason-wrap');
        const rInp = document.getElementById('confirm-reason-input');
        rInp.value = '';
        rWrap.classList.toggle('hidden', !requireReason);
        document.getElementById('confirm-modal').classList.remove('hidden');
        refreshIcons();

        const cleanup = (val) => {
          document.getElementById('confirm-modal').classList.add('hidden');
          document.getElementById('confirm-ok-btn').onclick = null;
          document.getElementById('confirm-cancel-btn').onclick = null;
          resolve(val);
        };
        document.getElementById('confirm-cancel-btn').onclick = () => cleanup(false);
        document.getElementById('confirm-ok-btn').onclick = () => {
          if (requireReason && !rInp.value.trim()) return showToast('กรุณาระบุเหตุผลก่อนยืนยัน', 'warning');
          cleanup(requireReason ? rInp.value.trim() : true);
        };
      });
    }

    function openModal(title, html, maxWidth = 'max-w-2xl') {
      const panel = document.getElementById('app-modal-panel');
      panel.className = `bg-white rounded-t-[28px] sm:rounded-3xl shadow-2xl w-full ${maxWidth} max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden border border-slate-100 sm:my-auto`;
      document.getElementById('app-modal-title').textContent = title;
      document.getElementById('app-modal-body').innerHTML = html;
      document.getElementById('app-modal').classList.remove('hidden');
      refreshIcons();
    }

    function closeModal() { document.getElementById('app-modal').classList.add('hidden'); }
