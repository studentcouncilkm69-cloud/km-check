'use strict';

    /* =====================================================================
       9. PAGE 2: LATE CHECK-IN
    ===================================================================== */
    function getWeekDates(anchorDateStr) {
      const [y, m, d] = anchorDateStr.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const diffToMon = dt.getDay() === 0 ? -6 : 1 - dt.getDay();
      const mon = new Date(dt); mon.setDate(dt.getDate() + diffToMon);
      return Array.from({ length: 7 }, (_, i) => {
        const cur = new Date(mon); cur.setDate(mon.getDate() + i);
        return {
          dateStr: `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`,
          dayNum: cur.getDate(), dayShort: THAI_DAYS_SHORT[cur.getDay()]
        };
      });
    }

    function shiftCheckinDate(deltaDays) {
      const [y, m, d] = state.checkinDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d + deltaDays);
      state.checkinDate = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      renderCurrentPagePreserveScroll();
    }

    function setCheckinDate(dateStr) {
      if (!dateStr) return;
      state.checkinDate = dateStr;
      renderCurrentPagePreserveScroll();
    }

    function setCheckinTab(tab) {
      state.checkinTab = tab;
      renderPageById('checkin');
    }

    function renderCheckinPage(container) {
      const ay = getCurrentAY();
      const week = getWeekDates(state.checkinDate);
      const dateRecords = state.lateRecords
        .filter(r => r.status === 'ACTIVE' && r.academicYearId === ay.id && r.lateDate === state.checkinDate)
        .sort((a, b) => (b.recordedAt || '').localeCompare(a.recordedAt || ''));

      const rooms = getAllRoomLabels();
      if (!state.checkinSelectedRoom && rooms.length > 0) state.checkinSelectedRoom = rooms[0];

      container.innerHTML = `
        <div class="space-y-4">
          <div class="hero-red-gradient rounded-[28px] p-4 sm:p-5 text-white shadow-lg shadow-brand-900/15">
            <div class="flex items-center justify-between gap-2 mb-3">
              <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded-2xl bg-white text-brand-700 flex items-center justify-center shadow-sm shrink-0">
                  <i data-lucide="clock-alert" class="w-6 h-6"></i>
                </div>
                <div>
                  <h1 class="text-lg sm:text-xl font-extrabold leading-tight">บันทึกการมาสาย</h1>
                  <div class="flex items-center gap-2 mt-0.5">
                    <span class="px-2 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">รายวัน</span>
                    <span class="text-xs text-red-100">บันทึกแล้ววันนี้ ${dateRecords.length} คน</span>
                  </div>
                </div>
              </div>
              <label class="w-10 h-10 rounded-2xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition" title="เลือกวันที่">
                <i data-lucide="calendar" class="w-5 h-5"></i>
                <input type="date" value="${state.checkinDate}" onchange="setCheckinDate(this.value)" class="sr-only" />
              </label>
            </div>

            <div class="bg-white rounded-2xl p-2.5 sm:p-3 text-slate-800 shadow-sm">
              <div class="flex items-center justify-between gap-0.5 sm:gap-1">
                <button onclick="shiftCheckinDate(-7)" class="w-7 sm:w-8 h-10 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"><i data-lucide="chevron-left" class="w-4 h-4"></i></button>
                <div class="grid grid-cols-7 gap-0.5 sm:gap-1 flex-1 text-center">
                  ${week.map(w => {
                    const active = w.dateStr === state.checkinDate;
                    return `
                      <button onclick="setCheckinDate('${w.dateStr}')" class="py-1.5 sm:py-2 rounded-xl flex flex-col items-center justify-center transition ${active ? 'bg-brand-700 text-white shadow-sm' : 'hover:bg-slate-100 text-slate-700'}">
                        <span class="text-[10px] font-medium ${active ? 'text-red-100' : 'text-slate-400'}">${w.dayShort}</span>
                        <span class="text-xs sm:text-sm font-extrabold mt-0.5">${w.dayNum}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                <button onclick="shiftCheckinDate(7)" class="w-7 sm:w-8 h-10 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"><i data-lucide="chevron-right" class="w-4 h-4"></i></button>
              </div>
              <div class="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between px-1">
                <div class="flex items-center gap-2 text-xs font-bold text-slate-700 truncate">
                  <i data-lucide="calendar-days" class="w-4 h-4 text-brand-700 shrink-0"></i>
                  <span class="truncate">${formatThaiDate(state.checkinDate, true)}</span>
                </div>
                <button onclick="setCheckinDate('${getBangkokDateParts().dateStr}')" class="text-[11px] font-bold text-brand-700 hover:underline shrink-0 ml-2">วันนี้</button>
              </div>
            </div>
          </div>

          <div class="bg-slate-200/70 p-1 rounded-2xl grid grid-cols-3 gap-1">
            <button onclick="setCheckinTab('gate')" class="py-2.5 px-1.5 sm:px-2 rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition ${state.checkinTab === 'gate' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'}">
              <i data-lucide="search" class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"></i><span>ค้นหาเช็ก</span>
            </button>
            <button onclick="setCheckinTab('classroom')" class="py-2.5 px-1.5 sm:px-2 rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition ${state.checkinTab === 'classroom' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'}">
              <i data-lucide="door-open" class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"></i><span>เลือกตามห้อง</span>
            </button>
            <button onclick="setCheckinTab('today')" class="py-2.5 px-1.5 sm:px-2 rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition ${state.checkinTab === 'today' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'}">
              <i data-lucide="list-checks" class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"></i><span>รายการ (${dateRecords.length})</span>
            </button>
          </div>

          <div id="checkin-tab-body"></div>
        </div>
      `;

      const body = document.getElementById('checkin-tab-body');
      window._recordedTodaySet = new Set(dateRecords.map(r => r.studentId));
      if (state.checkinTab === 'gate') renderCheckinGateTab(body, rooms);
      else if (state.checkinTab === 'classroom') renderCheckinClassroomTab(body, rooms, dateRecords);
      else renderCheckinTodayTab(body, dateRecords);
    }

    function renderCheckinGateTab(body, rooms) {
      body.innerHTML = `
        <div class="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3.5">
          <div class="flex flex-col sm:flex-row gap-2.5">
            <div class="relative flex-1">
              <i data-lucide="search" class="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"></i>
              <input id="checkin-quick-search" type="text" placeholder="พิมพ์รหัสนักเรียน ชื่อ หรือนามสกุล..." oninput="handleCheckinSearch()" class="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 transition" />
            </div>
            <select id="checkin-room-filter" onchange="state.checkinRoomFilter=this.value; handleCheckinSearch();" class="sm:w-44 px-3.5 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700">
              <option value="">ทุกห้องเรียน</option>
              ${rooms.map(r => `<option value="${escapeHtml(r)}" ${r === state.checkinRoomFilter ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
            </select>
          </div>
          <div id="checkin-search-results" class="space-y-2">
            ${state.students.length === 0
              ? `<div class="p-8 text-center text-xs text-slate-400">ยังไม่มีรายชื่อนักเรียนในระบบ กรุณานำเข้ารายชื่อในเมนู <b>นักเรียน</b> ก่อนใช้งาน</div>`
              : `<div class="p-6 text-center text-xs text-slate-400">พิมพ์รหัสหรือชื่อนักเรียนที่เดินมาสาย แล้วแตะชื่อเพื่อดูยอดขวดและกดยืนยันบันทึก</div>`
            }
          </div>
        </div>
      `;
      if (state.checkinRoomFilter) handleCheckinSearch();
    }

    let _checkinSearchTimer = null;
    function handleCheckinSearch() {
      clearTimeout(_checkinSearchTimer);
      _checkinSearchTimer = setTimeout(handleCheckinSearchNow, 150);
    }
    function handleCheckinSearchNow() {
      const inp = document.getElementById('checkin-quick-search');
      const resBox = document.getElementById('checkin-search-results');
      if (!resBox) return;
      const q = (inp?.value || '').trim().toLowerCase();
      const roomFilter = state.checkinRoomFilter;

      if (!q && !roomFilter) {
        resBox.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">พิมพ์รหัสหรือชื่อนักเรียนที่เดินมาสาย แล้วแตะชื่อเพื่อดูยอดขวดและกดยืนยันบันทึก</div>`;
        return;
      }

      const ayId = getCurrentAY().id;
      const seatMap = getStudentSeatNumberMap();
      const matches = state.students
        .filter(s => s.status !== 'INACTIVE')
        .filter(s => !roomFilter || getRoomLabel(s) === roomFilter)
        .filter(s => !q ||
          (s.studentCode || '').toLowerCase().includes(q) ||
          (s.firstName || '').toLowerCase().includes(q) ||
          (s.lastName || '').toLowerCase().includes(q) ||
          (`${s.firstName} ${s.lastName}`).toLowerCase().includes(q) ||
          getRoomLabel(s).toLowerCase().includes(q) ||
          (`เลขที่ ${seatMap.get(s.id) || ''}`).includes(q)
        )
        .sort((a, b) =>
          getRoomLabel(a).localeCompare(getRoomLabel(b), 'th', { numeric: true }) ||
          String(a.studentCode || '').localeCompare(String(b.studentCode || ''), undefined, { numeric: true })
        )
        .slice(0, state.checkinRoomFilter ? 60 : 8);

      if (matches.length === 0) {
        resBox.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">ไม่พบนักเรียนที่ค้นหา</div>`;
        return;
      }

      const recordedSet = window._recordedTodaySet || new Set();
      resBox.innerHTML = matches.map(st => {
        const stats = getStudentStats(st.id, ayId);
        const seatNo = seatMap.get(st.id) || '-';
        const alreadyToday = recordedSet.has(st.id);
        const nextBottles = calculateBottlesByRule(stats.lateCount + 1);
        return `
          <button type="button" onclick="openGateConfirmModal('${st.id}')" class="w-full p-3.5 rounded-2xl border text-left ${alreadyToday ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200/80 hover:border-brand-400 bg-white'} flex items-center justify-between gap-3 transition active:scale-[0.99]">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 font-extrabold text-xs flex flex-col items-center justify-center shrink-0">
                <span class="text-[8px] font-medium text-slate-400 leading-none">เลขที่</span>
                <span class="leading-tight">${seatNo}</span>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-sm font-extrabold text-slate-900">${escapeHtml(st.prefix || '')}${escapeHtml(st.firstName)} ${escapeHtml(st.lastName)}</span>
                  <span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">${escapeHtml(getRoomLabel(st))}</span>
                </div>
                <div class="text-[11px] text-slate-500 mt-1 flex items-center gap-2.5 flex-wrap">
                  <span>รหัส <b>${escapeHtml(st.studentCode)}</b></span>
                  <span>• มาสายแล้ว <b class="text-brand-700">${stats.lateCount} ครั้ง</b></span>
                  <span>• ค้าง <b class="${stats.remainingBottles > 0 ? 'text-amber-700' : 'text-emerald-700'}">${stats.remainingBottles} ขวด</b></span>
                </div>
              </div>
            </div>
            <div class="shrink-0 text-right">
              ${alreadyToday
                ? `<span class="px-2.5 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1"><i data-lucide="check" class="w-3.5 h-3.5"></i>เช็กแล้ว</span>`
                : `<div class="px-3 py-1.5 rounded-xl bg-brand-50 text-brand-800 border border-brand-200 text-center">
                     <div class="text-[10px] font-semibold">รอบนี้รวม</div>
                     <div class="text-sm font-extrabold leading-tight">${nextBottles} ขวด</div>
                   </div>`
              }
            </div>
          </button>
        `;
      }).join('');
      refreshIcons();
    }

    function renderCheckinClassroomTab(body, rooms, dateRecords) {
      if (rooms.length === 0) {
        body.innerHTML = `<div class="bg-white rounded-3xl p-8 text-center border border-slate-200/80 text-xs text-slate-400">ยังไม่มีข้อมูลห้องเรียน กรุณาตั้งค่าห้องเรียนหรือนำเข้ารายชื่อนักเรียนก่อน</div>`;
        return;
      }
      const ayId = getCurrentAY().id;
      const roomStudents = state.students
        .filter(s => s.status !== 'INACTIVE' && getRoomLabel(s) === state.checkinSelectedRoom)
        .sort((a, b) => String(a.studentCode || '').localeCompare(String(b.studentCode || ''), undefined, { numeric: true }));
      const recordedSet = new Set(dateRecords.map(r => r.studentId));
      const checkedCount = roomStudents.filter(s => recordedSet.has(s.id)).length;

      body.innerHTML = `
        <div class="space-y-3.5">
          <div class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label class="block text-[11px] font-bold text-slate-500 mb-1">เลือกห้องเรียน</label>
              <select onchange="state.checkinSelectedRoom=this.value; renderPageById('checkin');" class="w-full sm:w-56 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-sm text-slate-800">
                ${rooms.map(r => `<option value="${escapeHtml(r)}" ${r === state.checkinSelectedRoom ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
              </select>
            </div>
            <div class="text-xs text-slate-500">ทั้งหมด <b>${roomStudents.length}</b> คน • มาสายวันนี้ <b class="text-brand-700">${checkedCount}</b> คน</div>
          </div>

          ${roomStudents.length === 0 ? `<div class="bg-white rounded-3xl p-8 text-center border border-slate-200/80 text-xs text-slate-400">ยังไม่มีรายชื่อนักเรียนในห้อง ${escapeHtml(state.checkinSelectedRoom)}</div>` : `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${roomStudents.map((st, idx) => {
                const seatNo = idx + 1;
                const already = recordedSet.has(st.id);
                const stats = getStudentStats(st.id, ayId);
                return `
                  <button type="button" onclick="openGateConfirmModal('${st.id}')" class="p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition active:scale-[0.99] ${
                    already ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200/80 hover:border-brand-400'
                  }">
                    <div class="flex items-center gap-3 min-w-0">
                      <div class="w-9 h-9 rounded-xl ${already ? 'bg-emerald-100 text-emerald-800' : 'bg-brand-50 text-brand-800'} font-extrabold text-xs flex flex-col items-center justify-center shrink-0">
                        <span class="text-[8px] font-medium opacity-70 leading-none">เลขที่</span>
                        <span class="leading-tight">${seatNo}</span>
                      </div>
                      <div class="min-w-0">
                        <div class="text-sm font-bold text-slate-900 truncate">${escapeHtml(st.prefix || '')}${escapeHtml(st.firstName)} ${escapeHtml(st.lastName)}</div>
                        <div class="text-[11px] text-slate-500 mt-0.5">รหัส ${escapeHtml(st.studentCode)} • มาสาย ${stats.lateCount} ครั้ง • ค้าง ${stats.remainingBottles} ขวด</div>
                      </div>
                    </div>
                    <div class="shrink-0">
                      ${already
                        ? '<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">เช็กแล้ว</span>'
                        : '<span class="px-2.5 py-1 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold">เช็กมาสาย</span>'
                      }
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    }

    function openGateConfirmModal(studentId) {
      const st = state.students.find(s => s.id === studentId);
      if (!st) return;
      const ay = getCurrentAY();
      const nowParts = getBangkokDateParts();
      const stats = getStudentStats(studentId, ay.id);
      const seatNo = getStudentSeatNumber(studentId);
      const alreadyToday = state.lateRecords.find(r => r.studentId === studentId && r.lateDate === state.checkinDate && r.status === 'ACTIVE');

      const nextCount = alreadyToday ? stats.lateCount : stats.lateCount + 1;
      const activeRule = getActiveRule();
      const nextRequired = calculateBottlesByRule(nextCount, activeRule);
      const nextRemaining = Math.max(0, nextRequired - stats.submittedBottles);

      const html = `
        <div class="space-y-4">
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div>
              <div class="text-base font-extrabold text-slate-900">เลขที่ ${seatNo} • ${escapeHtml(st.prefix || '')}${escapeHtml(st.firstName)} ${escapeHtml(st.lastName)}</div>
              <div class="text-xs text-slate-600 mt-0.5">รหัส <b>${escapeHtml(st.studentCode)}</b> • ห้อง <b>${escapeHtml(getRoomLabel(st))}</b></div>
            </div>
            <button type="button" onclick="closeModal(); openStudentProfileModal('${st.id}')" class="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-600 shrink-0">ดูประวัติ</button>
          </div>

          <div class="rounded-3xl p-4 bg-gradient-to-br from-brand-50 via-red-50/70 to-amber-50 border-2 border-brand-200 text-center space-y-2">
            <div class="text-xs font-bold text-brand-800">
              ${alreadyToday ? `บันทึกมาสายวันนี้แล้ว (ครั้งที่ ${stats.lateCount})` : `หากบันทึกครั้งนี้จะเป็นการมาสายครั้งที่ ${nextCount}`}
            </div>
            <div class="grid grid-cols-3 gap-2 pt-1">
              <div class="bg-white rounded-2xl p-2.5 border border-brand-100">
                <div class="text-[10px] text-slate-500">ต้องเก็บรวม</div>
                <div class="text-2xl font-extrabold text-brand-700">${nextRequired}</div>
                <div class="text-[10px] text-slate-400">ขวด</div>
              </div>
              <div class="bg-white rounded-2xl p-2.5 border border-emerald-100">
                <div class="text-[10px] text-slate-500">ส่งแล้ว</div>
                <div class="text-2xl font-extrabold text-emerald-700">${stats.submittedBottles}</div>
                <div class="text-[10px] text-slate-400">ขวด</div>
              </div>
              <div class="bg-amber-500 text-white rounded-2xl p-2.5 shadow-sm">
                <div class="text-[10px] text-amber-100 font-semibold">ต้องส่งอีก</div>
                <div class="text-2xl font-extrabold">${nextRemaining}</div>
                <div class="text-[10px] text-amber-100">ขวด</div>
              </div>
            </div>
          </div>

          ${alreadyToday ? `
            <div class="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 text-center">
              นักเรียนคนนี้ถูกบันทึกมาสายในวันที่ ${formatThaiDate(state.checkinDate)} เวลา ${escapeHtml(alreadyToday.lateTime)} น. เรียบร้อยแล้ว
            </div>
          ` : `
            <div class="grid grid-cols-2 gap-3">
              <div><label class="block text-xs font-bold text-slate-700 mb-1">วันที่</label><input id="ci-date" type="date" value="${state.checkinDate}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" /></div>
              <div><label class="block text-xs font-bold text-slate-700 mb-1">เวลาที่มาถึง</label><input id="ci-time" type="time" value="${nowParts.timeStr}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" /></div>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1.5">หมายเหตุ / สาเหตุที่มาสาย (ไม่บังคับ)</label>
              <div class="flex flex-wrap gap-1.5 mb-2">
                ${['ตื่นสาย', 'รถติด', 'ฝนตก', 'ธุระส่วนตัว', 'รถเสีย'].map(tag => `
                  <button type="button" onclick="setQuickLateNote('${tag}')" class="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 text-[11px] font-bold text-slate-700 transition">${tag}</button>
                `).join('')}
              </div>
              <input id="ci-note" type="text" placeholder="เช่น ตื่นสาย, รถติด, ฝนตก" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
            </div>
          `}

          <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2">
            <button type="button" onclick="handleLateAndBottleNow('${st.id}', ${alreadyToday ? 'true' : 'false'}, ${nextRemaining})" class="px-4 py-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5">
              <i data-lucide="recycle" class="w-4 h-4"></i> ${alreadyToday ? `รับส่งขวด (${nextRemaining} ขวด)` : `มาสาย + รับขวด (${nextRemaining} ขวด)`}
            </button>
            <div class="flex items-center gap-2 justify-end">
              <button type="button" onclick="closeModal()" class="px-4 py-3 rounded-2xl border border-slate-200 text-slate-700 text-sm font-bold">ปิด</button>
              ${alreadyToday ? '' : `<button type="button" onclick="saveSingleLateCheckin('${st.id}')" class="flex-1 sm:flex-none px-6 py-3 rounded-2xl hero-red-gradient text-white text-sm font-extrabold shadow-md">ยืนยันบันทึกมาสาย</button>`}
            </div>
          </div>
        </div>
      `;
      openModal('ยืนยันการบันทึกการมาสาย', html, 'max-w-md');
    }

    function setQuickLateNote(text) {
      const inp = document.getElementById('ci-note');
      if (!inp) return;
      inp.value = text;
    }

    async function handleLateAndBottleNow(studentId, alreadyToday, expectedQty) {
      if (!alreadyToday) {
        const ok = await saveSingleLateCheckin(studentId, true);
        if (!ok) return;
      } else {
        closeModal();
      }
      openBottleSubmitModal(studentId, expectedQty);
    }

    async function saveSingleLateCheckin(studentId, keepQuiet = false) {
      const st = state.students.find(s => s.id === studentId);
      if (!st) return false;
      const ay = getCurrentAY();
      const lateDate = document.getElementById('ci-date')?.value || state.checkinDate;
      const lateTime = document.getElementById('ci-time')?.value || getBangkokDateParts().timeStr;
      const notes = (document.getElementById('ci-note')?.value || '').trim();

      if (state.settings.preventDuplicateSameDay) {
        const dup = state.lateRecords.find(r => r.studentId === studentId && r.lateDate === lateDate && r.status === 'ACTIVE');
        if (dup) {
          showToast('พบรายการบันทึกซ้ำในวันเดียวกัน', 'warning');
          return false;
        }
      }

      const activeRule = getActiveRule();
      const newCount = getStudentStats(studentId, ay.id).lateCount + 1;
      const calcBottles = calculateBottlesByRule(newCount, activeRule);
      const rec = {
        id: uid('late'),
        studentId: st.id, studentCode: st.studentCode,
        studentName: `${st.prefix || ''}${st.firstName} ${st.lastName}`,
        gradeLevel: st.gradeLevel || '', classroom: st.classroom || '', subgroup: st.subgroup || '',
        academicYearId: ay.id, lateDate, lateTime,
        cumulativeCountSnapshot: newCount, ruleVersionId: activeRule.id, calculatedBottlesSnapshot: calcBottles,
        recordedById: state.currentUser.id, recordedByName: state.currentUser.fullName,
        notes, status: 'ACTIVE', voidReason: '', voidedBy: '', voidedAt: '', recordedAt: getBangkokDateParts().iso
      };

      state.lateRecords.unshift(rec);
      closeModal();
      updateNotificationBadge();
      if (!keepQuiet) showToast(`บันทึกมาสาย ${rec.studentName} สำเร็จ (ครั้งที่ ${newCount} • เกณฑ์ ${calcBottles} ขวด)`);
      renderCurrentPagePreserveScroll();
      dbPut('lateRecords', rec);
      addAuditLog('CREATE_LATE', 'LATE_RECORD', rec.id, `บันทึกมาสาย ${rec.studentName} (ครั้งที่ ${newCount}, เกณฑ์ ${calcBottles} ขวด)`);
      return true;
    }

    function renderCheckinTodayTab(body, dateRecords) {
      if (dateRecords.length === 0) {
        body.innerHTML = `<div class="bg-white rounded-3xl p-8 text-center border border-slate-200/80 text-xs text-slate-400">ยังไม่มีรายการบันทึกการมาสายในวันที่ ${formatThaiDate(state.checkinDate)}</div>`;
        return;
      }
      body.innerHTML = `
        <div class="bg-white rounded-3xl border border-slate-200/80 shadow-xs divide-y divide-slate-100 overflow-hidden">
          ${dateRecords.map(r => {
            const stats = getStudentStats(r.studentId);
            return `
              <div class="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70">
                <div class="min-w-0 cursor-pointer" onclick="openStudentProfileModal('${r.studentId}')">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-sm font-bold text-slate-900">${escapeHtml(r.studentName)}</span>
                    <span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold">${escapeHtml(r.classroom)}${r.subgroup ? ` (${escapeHtml(r.subgroup)})` : ''}</span>
                    <span class="px-2 py-0.5 rounded-lg bg-brand-50 text-brand-700 text-[11px] font-bold">ครั้งที่ ${r.cumulativeCountSnapshot}</span>
                    <span class="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 text-[11px] font-bold">ค้าง ${stats.remainingBottles} ขวด</span>
                  </div>
                  <div class="text-[11px] text-slate-500 mt-1">เวลา ${escapeHtml(r.lateTime)} น. • สภานักเรียน: ${escapeHtml(r.recordedByName)} ${r.notes ? `• ${escapeHtml(r.notes)}` : ''}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button onclick="openBottleSubmitModal('${r.studentId}')" class="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">+ ขวด</button>
                  <button onclick="voidLateRecord('${r.id}')" class="px-2.5 py-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold">ยกเลิก</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    async function voidLateRecord(recordId) {
      const rec = state.lateRecords.find(r => r.id === recordId);
      if (!rec) return;
      if (!isAdmin() && rec.recordedById !== state.currentUser.id) return showToast('เฉพาะผู้ดูแลระบบหรือผู้บันทึกเท่านั้นที่ยกเลิกได้', 'warning');
      const reason = await showConfirm({ title: 'ยกเลิกรายการมาสาย', message: `ต้องการยกเลิกรายการมาสายของ "${rec.studentName}" วันที่ ${formatThaiDate(rec.lateDate)} หรือไม่?`, okText: 'ยืนยันยกเลิก', requireReason: true });
      if (!reason) return;
      rec.status = 'VOIDED'; rec.voidReason = reason; rec.voidedBy = state.currentUser.fullName; rec.voidedAt = getBangkokDateParts().iso;
      updateNotificationBadge();
      renderCurrentPagePreserveScroll();
      showToast('ยกเลิกรายการเรียบร้อยแล้ว');
      await dbPut('lateRecords', rec);
      await addAuditLog('VOID_LATE', 'LATE_RECORD', rec.id, `ยกเลิกรายการมาสาย ${rec.studentName}: ${reason}`);
    }
