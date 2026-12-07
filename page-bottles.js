'use strict';

    /* =====================================================================
       10. PAGE 3: BOTTLE SUBMISSIONS + HERO CARD WITH LIVE QR (60s ROTATE)
    ===================================================================== */
    function renderBottlesPage(container) {
      const ay = getCurrentAY();
      const activeStudents = state.students.filter(s => s.status !== 'INACTIVE');
      let totalRem = 0, totalSub = 0, pendingStudents = 0;
      activeStudents.forEach(st => {
        const s = getStudentStats(st.id, ay.id);
        totalRem += s.remainingBottles;
        totalSub += s.submittedBottles;
        if (s.remainingBottles > 0) pendingStudents++;
      });

      const isAuto = state.bottleQRAutoMode;
      container.innerHTML = `
        <div class="space-y-4">
          <!-- HERO RED CARD (เหมือนหน้าบันทึกการมาสาย + ไอคอนขวดน้ำ + QR มุมขวา) -->
          <div class="hero-red-gradient rounded-[28px] p-4 sm:p-5 text-white shadow-lg shadow-brand-900/15">
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0 flex-1 space-y-2.5">
                <div class="flex items-center gap-3">
                  <div class="w-11 h-11 rounded-2xl bg-white text-brand-700 flex items-center justify-center shadow-sm shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6">
                      <path d="M9 2h6"/>
                      <path d="M10 2v3l-2.5 3A2 2 0 0 0 7 9.3V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9.3a2 2 0 0 0-.5-1.3L14 5V2"/>
                      <path d="M7 13h10"/>
                      <path d="M7 17h10"/>
                    </svg>
                  </div>
                  <div class="min-w-0">
                    <h1 class="text-lg sm:text-xl font-extrabold leading-tight truncate">บันทึกส่งขวด</h1>
                    <div class="flex items-center gap-1.5 flex-wrap mt-0.5">
                      <span class="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">ส่งแล้ว ${totalSub.toLocaleString()} ขวด</span>
                      <span class="text-xs text-red-100">ค้าง ${totalRem.toLocaleString()} ขวด (${pendingStudents} คน)</span>
                    </div>
                  </div>
                </div>

                <!-- สวิตช์สลับโหมด QR -->
                <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <button type="button" onclick="toggleBottleQRMode(true)" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition ${isAuto ? 'bg-white text-brand-800 shadow-xs' : 'bg-white/15 text-white hover:bg-white/25'}">
                    ⚡ ตัดยอดอัตโนมัติ (เปลี่ยนทุก 60 วิ)
                  </button>
                  <button type="button" onclick="toggleBottleQRMode(false)" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition ${!isAuto ? 'bg-white text-brand-800 shadow-xs' : 'bg-white/15 text-white hover:bg-white/25'}">
                    ป้ายถาวร (รอยืนยัน)
                  </button>
                </div>
              </div>

              <!-- QR CODE มุมขวาบนการ์ด (แตะขยายเต็มจอได้ทันที) -->
              <button type="button" onclick="openBottleQRModal()" class="shrink-0 bg-white rounded-2xl p-2 shadow-md hover:scale-[1.03] active:scale-95 transition flex flex-col items-center group" title="แตะเพื่อขยาย QR Code">
                <div id="bottle-hero-qr-box" class="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center overflow-hidden rounded-lg"></div>
                <div class="mt-1 flex items-center gap-1 text-[10px] font-extrabold text-brand-800">
                  <i data-lucide="maximize-2" class="w-3 h-3"></i>
                  <span id="bottle-hero-qr-timer">${isAuto ? `เปลี่ยนใน ${getQRSecondsRemaining()} วิ` : 'ขยาย QR'}</span>
                </div>
              </button>
            </div>
          </div>

          <div id="bottle-qr-queue-wrap"></div>

          <div class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
            <div class="relative flex-1"><i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i><input type="text" value="${escapeHtml(state.bottleSearch)}" oninput="state.bottleSearch=this.value; renderBottlesListOnly();" placeholder="ค้นหารหัสนักเรียน ชื่อ-สกุล หรือห้องเรียน..." class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600" /></div>
            <select onchange="state.bottleStatusFilter=this.value; renderBottlesListOnly();" class="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-slate-50">
              <option value="">ทุกสถานะ</option>
              <option value="PENDING" ${state.bottleStatusFilter === 'PENDING' ? 'selected' : ''}>รอดำเนินการ</option>
              <option value="PARTIAL" ${state.bottleStatusFilter === 'PARTIAL' ? 'selected' : ''}>ส่งบางส่วน</option>
              <option value="COMPLETED" ${state.bottleStatusFilter === 'COMPLETED' ? 'selected' : ''}>ส่งครบแล้ว</option>
            </select>
          </div>
          <div id="bottles-list-wrap" class="space-y-5"></div>
        </div>
      `;
      renderBottlesListOnly();
      startBottleQRClock();
    }

    function toggleBottleQRMode(isAuto) {
      state.bottleQRAutoMode = Boolean(isAuto);
      localStorage.setItem('kmcheck_qr_auto_mode', isAuto ? '1' : '0');
      renderPageById('bottles');
    }

    function getBottleQRPortalUrl(forceAuto = null) {
      const isAuto = forceAuto === null ? state.bottleQRAutoMode : forceAuto;
      const base = `${window.location.origin}${window.location.pathname}?mode=bottle-qr`;
      if (!isAuto) return base;
      const slot = getCurrentQRSlot();
      const tk = computeQRSlotToken(slot);
      return `${base}&auto=1&tk=${encodeURIComponent(tk)}`;
    }

    function renderQRCodeIntoBox(el, url, size) {
      if (!el) return;
      el.innerHTML = '';
      if (window.QRCode) {
        new QRCode(el, { text: url, width: size, height: size, colorDark: '#0f172a', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
      } else {
        el.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(url)}" alt="QR Code" style="width:${size}px;height:${size}px;" />`;
      }
    }

    function updateAllVisibleBottleQRs(forceRedraw = false) {
      const curSlot = getCurrentQRSlot();
      const remSec = getQRSecondsRemaining();
      const isAuto = state.bottleQRAutoMode;
      const needRedraw = forceRedraw || (isAuto && curSlot !== bottleQRCurrentSlot);

      const heroTimer = document.getElementById('bottle-hero-qr-timer');
      if (heroTimer) heroTimer.textContent = isAuto ? `เปลี่ยนใน ${remSec} วิ` : 'ขยาย QR';

      const modalTimer = document.getElementById('bottle-modal-qr-timer');
      if (modalTimer) modalTimer.textContent = isAuto ? `รหัสจะเปลี่ยนใหม่อัตโนมัติใน ${remSec} วินาที` : 'ป้าย QR ถาวร (นักเรียนสแกนแล้วรอยืนยัน)';

      if (needRedraw) {
        bottleQRCurrentSlot = curSlot;
        const url = getBottleQRPortalUrl();
        const heroBox = document.getElementById('bottle-hero-qr-box');
        if (heroBox) renderQRCodeIntoBox(heroBox, url, 88);
        const modalBox = document.getElementById('bottle-qr-canvas-box');
        if (modalBox) renderQRCodeIntoBox(modalBox, url, 240);
      }
    }

    function startBottleQRClock() {
      stopBottleQRClock();
      updateAllVisibleBottleQRs(true);
      bottleQRRefreshInterval = setInterval(() => {
        if (state.currentPage !== 'bottles' && !document.getElementById('bottle-qr-canvas-box')) {
          stopBottleQRClock();
          return;
        }
        updateAllVisibleBottleQRs(false);
      }, 1000);
    }

    async function refreshBottleQueueNow() {
      showToast('กำลังตรวจสอบคิวส่งขวดล่าสุด...', 'info');
      await loadAllData(false);
      updateNotificationBadge();
      if (state.currentPage === 'bottles') renderBottlesListOnly();
      showToast('อัปเดตคิวเรียบร้อยแล้ว');
    }

    function openBottleQRModal() {
      const isAuto = state.bottleQRAutoMode;
      const portalUrl = getBottleQRPortalUrl();
      openModal(isAuto ? 'QR สแกนส่งขวด (ตัดยอดอัตโนมัติ 60 วิ)' : 'QR ป้ายถาวร (รอยืนยัน)', `
        <div class="flex flex-col items-center text-center space-y-4">
          <div class="p-3 rounded-2xl ${isAuto ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-brand-50/70 border-brand-100 text-brand-900'} border text-xs leading-relaxed w-full">
            ${isAuto
              ? '<b>โหมดรวดเร็ว:</b> นับขวดครบแล้วยื่นหน้าจอให้นักเรียนสแกน ระบบจะตัดยอดขวดให้อัตโนมัติทันที (รหัสเปลี่ยนทุก 60 วิ กันแอบสแกนจากที่บ้าน)'
              : '<b>โหมดป้ายถาวร:</b> บันทึกรูปนี้ไปปริ้นท์แปะจุดรับขวดได้ เมื่อนักเรียนสแกนส่งแล้ว รายการจะเข้าคิวให้สภานักเรียนกดยืนยัน'
            }
          </div>
          <div class="p-4 bg-white rounded-3xl border-2 border-brand-200 shadow-sm flex flex-col items-center">
            <div id="bottle-qr-canvas-box" class="w-60 h-60 flex items-center justify-center"></div>
            <div class="mt-2.5 text-xs font-extrabold text-brand-800">สแกนเพื่อส่งขวด • ${escapeHtml(state.settings.schoolName || 'โรงเรียนคำม่วง')}</div>
            <div id="bottle-modal-qr-timer" class="mt-1 text-[11px] font-bold ${isAuto ? 'text-emerald-700' : 'text-slate-500'}">${isAuto ? `รหัสจะเปลี่ยนใหม่อัตโนมัติใน ${getQRSecondsRemaining()} วินาที` : 'ป้าย QR ถาวร (นักเรียนสแกนแล้วรอยืนยัน)'}</div>
          </div>
          <div class="w-full flex flex-col sm:flex-row gap-2">
            <button type="button" onclick="copyBottleQRLink()" class="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5">
              <i data-lucide="copy" class="w-4 h-4"></i> คัดลอกลิงก์
            </button>
            <button type="button" onclick="downloadBottleQRImage()" class="flex-1 py-2.5 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center justify-center gap-1.5">
              <i data-lucide="share" class="w-4 h-4"></i> บันทึก / แชร์รูป QR
            </button>
          </div>
          <p class="text-[11px] text-slate-400">บน iPad/iPhone กดปุ่ม <b>บันทึก / แชร์รูป QR</b> แล้วเลือก <b>บันทึกรูปภาพ</b> เพื่อเก็บลงอัลบั้มรูป หรือแตะค้างที่รูป QR ได้เลย</p>
        </div>
      `, 'max-w-sm');

      setTimeout(() => {
        const box = document.getElementById('bottle-qr-canvas-box');
        if (box) renderQRCodeIntoBox(box, portalUrl, 240);
      }, 40);
    }

    async function copyBottleQRLink() {
      const url = getBottleQRPortalUrl();
      try {
        await navigator.clipboard.writeText(url);
        showToast('คัดลอกลิงก์จุดรับส่งขวดแล้ว');
      } catch {
        showToast('ไม่สามารถคัดลอกอัตโนมัติได้', 'warning');
      }
    }

    async function downloadBottleQRImage() {
      const box = document.getElementById('bottle-qr-canvas-box');
      const qrCanvas = box?.querySelector('canvas');
      const qrImg = box?.querySelector('img');
      const srcData = qrCanvas ? qrCanvas.toDataURL('image/png') : (qrImg?.src || '');
      if (!srcData) return showToast('ไม่พบรูป QR Code', 'error');

      try {
        // สร้างการ์ดรูป QR พร้อมข้อความหัวข้อและขอบขาว สวยพร้อมปริ้นท์/บันทึกลงอัลบั้ม
        const outCanvas = document.createElement('canvas');
        outCanvas.width = 640;
        outCanvas.height = 760;
        const ctx = outCanvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(0, 0, outCanvas.width, 110);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px "Noto Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('สแกนเพื่อส่งขวด • KM Check', 320, 52);
        ctx.font = '22px "Noto Sans Thai", sans-serif';
        ctx.fillText(state.settings.schoolName || 'โรงเรียนคำม่วง', 320, 88);

        await new Promise((res, rej) => {
          const im = new Image();
          im.crossOrigin = 'anonymous';
          im.onload = () => { ctx.drawImage(im, 90, 145, 460, 460); res(); };
          im.onerror = rej;
          im.src = srcData;
        });

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 24px "Noto Sans Thai", sans-serif';
        ctx.fillText('ใช้กล้องมือถือสแกนเพื่อแจ้งส่งขวด', 320, 665);
        ctx.fillStyle = '#64748b';
        ctx.font = '18px "Noto Sans Thai", sans-serif';
        ctx.fillText('สภานักเรียน' + (state.settings.schoolName || 'โรงเรียนคำม่วง'), 320, 705);

        const blob = await new Promise(resolve => outCanvas.toBlob(resolve, 'image/png'));
        const file = new File([blob], 'KMCheck_QR_Bottle.png', { type: 'image/png' });

        // บน iPad / iPhone ใช้ Share Sheet เพื่อให้กด "บันทึกรูปภาพ" ลงแอปรูปภาพได้ทันที
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'QR Code จุดรับส่งขวด KM Check' });
          return;
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'KMCheck_QR_Bottle.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        showToast('ดาวน์โหลดรูป QR Code แล้ว (อยู่ในโฟลเดอร์ดาวน์โหลด)');
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast('บันทึกรูปไม่สำเร็จ ลองแตะค้างที่รูป QR เพื่อกดบันทึกรูปภาพ', 'warning');
      }
    }

    function renderBottleQRQueueSection() {
      const qWrap = document.getElementById('bottle-qr-queue-wrap');
      if (!qWrap) return;
      const ay = getCurrentAY();
      const pending = state.bottleRequests
        .filter(r => r.status === 'PENDING' && (!r.academicYearId || r.academicYearId === ay.id))
        .sort((a, b) => (b.requestedAt || '').localeCompare(a.requestedAt || ''));

      if (pending.length === 0) {
        qWrap.innerHTML = '';
        return;
      }

      qWrap.innerHTML = `
        <div class="bg-emerald-50/90 border-2 border-emerald-300 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <i data-lucide="qr-code" class="w-5 h-5"></i>
              </div>
              <div>
                <h3 class="text-sm font-extrabold text-emerald-950">คิวรอยืนยันจากนักเรียนสแกน QR (${pending.length})</h3>
                <p class="text-[11px] text-emerald-800/80">ตรวจนับขวดจริงตรงหน้า แล้วกดยืนยันได้ทันที</p>
              </div>
            </div>
            ${pending.length > 1 ? `
              <button type="button" onclick="approveAllBottleRequests()" class="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold shadow-xs">
                ยืนยันทั้งหมด (${pending.length})
              </button>
            ` : ''}
          </div>
          <div class="space-y-2.5">
            ${pending.map(req => {
              const stats = getStudentStats(req.studentId, ay.id);
              return `
                <div class="bg-white rounded-2xl p-3.5 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="text-sm font-extrabold text-slate-900">${escapeHtml(req.studentName)}</span>
                      <span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">${escapeHtml(req.classroom || '-')}</span>
                      <span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">+${req.quantity} ขวด</span>
                    </div>
                    <div class="text-[11px] text-slate-500 mt-1">
                      รหัส ${escapeHtml(req.studentCode)} • ค้างส่งปัจจุบัน <b class="text-amber-700">${stats.remainingBottles} ขวด</b> • ส่งคำขอ ${formatThaiDateTime(req.requestedAt)}
                    </div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <button onclick="rejectBottleRequest('${req.id}')" class="px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition">ปฏิเสธ</button>
                    <button onclick="approveBottleRequest('${req.id}')" class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs flex items-center justify-center gap-1.5 transition">
                      <i data-lucide="check" class="w-4 h-4"></i> ยืนยันรับขวด
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    async function approveAllBottleRequests() {
      const ay = getCurrentAY();
      const pending = state.bottleRequests.filter(r => r.status === 'PENDING' && (!r.academicYearId || r.academicYearId === ay.id));
      if (pending.length === 0) return;
      const nowIso = getBangkokDateParts().iso;
      const newSubs = [];
      pending.forEach(req => {
        req.status = 'APPROVED';
        req.handledById = state.currentUser.id;
        req.handledByName = state.currentUser.fullName;
        req.handledAt = nowIso;
        const sub = {
          id: uid('bsub'), studentId: req.studentId, studentCode: req.studentCode, studentName: req.studentName,
          academicYearId: req.academicYearId || ay.id, quantity: Number(req.quantity || 1),
          notes: 'ส่งผ่านสแกน QR Code', isOverride: false,
          receivedById: state.currentUser.id, receivedByName: state.currentUser.fullName,
          status: 'ACTIVE', voidReason: '', voidedBy: '', submittedAt: nowIso
        };
        state.bottleSubmissions.unshift(sub);
        newSubs.push(sub);
      });
      updateNotificationBadge();
      showToast(`ยืนยันรับขวดครบทั้งหมด ${pending.length} รายการแล้ว`);
      renderBottlesListOnly();
      await dbPutMany('bottleRequests', pending);
      await dbPutMany('bottleSubmissions', newSubs);
    }

    async function approveBottleRequest(reqId) {
      const req = state.bottleRequests.find(r => r.id === reqId);
      if (!req || req.status !== 'PENDING') return;
      const nowIso = getBangkokDateParts().iso;

      req.status = 'APPROVED';
      req.handledById = state.currentUser.id;
      req.handledByName = state.currentUser.fullName;
      req.handledAt = nowIso;

      const sub = {
        id: uid('bsub'),
        studentId: req.studentId,
        studentCode: req.studentCode,
        studentName: req.studentName,
        academicYearId: req.academicYearId || getCurrentAY().id,
        quantity: Number(req.quantity || 1),
        notes: 'ส่งผ่านสแกน QR Code',
        isOverride: false,
        receivedById: state.currentUser.id,
        receivedByName: state.currentUser.fullName,
        status: 'ACTIVE',
        voidReason: '',
        voidedBy: '',
        submittedAt: nowIso
      };

      state.bottleSubmissions.unshift(sub);
      updateNotificationBadge();
      showToast(`ยืนยันรับขวด ${req.studentName} (+${sub.quantity} ขวด) สำเร็จ`);
      renderBottlesListOnly();

      await dbPut('bottleRequests', req);
      await dbPut('bottleSubmissions', sub);
      await addAuditLog('APPROVE_QR_BOTTLE', 'BOTTLE_SUBMISSION', sub.id, `ยืนยันรับขวด QR ${req.studentName} จำนวน ${sub.quantity} ขวด`);
    }

    async function rejectBottleRequest(reqId) {
      const req = state.bottleRequests.find(r => r.id === reqId);
      if (!req || req.status !== 'PENDING') return;
      req.status = 'REJECTED';
      req.handledById = state.currentUser.id;
      req.handledByName = state.currentUser.fullName;
      req.handledAt = getBangkokDateParts().iso;

      updateNotificationBadge();
      showToast(`ปฏิเสธคำขอของ ${req.studentName} แล้ว`, 'info');
      renderBottlesListOnly();

      await dbPut('bottleRequests', req);
    }

    function renderBottlesListOnly() {
      renderBottleQRQueueSection();
      const wrap = document.getElementById('bottles-list-wrap');
      if (!wrap) return;
      const ay = getCurrentAY();
      const q = state.bottleSearch.trim().toLowerCase();
      const rows = state.students
        .filter(s => s.status !== 'INACTIVE')
        .map(st => ({ st, ...getStudentStats(st.id, ay.id) }))
        .filter(x => x.requiredBottles > 0 || x.submittedBottles > 0)
        .filter(x => !q || (x.st.studentCode || '').toLowerCase().includes(q) || (`${x.st.firstName} ${x.st.lastName}`).toLowerCase().includes(q) || getRoomLabel(x.st).toLowerCase().includes(q))
        .filter(x => !state.bottleStatusFilter || x.bottleStatus === state.bottleStatusFilter)
        .sort((a, b) => b.remainingBottles - a.remainingBottles || b.lateCount - a.lateCount);

      const recentSubs = state.bottleSubmissions.filter(s => s.academicYearId === ay.id && s.status === 'ACTIVE').sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || '')).slice(0, 10);

      wrap.innerHTML = `
        <div class="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          ${rows.length === 0 ? `<div class="p-10 text-center text-xs text-slate-400">ยังไม่มีรายการยอดขวดที่ต้องติดตาม</div>` : `
            <div class="sm:hidden divide-y divide-slate-100">
              ${rows.map(x => {
                const badgeCls = x.bottleStatus === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : x.bottleStatus === 'PARTIAL' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800';
                return `
                  <div class="p-4 space-y-3">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0" onclick="openStudentProfileModal('${x.st.id}')">
                        <div class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(x.st.prefix || '')}${escapeHtml(x.st.firstName)} ${escapeHtml(x.st.lastName)}</div>
                        <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(getRoomLabel(x.st))} • รหัส ${escapeHtml(x.st.studentCode)} • มาสาย ${x.lateCount} ครั้ง</div>
                      </div>
                      <span class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${badgeCls}">${x.bottleStatusLabel}</span>
                    </div>
                    <div class="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-2xl p-2">
                      <div><div class="text-[10px] text-slate-400">ต้องเก็บ</div><div class="text-sm font-extrabold text-slate-800">${x.requiredBottles}</div></div>
                      <div><div class="text-[10px] text-slate-400">ส่งแล้ว</div><div class="text-sm font-extrabold text-emerald-700">${x.submittedBottles}</div></div>
                      <div><div class="text-[10px] text-slate-400">คงเหลือ</div><div class="text-sm font-extrabold ${x.remainingBottles > 0 ? 'text-amber-700' : 'text-emerald-700'}">${x.remainingBottles}</div></div>
                    </div>
                    <button onclick="openBottleSubmitModal('${x.st.id}')" class="w-full py-2.5 rounded-xl bg-brand-700 active:bg-brand-800 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5">
                      <i data-lucide="recycle" class="w-4 h-4"></i><span>รับบันทึกการส่งขวด</span>
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
            <div class="hidden sm:block overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="bg-slate-50 text-[11px] uppercase text-slate-500 font-bold">
                  <tr><th class="px-5 py-3.5">นักเรียน</th><th class="px-4 py-3.5">ห้อง</th><th class="px-4 py-3.5 text-center">มาสาย</th><th class="px-4 py-3.5 text-center">ต้องเก็บ</th><th class="px-4 py-3.5 text-center">ส่งแล้ว</th><th class="px-4 py-3.5 text-center">คงเหลือ</th><th class="px-4 py-3.5 text-center">สถานะ</th><th class="px-5 py-3.5 text-right">จัดการ</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${rows.map(x => {
                    const badgeCls = x.bottleStatus === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : x.bottleStatus === 'PARTIAL' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800';
                    return `
                      <tr class="hover:bg-slate-50/70">
                        <td class="px-5 py-3.5 cursor-pointer" onclick="openStudentProfileModal('${x.st.id}')"><div class="font-bold text-slate-900">${escapeHtml(x.st.prefix || '')}${escapeHtml(x.st.firstName)} ${escapeHtml(x.st.lastName)}</div><div class="text-[11px] text-slate-400">${escapeHtml(x.st.studentCode)}</div></td>
                        <td class="px-4 py-3.5 text-xs font-semibold text-slate-600">${escapeHtml(getRoomLabel(x.st))}</td>
                        <td class="px-4 py-3.5 text-center font-bold text-brand-700">${x.lateCount}</td>
                        <td class="px-4 py-3.5 text-center font-bold text-slate-800">${x.requiredBottles}</td>
                        <td class="px-4 py-3.5 text-center font-bold text-emerald-700">${x.submittedBottles}</td>
                        <td class="px-4 py-3.5 text-center font-extrabold ${x.remainingBottles > 0 ? 'text-amber-700' : 'text-emerald-700'}">${x.remainingBottles}</td>
                        <td class="px-4 py-3.5 text-center"><span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${badgeCls}">${x.bottleStatusLabel}</span></td>
                        <td class="px-5 py-3.5 text-right"><button onclick="openBottleSubmitModal('${x.st.id}')" class="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-xs">+ รับส่งขวด</button></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
        ${recentSubs.length > 0 ? `
          <div class="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div class="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70"><h3 class="text-sm font-bold text-slate-800">ประวัติการรับส่งขวดล่าสุด</h3></div>
            <div class="divide-y divide-slate-100">
              ${recentSubs.map(s => `
                <div class="px-5 py-3 flex items-center justify-between gap-3">
                  <div><div class="text-sm font-bold text-slate-900">${escapeHtml(s.studentName)} <span class="text-emerald-700">+${s.quantity} ขวด</span></div><div class="text-[11px] text-slate-500">${formatThaiDateTime(s.submittedAt)} • ผู้รับ: ${escapeHtml(s.receivedByName)} ${s.notes ? `• ${escapeHtml(s.notes)}` : ''}</div></div>
                  ${isAdmin() ? `<button onclick="voidBottleSubmission('${s.id}')" class="text-xs font-bold text-red-600 hover:underline">ยกเลิก</button>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      `;
      refreshIcons();
    }
    function openBottleSubmitModal(studentId, suggestedQty = null) {
      const st = state.students.find(s => s.id === studentId);
      if (!st) return;
      const stats = getStudentStats(studentId);
      const defaultQty = (suggestedQty && suggestedQty > 0) ? suggestedQty : (stats.remainingBottles > 0 ? stats.remainingBottles : 1);
      openModal('รับบันทึกการส่งขวด', `
        <div class="space-y-4">
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div class="text-sm font-extrabold text-slate-900">${escapeHtml(st.prefix || '')}${escapeHtml(st.firstName)} ${escapeHtml(st.lastName)}</div>
            <div class="text-xs text-slate-500 mt-0.5">รหัส ${escapeHtml(st.studentCode)} • ห้อง ${escapeHtml(getRoomLabel(st))}</div>
            <div class="grid grid-cols-3 gap-2 mt-3 text-center">
              <div class="p-2 rounded-xl bg-white border border-slate-200/70"><div class="text-[10px] text-slate-400">ต้องเก็บ</div><div class="text-base font-extrabold text-slate-800">${stats.requiredBottles}</div></div>
              <div class="p-2 rounded-xl bg-white border border-slate-200/70"><div class="text-[10px] text-slate-400">ส่งแล้ว</div><div class="text-base font-extrabold text-emerald-700">${stats.submittedBottles}</div></div>
              <div class="p-2 rounded-xl bg-white border border-slate-200/70"><div class="text-[10px] text-slate-400">คงเหลือ</div><div class="text-base font-extrabold text-amber-700">${stats.remainingBottles}</div></div>
            </div>
          </div>
          <div><label class="block text-xs font-bold text-slate-700 mb-1.5">จำนวนขวดที่นำมาส่งครั้งนี้</label><input id="bs-qty" type="number" min="1" value="${defaultQty}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-base font-bold text-slate-900" /></div>
          <div><label class="block text-xs font-bold text-slate-700 mb-1.5">หมายเหตุ (ไม่บังคับ)</label><input id="bs-note" type="text" placeholder="เช่น ส่งครบตามเกณฑ์" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          ${isAdmin() ? `<label class="flex items-center gap-2 text-xs text-slate-600"><input id="bs-override" type="checkbox" class="rounded border-slate-300 text-brand-700" /><span>อนุญาตให้บันทึกเกินยอดคงเหลือ (กรณีพิเศษสำหรับผู้ดูแล)</span></label>` : ''}
          <div class="flex justify-end gap-2 pt-2">
            <button onclick="closeModal()" class="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold">ยกเลิก</button>
            <button onclick="saveBottleSubmission('${st.id}')" class="px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold shadow-sm">บันทึกการส่งขวด</button>
          </div>
        </div>
      `, 'max-w-md');
    }

    async function saveBottleSubmission(studentId) {
      const st = state.students.find(s => s.id === studentId);
      if (!st) return;
      const qty = parseInt(document.getElementById('bs-qty').value, 10);
      const notes = document.getElementById('bs-note').value.trim();
      const allowOverride = Boolean(document.getElementById('bs-override')?.checked);
      if (!qty || qty <= 0) return showToast('กรุณาระบุจำนวนขวดที่ถูกต้อง', 'warning');
      const stats = getStudentStats(studentId);
      if (qty > stats.remainingBottles && !allowOverride) return showToast(`จำนวนขวดเกินยอดคงเหลือ (${stats.remainingBottles} ขวด)`, 'warning');

      const sub = {
        id: uid('bsub'), studentId: st.id, studentCode: st.studentCode,
        studentName: `${st.prefix || ''}${st.firstName} ${st.lastName}`,
        academicYearId: getCurrentAY().id, quantity: qty, notes, isOverride: allowOverride,
        receivedById: state.currentUser.id, receivedByName: state.currentUser.fullName,
        status: 'ACTIVE', voidReason: '', voidedBy: '', submittedAt: getBangkokDateParts().iso
      };
      state.bottleSubmissions.unshift(sub);
      closeModal();
      updateNotificationBadge();
      showToast(`บันทึกการส่งขวด ${sub.studentName} (+${qty} ขวด) สำเร็จ`);
      renderCurrentPagePreserveScroll();
      await dbPut('bottleSubmissions', sub);
      await addAuditLog('SUBMIT_BOTTLE', 'BOTTLE_SUBMISSION', sub.id, `รับส่งขวด ${sub.studentName} จำนวน ${qty} ขวด`);
    }

    async function voidBottleSubmission(subId) {
      const sub = state.bottleSubmissions.find(s => s.id === subId);
      if (!sub) return;
      const reason = await showConfirm({ title: 'ยกเลิกรายการส่งขวด', message: `ต้องการยกเลิกรายการส่งขวด ${sub.studentName} (${sub.quantity} ขวด) ใช่หรือไม่?`, okText: 'ยืนยันยกเลิก', requireReason: true });
      if (!reason) return;
      sub.status = 'VOIDED'; sub.voidReason = reason; sub.voidedBy = state.currentUser.fullName;
      updateNotificationBadge();
      renderCurrentPagePreserveScroll();
      showToast('ยกเลิกรายการส่งขวดแล้ว');
      await dbPut('bottleSubmissions', sub);
      await addAuditLog('VOID_BOTTLE', 'BOTTLE_SUBMISSION', sub.id, `ยกเลิกการส่งขวด ${sub.studentName}: ${reason}`);
    }
