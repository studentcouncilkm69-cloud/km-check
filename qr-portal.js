'use strict';

    /* =====================================================================
       18. STUDENT QR BOTTLE SELF-SUBMISSION PORTAL (ULTRA-FAST & 60s AUTO)
    ===================================================================== */
    let qrPortalSelectedStudentId = '';
    let qrPortalQty = 1;
    let qrPortalSubmittedTicket = null;
    let qrPortalIsAutoMode = false;
    let qrPortalToken = '';

    async function initStudentQRPortal() {
      const params = new URLSearchParams(window.location.search);
      qrPortalIsAutoMode = params.get('auto') === '1';
      qrPortalToken = params.get('tk') || '';

      document.getElementById('login-view').classList.add('hidden');
      document.getElementById('app-shell').classList.add('hidden');
      document.getElementById('student-qr-view').classList.remove('hidden');
      scrollToTopNow();

      await loadLocalDataIntoState();
      applyQRPortalBranding();
      renderStudentQRPortal();

      if (getGasApiUrl()) {
        await loadAllData(false);
        applyQRPortalBranding();
        renderStudentQRPortal();
      }
    }

    function applyQRPortalBranding() {
      const logo = (EMBEDDED_LOGO_DATA_URL && (!state.settings.logoUrl || /postimg\.cc/.test(state.settings.logoUrl))) ? EMBEDDED_LOGO_DATA_URL : (state.settings.logoUrl || DEFAULT_LOGO_URL);
      const logoEl = document.getElementById('qr-portal-logo');
      if (logoEl) logoEl.src = logo;
      const schoolEl = document.getElementById('qr-portal-school');
      if (schoolEl) schoolEl.textContent = `สภานักเรียน${state.settings.schoolName || 'โรงเรียนคำม่วง'}`;
    }

    function renderStudentQRPortal() {
      const body = document.getElementById('qr-portal-body');
      if (!body) return;

      // ตรวจสอบอายุ QR Code 60 วินาทีในโหมดตัดยอดอัตโนมัติ
      if (qrPortalIsAutoMode && !qrPortalSubmittedTicket && !verifyDynamicQRToken(qrPortalToken)) {
        body.innerHTML = `
          <div class="text-center space-y-4 py-4">
            <div class="w-16 h-16 rounded-full bg-red-100 text-red-700 mx-auto flex items-center justify-center">
              <i data-lucide="timer-off" class="w-9 h-9"></i>
            </div>
            <div>
              <h2 class="text-lg font-extrabold text-red-800">QR Code หมดอายุแล้ว</h2>
              <p class="text-xs text-slate-600 mt-1 leading-relaxed">รหัส QR สำหรับส่งขวดจะเปลี่ยนใหม่อัตโนมัติทุก 60 วินาที<br>กรุณาสแกน QR ใหม่จากหน้าจอของสภานักเรียนอีกครั้งครับ</p>
            </div>
          </div>
        `;
        refreshIcons();
        return;
      }

      if (qrPortalSubmittedTicket) {
        const t = qrPortalSubmittedTicket;
        const isAutoDone = Boolean(t.autoApproved);
        body.innerHTML = `
          <div class="text-center space-y-4 py-2">
            <div class="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <i data-lucide="check-circle-2" class="w-9 h-9"></i>
            </div>
            <div>
              <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">${isAutoDone ? 'ตัดยอดขวดสำเร็จทันที' : 'ส่งคิวสำเร็จแล้ว'}</span>
              <h2 class="text-xl font-extrabold text-slate-900 mt-2">${isAutoDone ? 'บันทึกการส่งขวดเรียบร้อย!' : 'ยื่นหน้าจอนี้ให้สภานักเรียน'}</h2>
              <p class="text-xs text-slate-500 mt-1">${isAutoDone ? 'โชว์หน้าจอนี้ให้สภานักเรียนดูได้เลย' : 'เพื่อตรวจนับขวดจริงและกดยืนยันรับขวด'}</p>
            </div>
            <div class="p-4 rounded-3xl bg-slate-50 border-2 border-dashed border-emerald-300 space-y-1.5">
              <div class="text-base font-extrabold text-slate-900">${escapeHtml(t.studentName)}</div>
              <div class="text-xs text-slate-600">รหัส ${escapeHtml(t.studentCode)} • ห้อง ${escapeHtml(t.classroom || '-')}</div>
              <div class="pt-2">
                <span class="inline-block px-5 py-2 rounded-2xl bg-emerald-600 text-white text-2xl font-extrabold">+${t.quantity} ขวด</span>
              </div>
              <div class="text-[11px] text-slate-400 pt-1">เวลาบันทึก ${formatThaiDateTime(t.requestedAt)}</div>
            </div>
            <button type="button" onclick="resetQRPortal()" class="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold">ทำรายการใหม่อีกครั้ง</button>
          </div>
        `;
        refreshIcons();
        return;
      }

      if (qrPortalSelectedStudentId) {
        const st = state.students.find(s => s.id === qrPortalSelectedStudentId);
        if (st) {
          const stats = getStudentStats(st.id);
          body.innerHTML = `
            <div class="space-y-4">
              <div class="flex items-center justify-between gap-2">
                <button type="button" onclick="qrPortalSelectedStudentId=''; renderStudentQRPortal();" class="text-xs font-bold text-slate-500 hover:text-brand-700 flex items-center gap-1">
                  <i data-lucide="arrow-left" class="w-4 h-4"></i> เปลี่ยนชื่อนักเรียน
                </button>
                <span class="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">${escapeHtml(getRoomLabel(st))}</span>
              </div>

              <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div class="text-base font-extrabold text-slate-900">${escapeHtml(st.prefix || '')}${escapeHtml(st.firstName)} ${escapeHtml(st.lastName)}</div>
                <div class="text-xs text-slate-500 mt-0.5">รหัสนักเรียน ${escapeHtml(st.studentCode)} • มาสายสะสม ${stats.lateCount} ครั้ง</div>
                <div class="grid grid-cols-3 gap-2 mt-3 text-center">
                  <div class="p-2 rounded-xl bg-white border border-slate-200/70"><div class="text-[10px] text-slate-400">ต้องเก็บ</div><div class="text-lg font-extrabold text-slate-800">${stats.requiredBottles}</div></div>
                  <div class="p-2 rounded-xl bg-white border border-slate-200/70"><div class="text-[10px] text-slate-400">ส่งแล้ว</div><div class="text-lg font-extrabold text-emerald-700">${stats.submittedBottles}</div></div>
                  <div class="p-2 rounded-xl bg-amber-50 border border-amber-200"><div class="text-[10px] text-amber-700 font-bold">ค้างส่ง</div><div class="text-lg font-extrabold text-amber-700">${stats.remainingBottles}</div></div>
                </div>
              </div>

              ${stats.remainingBottles <= 0 ? `
                <div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
                  <div class="text-sm font-extrabold text-emerald-800">ไม่มีขวดค้างส่งแล้ว</div>
                  <div class="text-xs text-emerald-700">ยอดการส่งขวดของคุณครบเรียบร้อยแล้วครับ</div>
                </div>
              ` : `
                <div class="space-y-2.5">
                  <label class="block text-xs font-bold text-slate-700 text-center">จำนวนขวดที่นำมาส่งครั้งนี้</label>
                  <div class="flex items-center justify-center gap-3">
                    <button type="button" onclick="adjustQRBottleQty(-1, ${stats.remainingBottles})" class="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xl font-extrabold flex items-center justify-center">-</button>
                    <input id="qr-qty-input" type="number" min="1" max="${stats.remainingBottles}" value="${qrPortalQty}" onchange="qrPortalQty=Math.max(1, Math.min(${stats.remainingBottles}, parseInt(this.value,10)||1)); this.value=qrPortalQty;" class="w-24 h-12 text-center rounded-2xl border-2 border-brand-200 text-2xl font-extrabold text-brand-800" />
                    <button type="button" onclick="adjustQRBottleQty(1, ${stats.remainingBottles})" class="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xl font-extrabold flex items-center justify-center">+</button>
                  </div>
                  <div class="text-center">
                    <button type="button" onclick="qrPortalQty=${stats.remainingBottles}; document.getElementById('qr-qty-input').value=${stats.remainingBottles};" class="text-xs font-bold text-brand-700 hover:underline">ส่งครบทั้งหมด (${stats.remainingBottles} ขวด)</button>
                  </div>
                </div>

                <button id="qr-submit-btn" type="button" onclick="submitStudentQRBottleRequest('${st.id}')" class="w-full py-3.5 rounded-2xl hero-red-gradient text-white font-extrabold text-sm shadow-lg shadow-brand-700/25 flex items-center justify-center gap-2 transition active:scale-[0.99]">
                  <i data-lucide="${qrPortalIsAutoMode ? 'check-circle-2' : 'send'}" class="w-4 h-4"></i><span>${qrPortalIsAutoMode ? 'ยืนยันส่งขวด (ตัดยอดทันที)' : 'ส่งคำขอส่งขวดให้สภานักเรียนยืนยัน'}</span>
                </button>
              `}
            </div>
          `;
          refreshIcons();
          return;
        }
      }

      const lastId = localStorage.getItem('kmcheck_qr_last_stu');
      const lastStu = lastId ? state.students.find(s => s.id === lastId && s.status !== 'INACTIVE') : null;

      body.innerHTML = `
        <div class="space-y-4">
          ${lastStu ? `
            <button type="button" onclick="selectQRStudent('${lastStu.id}')" class="w-full p-3.5 rounded-2xl bg-brand-50/70 border border-brand-200 text-left flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[10px] font-bold text-brand-700">ใช้งานล่าสุด</div>
                <div class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(lastStu.prefix || '')}${escapeHtml(lastStu.firstName)} ${escapeHtml(lastStu.lastName)}</div>
                <div class="text-[11px] text-slate-500">รหัส ${escapeHtml(lastStu.studentCode)} • ${escapeHtml(getRoomLabel(lastStu))}</div>
              </div>
              <span class="px-3 py-1.5 rounded-xl bg-brand-700 text-white text-xs font-bold shrink-0">เลือก</span>
            </button>
          ` : ''}
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">ค้นหาชื่อ หรือ รหัสนักเรียนของคุณ</label>
            <div class="relative">
              <i data-lucide="search" class="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
              <input id="qr-stu-search" type="text" oninput="filterQRStudents(this.value)" placeholder="พิมพ์รหัสนักเรียน หรือ ชื่อ-นามสกุล..." class="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm font-medium focus:outline-none focus:border-brand-600" />
            </div>
          </div>
          <div id="qr-stu-results" class="space-y-2 max-h-80 overflow-y-auto">
            <div class="py-6 text-center text-xs text-slate-400">พิมพ์รหัสนักเรียนหรือชื่อของคุณเพื่อเช็กยอดค้างและส่งขวด</div>
          </div>
        </div>
      `;
      refreshIcons();
    }

    function filterQRStudents(val) {
      const box = document.getElementById('qr-stu-results');
      if (!box) return;
      const q = (val || '').trim().toLowerCase();
      if (q.length < 2) {
        box.innerHTML = `<div class="py-6 text-center text-xs text-slate-400">พิมพ์รหัสนักเรียนหรือชื่อของคุณเพื่อเช็กยอดค้างและส่งขวด</div>`;
        return;
      }
      const matches = state.students
        .filter(s => s.status !== 'INACTIVE')
        .filter(s => (s.studentCode || '').toLowerCase().includes(q) || (`${s.firstName} ${s.lastName}`).toLowerCase().includes(q) || getRoomLabel(s).toLowerCase().includes(q))
        .slice(0, 5);

      if (matches.length === 0) {
        box.innerHTML = `<div class="py-6 text-center text-xs text-slate-400">ไม่พบรายชื่อนักเรียน</div>`;
        return;
      }
      box.innerHTML = matches.map(st => {
        const stats = getStudentStats(st.id);
        return `
          <button type="button" onclick="selectQRStudent('${st.id}')" class="w-full p-3.5 rounded-2xl border border-slate-200 hover:border-brand-400 text-left flex items-center justify-between gap-2 transition">
            <div class="min-w-0">
              <div class="text-sm font-bold text-slate-900 truncate">${escapeHtml(st.prefix || '')}${escapeHtml(st.firstName)} ${escapeHtml(st.lastName)}</div>
              <div class="text-[11px] text-slate-500">รหัส ${escapeHtml(st.studentCode)} • ${escapeHtml(getRoomLabel(st))}</div>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${stats.remainingBottles > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}">ค้าง ${stats.remainingBottles}</span>
          </button>
        `;
      }).join('');
    }

    function selectQRStudent(studentId) {
      const stats = getStudentStats(studentId);
      qrPortalSelectedStudentId = studentId;
      qrPortalQty = Math.max(1, stats.remainingBottles || 1);
      localStorage.setItem('kmcheck_qr_last_stu', studentId);
      renderStudentQRPortal();
    }

    function adjustQRBottleQty(delta, maxVal) {
      qrPortalQty = Math.max(1, Math.min(maxVal, qrPortalQty + delta));
      const inp = document.getElementById('qr-qty-input');
      if (inp) inp.value = qrPortalQty;
    }

    async function submitStudentQRBottleRequest(studentId) {
      const st = state.students.find(s => s.id === studentId);
      if (!st) return;

      if (qrPortalIsAutoMode && !verifyDynamicQRToken(qrPortalToken)) {
        renderStudentQRPortal();
        return showToast('QR Code หมดอายุแล้ว กรุณาสแกนใหม่จากหน้าจอสภานักเรียน', 'error');
      }

      const btn = document.getElementById('qr-submit-btn');
      if (btn) { btn.disabled = true; btn.textContent = 'กำลังบันทึก...'; }
      const nowIso = getBangkokDateParts().iso;

      if (qrPortalIsAutoMode) {
        // โหมด QR เปลี่ยนทุก 60 วินาที: ตัดยอดขวดให้อัตโนมัติทันที
        const sub = {
          id: uid('bsub'),
          studentId: st.id,
          studentCode: st.studentCode,
          studentName: `${st.prefix || ''}${st.firstName} ${st.lastName}`,
          academicYearId: getCurrentAY().id,
          quantity: qrPortalQty,
          notes: 'ส่งผ่าน QR อัตโนมัติ (60 วิ)',
          isOverride: false,
          receivedById: 'qr_auto',
          receivedByName: 'สแกน QR อัตโนมัติ',
          status: 'ACTIVE',
          voidReason: '',
          voidedBy: '',
          submittedAt: nowIso
        };
        try {
          state.bottleSubmissions.unshift(sub);
          await dbPut('bottleSubmissions', sub);
          qrPortalSubmittedTicket = {
            studentName: sub.studentName,
            studentCode: sub.studentCode,
            classroom: st.classroom || '',
            quantity: sub.quantity,
            requestedAt: nowIso,
            autoApproved: true
          };
          renderStudentQRPortal();
        } catch (err) {
          showToast('บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง', 'error');
          if (btn) { btn.disabled = false; btn.textContent = 'ยืนยันส่งขวด (ตัดยอดทันที)'; }
        }
        return;
      }

      const req = {
        id: uid('breq'),
        studentId: st.id,
        studentCode: st.studentCode,
        studentName: `${st.prefix || ''}${st.firstName} ${st.lastName}`,
        classroom: st.classroom || '',
        subgroup: st.subgroup || '',
        academicYearId: getCurrentAY().id,
        quantity: qrPortalQty,
        status: 'PENDING',
        requestedAt: nowIso,
        handledById: '',
        handledByName: '',
        handledAt: ''
      };

      try {
        state.bottleRequests.unshift(req);
        await dbPut('bottleRequests', req);
        qrPortalSubmittedTicket = req;
        renderStudentQRPortal();
      } catch (err) {
        showToast('ส่งคำขอไม่สำเร็จ กรุณาลองใหม่อีกครั้ง', 'error');
        if (btn) { btn.disabled = false; btn.textContent = 'ส่งคำขอส่งขวดให้สภานักเรียนยืนยัน'; }
      }
    }

    function resetQRPortal() {
      qrPortalSubmittedTicket = null;
      qrPortalSelectedStudentId = '';
      renderStudentQRPortal();
    }
