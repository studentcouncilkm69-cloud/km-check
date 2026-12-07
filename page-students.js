'use strict';

    /* =====================================================================
       12. PAGE 4: STUDENTS + IMPORT
    ===================================================================== */
    function renderStudentsPage(container) {
      const grades = getAllGradeLevels();
      const rooms = getAllRoomLabels().filter(r => !state.studentFilterGrade || r.startsWith(state.studentFilterGrade));

      container.innerHTML = `
        <div class="space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 class="text-xl font-extrabold text-slate-900">จัดการนักเรียน</h1>
              <p id="students-count-sub" class="text-xs text-slate-500">จัดเลขที่ตามเลขประจำตัวอัตโนมัติ</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              ${isAdmin() ? `<button onclick="navigateTo('classrooms')" class="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5"><i data-lucide="door-open" class="w-4 h-4"></i><span>ตั้งค่าห้อง</span></button>` : ''}
              ${isAdmin() ? `<button onclick="openBulkStudentsModal()" class="px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1.5"><i data-lucide="layers" class="w-4 h-4"></i><span>จัดการกลุ่ม / ลบ</span></button>` : ''}
              <button onclick="openImportStudentsModal()" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition"><i data-lucide="file-spreadsheet" class="w-4 h-4"></i><span>นำเข้า / วางรายชื่อ</span></button>
              <button onclick="openStudentFormModal()" class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition"><i data-lucide="user-plus" class="w-4 h-4"></i><span>เพิ่มนักเรียน</span></button>
            </div>
          </div>

          <div class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div class="sm:col-span-2 relative"><i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i><input type="text" value="${escapeHtml(state.studentSearch)}" oninput="state.studentSearch=this.value; state.studentPage=1; renderStudentsListOnly();" placeholder="ค้นหารหัส ชื่อ-สกุล หรือห้องเรียน..." class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600" /></div>
            <select onchange="state.studentFilterGrade=this.value; state.studentFilterRoom=''; state.studentPage=1; renderPageById('students');" class="px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-slate-50">
              <option value="">ทุกระดับชั้น</option>${grades.map(g => `<option value="${escapeHtml(g)}" ${g === state.studentFilterGrade ? 'selected' : ''}>${escapeHtml(g)}</option>`).join('')}
            </select>
            <select onchange="state.studentFilterRoom=this.value; state.studentPage=1; renderStudentsListOnly();" class="px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-slate-50">
              <option value="">ทุกห้องเรียน</option>
              <option value="__NO_ROOM__" ${state.studentFilterRoom === '__NO_ROOM__' ? 'selected' : ''}>ยังไม่มีห้องเรียน</option>
              ${rooms.map(r => `<option value="${escapeHtml(r)}" ${r === state.studentFilterRoom ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
            </select>
          </div>

          <div id="students-list-wrap" class="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden"></div>
        </div>
      `;
      renderStudentsListOnly();
    }

    function renderStudentsListOnly() {
      const wrap = document.getElementById('students-list-wrap');
      if (!wrap) return;
      const ay = getCurrentAY();
      const q = state.studentSearch.trim().toLowerCase();
      const seatMap = getStudentSeatNumberMap();

      const filtered = state.students
        .filter(s => s.status !== 'INACTIVE')
        .filter(s => !state.studentFilterGrade || s.gradeLevel === state.studentFilterGrade)
        .filter(s => !state.studentFilterRoom || (state.studentFilterRoom === '__NO_ROOM__' ? getRoomLabel(s) === '-' : getRoomLabel(s) === state.studentFilterRoom))
        .filter(s => !q || (s.studentCode || '').toLowerCase().includes(q) || (`${s.firstName} ${s.lastName}`).toLowerCase().includes(q) || getRoomLabel(s).toLowerCase().includes(q))
        .sort((a, b) =>
          getRoomLabel(a).localeCompare(getRoomLabel(b), 'th', { numeric: true }) ||
          String(a.studentCode || '').localeCompare(String(b.studentCode || ''), undefined, { numeric: true })
        );

      const subEl = document.getElementById('students-count-sub');
      if (subEl) subEl.textContent = `ทั้งหมด ${filtered.length.toLocaleString()} คน • จัดเลขที่ตามเลขประจำตัวอัตโนมัติ`;

      const pageSize = 25;
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      if (state.studentPage > totalPages) state.studentPage = totalPages;
      const pageItems = filtered.slice((state.studentPage - 1) * pageSize, state.studentPage * pageSize);

      wrap.innerHTML = pageItems.length === 0 ? `
        <div class="p-10 text-center">
          <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3"><i data-lucide="users" class="w-6 h-6"></i></div>
          <p class="text-sm font-bold text-slate-700">ไม่พบรายชื่อนักเรียน</p>
          <p class="text-xs text-slate-400 mt-1">ลองเปลี่ยนคำค้นหา หรือกดปุ่ม "นำเข้า / วางรายชื่อ" เพื่อเพิ่มนักเรียน</p>
        </div>
      ` : `
        <div class="sm:hidden divide-y divide-slate-100">
          ${pageItems.map(st => {
            const stats = getStudentStats(st.id, ay.id);
            const seatNo = seatMap.get(st.id) || '-';
            return `
              <div class="p-3.5 flex items-center justify-between gap-2.5">
                <div class="flex items-center gap-3 min-w-0 flex-1" onclick="openStudentProfileModal('${st.id}')">
                  <div class="w-9 h-9 rounded-xl bg-brand-50 text-brand-800 font-extrabold text-xs flex flex-col items-center justify-center shrink-0">
                    <span class="text-[8px] font-medium opacity-70 leading-none">เลขที่</span>
                    <span class="leading-tight">${seatNo}</span>
                  </div>
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-slate-900 truncate">${escapeHtml(st.prefix || '')}${escapeHtml(st.firstName)} ${escapeHtml(st.lastName)}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span class="font-semibold text-slate-700">${escapeHtml(getRoomLabel(st))}</span>
                      <span>• ${escapeHtml(st.studentCode)}</span>
                      ${stats.lateCount > 0 ? `<span class="text-brand-700 font-bold">• สาย ${stats.lateCount}</span>` : ''}
                      ${stats.remainingBottles > 0 ? `<span class="text-amber-700 font-bold">• ค้าง ${stats.remainingBottles}</span>` : ''}
                    </div>
                  </div>
                </div>
                <button onclick="openStudentFormModal('${st.id}')" class="px-3 py-2 rounded-xl bg-slate-100 active:bg-slate-200 text-slate-700 text-xs font-bold shrink-0">แก้ไข</button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="hidden sm:block overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 text-[11px] uppercase text-slate-500 font-bold">
              <tr><th class="px-4 py-3 text-center w-16">เลขที่</th><th class="px-4 py-3">รหัสประจำตัว</th><th class="px-4 py-3">ชื่อ - นามสกุล</th><th class="px-4 py-3">ชั้น/ห้อง</th><th class="px-4 py-3 text-center">มาสาย</th><th class="px-4 py-3 text-center">ขวดค้าง</th><th class="px-5 py-3 text-right">จัดการ</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${pageItems.map(st => {
                const stats = getStudentStats(st.id, ay.id);
                const seatNo = seatMap.get(st.id) || '-';
                return `
                  <tr class="hover:bg-slate-50/70">
                    <td class="px-4 py-3 text-center font-extrabold text-brand-700">${seatNo}</td>
                    <td class="px-4 py-3 font-mono text-xs font-bold text-slate-700">${escapeHtml(st.studentCode)}</td>
                    <td class="px-4 py-3 cursor-pointer" onclick="openStudentProfileModal('${st.id}')"><div class="font-bold text-slate-900 hover:text-brand-700">${escapeHtml(st.prefix || '')}${escapeHtml(st.firstName)} ${escapeHtml(st.lastName)}</div></td>
                    <td class="px-4 py-3 text-xs font-semibold text-slate-600">${escapeHtml(getRoomLabel(st))}</td>
                    <td class="px-4 py-3 text-center font-bold ${stats.lateCount > 0 ? 'text-brand-700' : 'text-slate-400'}">${stats.lateCount}</td>
                    <td class="px-4 py-3 text-center font-bold ${stats.remainingBottles > 0 ? 'text-amber-700' : 'text-emerald-700'}">${stats.remainingBottles}</td>
                    <td class="px-5 py-3 text-right whitespace-nowrap">
                      <button onclick="openStudentProfileModal('${st.id}')" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold mr-1">ประวัติ</button>
                      <button onclick="openStudentFormModal('${st.id}')" class="px-2.5 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold">แก้ไข</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        <div class="px-4 sm:px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>หน้า ${state.studentPage}/${totalPages} (${filtered.length.toLocaleString()} คน)</span>
          <div class="flex items-center gap-1.5">
            <button onclick="state.studentPage=Math.max(1,state.studentPage-1); renderStudentsListOnly();" ${state.studentPage <= 1 ? 'disabled' : ''} class="px-3 py-2 rounded-xl border border-slate-200 font-bold disabled:opacity-40">ก่อนหน้า</button>
            <button onclick="state.studentPage=Math.min(${totalPages},state.studentPage+1); renderStudentsListOnly();" ${state.studentPage >= totalPages ? 'disabled' : ''} class="px-3 py-2 rounded-xl border border-slate-200 font-bold disabled:opacity-40">ถัดไป</button>
          </div>
        </div>
      `;
      refreshIcons();
    }

    function openStudentFormModal(studentId = null) {
      const st = studentId ? state.students.find(s => s.id === studentId) : null;
      const rooms = getAllRoomLabels();
      openModal(st ? 'แก้ไขข้อมูลนักเรียน' : 'เพิ่มนักเรียนใหม่', `
        <form onsubmit="saveStudentForm(event, '${studentId || ''}')" class="space-y-3.5">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label class="block text-xs font-bold text-slate-700 mb-1">รหัสประจำตัวนักเรียน *</label><input id="sf-code" type="text" required value="${escapeHtml(st?.studentCode || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono" /></div>
            <div><label class="block text-xs font-bold text-slate-700 mb-1">คำนำหน้า</label><select id="sf-prefix" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">${['เด็กชาย', 'เด็กหญิง', 'นาย', 'นางสาว'].map(p => `<option value="${p}" ${st?.prefix === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
            <div><label class="block text-xs font-bold text-slate-700 mb-1">ชื่อเล่น</label><input id="sf-nick" type="text" value="${escapeHtml(st?.nickname || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label class="block text-xs font-bold text-slate-700 mb-1">ชื่อ *</label><input id="sf-first" type="text" required value="${escapeHtml(st?.firstName || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
            <div><label class="block text-xs font-bold text-slate-700 mb-1">นามสกุล *</label><input id="sf-last" type="text" required value="${escapeHtml(st?.lastName || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label class="block text-xs font-bold text-slate-700 mb-1">ระดับชั้น *</label><input id="sf-grade" type="text" required placeholder="เช่น ม.1" value="${escapeHtml(st?.gradeLevel || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
            <div><label class="block text-xs font-bold text-slate-700 mb-1">ห้องเรียน *</label><input id="sf-room" list="sf-room-list" type="text" required placeholder="เช่น ม.1/1" value="${escapeHtml(st?.classroom || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" /><datalist id="sf-room-list">${rooms.map(r => `<option value="${escapeHtml(r)}"></option>`).join('')}</datalist></div>
            <div><label class="block text-xs font-bold text-slate-700 mb-1">กลุ่มย่อย</label><input id="sf-sub" type="text" placeholder="เช่น กลุ่ม A" value="${escapeHtml(st?.subgroup || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          </div>
          <div><label class="block text-xs font-bold text-slate-700 mb-1">หมายเหตุ</label><input id="sf-notes" type="text" value="${escapeHtml(st?.notes || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          <div class="flex items-center justify-between pt-3 border-t border-slate-100">
            ${st ? `<button type="button" onclick="deactivateStudent('${st.id}')" class="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100">ปิดใช้งาน</button>` : '<div></div>'}
            <div class="flex items-center gap-2">
              <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold">ยกเลิก</button>
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-bold">บันทึกข้อมูล</button>
            </div>
          </div>
        </form>
      `, 'max-w-xl');
    }

    async function saveStudentForm(e, studentId) {
      e.preventDefault();
      const code = document.getElementById('sf-code').value.trim();
      const dup = state.students.find(s => s.studentCode === code && s.id !== studentId);
      if (dup) return showToast(`พบรหัสนักเรียน "${code}" ซ้ำในระบบ`, 'warning');
      const existing = studentId ? state.students.find(s => s.id === studentId) : null;
      const obj = {
        id: existing ? existing.id : uid('stu'), studentCode: code,
        prefix: document.getElementById('sf-prefix').value,
        firstName: document.getElementById('sf-first').value.trim(),
        lastName: document.getElementById('sf-last').value.trim(),
        nickname: document.getElementById('sf-nick').value.trim(),
        gradeLevel: document.getElementById('sf-grade').value.trim(),
        classroom: document.getElementById('sf-room').value.trim(),
        subgroup: document.getElementById('sf-sub').value.trim(),
        notes: document.getElementById('sf-notes').value.trim(),
        academicYearId: existing?.academicYearId || getCurrentAY().id,
        status: 'ACTIVE', createdAt: existing?.createdAt || getBangkokDateParts().iso, updatedAt: getBangkokDateParts().iso
      };
      if (existing) state.students[state.students.findIndex(s => s.id === existing.id)] = obj;
      else state.students.push(obj);
      closeModal();
      renderCurrentPagePreserveScroll();
      showToast('บันทึกข้อมูลนักเรียนเรียบร้อยแล้ว');
      await dbPut('students', obj);
      await addAuditLog(existing ? 'UPDATE_STUDENT' : 'CREATE_STUDENT', 'STUDENT', obj.id, `${existing ? 'แก้ไข' : 'เพิ่ม'}ข้อมูลนักเรียน ${obj.studentCode} ${obj.firstName}`);
    }

    async function deactivateStudent(studentId) {
      const st = state.students.find(s => s.id === studentId);
      if (!st) return;
      const ok = await showConfirm({ title: 'ปิดใช้งานข้อมูลนักเรียน', message: `ปิดใช้งาน "${st.firstName} ${st.lastName}" หรือไม่?`, okText: 'ยืนยันปิดใช้งาน' });
      if (!ok) return;
      st.status = 'INACTIVE';
      closeModal();
      renderCurrentPagePreserveScroll();
      showToast('ปิดใช้งานข้อมูลนักเรียนแล้ว');
      await dbPut('students', st);
    }

    function openStudentProfileModal(studentId) {
      const st = state.students.find(s => s.id === studentId);
      if (!st) return;
      const stats = getStudentStats(st.id);
      const seatNo = getStudentSeatNumber(st.id);
      const lates = state.lateRecords.filter(r => r.studentId === st.id).map(r => ({ type: 'LATE', date: r.recordedAt || r.lateDate, title: `มาสาย (${formatThaiDate(r.lateDate)} ${r.lateTime} น.)`, detail: `สภานักเรียน: ${r.recordedByName}${r.notes ? ' • ' + r.notes : ''}`, status: r.status }));
      const subs = state.bottleSubmissions.filter(s => s.studentId === st.id).map(s => ({ type: 'BOTTLE', date: s.submittedAt, title: `ส่งขวด +${s.quantity} ขวด`, detail: `ผู้รับ: ${s.receivedByName}${s.notes ? ' • ' + s.notes : ''}`, status: s.status }));
      const timeline = [...lates, ...subs].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

      openModal('ประวัตินักเรียนรายบุคคล', `
        <div class="space-y-4">
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div><div class="text-base font-extrabold text-slate-900">เลขที่ ${seatNo} • ${escapeHtml(st.prefix || '')}${escapeHtml(st.firstName)} ${escapeHtml(st.lastName)}</div><div class="text-xs text-slate-500 mt-0.5">รหัส ${escapeHtml(st.studentCode)} • ห้อง ${escapeHtml(getRoomLabel(st))}</div></div>
            <div class="flex items-center gap-2">
              <button onclick="closeModal(); openBottleSubmitModal('${st.id}')" class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">+ ส่งขวด</button>
              <button onclick="closeModal(); openGateConfirmModal('${st.id}')" class="px-3 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold">+ มาสาย</button>
            </div>
          </div>
          <div class="grid grid-cols-4 gap-2 text-center">
            <div class="p-3 rounded-2xl bg-brand-50 border border-brand-100"><div class="text-[10px] text-brand-700">มาสาย</div><div class="text-lg font-extrabold text-brand-800">${stats.lateCount}</div></div>
            <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80"><div class="text-[10px] text-slate-500">ต้องเก็บ</div><div class="text-lg font-extrabold text-slate-800">${stats.requiredBottles}</div></div>
            <div class="p-3 rounded-2xl bg-emerald-50 border border-emerald-100"><div class="text-[10px] text-emerald-700">ส่งแล้ว</div><div class="text-lg font-extrabold text-emerald-800">${stats.submittedBottles}</div></div>
            <div class="p-3 rounded-2xl bg-amber-50 border border-amber-100"><div class="text-[10px] text-amber-700">คงเหลือ</div><div class="text-lg font-extrabold text-amber-800">${stats.remainingBottles}</div></div>
          </div>
          <div>
            <h4 class="text-xs font-bold text-slate-700 mb-2">ไทม์ไลน์ประวัติทั้งหมด (${timeline.length})</h4>
            ${timeline.length === 0 ? `<div class="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl">ยังไม่มีประวัติการมาสายหรือส่งขวด</div>` : `
              <div class="space-y-2 max-h-72 overflow-y-auto pr-1">
                ${timeline.map(ev => `
                  <div class="p-3 rounded-2xl border ${ev.status === 'VOIDED' ? 'bg-slate-50 border-slate-200 opacity-60 line-through' : ev.type === 'LATE' ? 'bg-red-50/40 border-red-100' : 'bg-emerald-50/40 border-emerald-100'}">
                    <div class="flex items-center justify-between gap-2"><span class="text-xs font-bold ${ev.type === 'LATE' ? 'text-brand-800' : 'text-emerald-800'}">${escapeHtml(ev.title)}</span><span class="text-[10px] text-slate-400">${formatThaiDateTime(ev.date)}</span></div>
                    <div class="text-[11px] text-slate-600 mt-0.5">${escapeHtml(ev.detail)} ${ev.status === 'VOIDED' ? '(ยกเลิกแล้ว)' : ''}</div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      `, 'max-w-xl');
    }

    let pendingStudentImport = [];

    function openImportStudentsModal() {
      pendingStudentImport = [];
      const rooms = getAllRoomLabels();
      openModal('นำเข้า / วางรายชื่อนักเรียน', `
        <div class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">กำหนดห้องเรียน (กรณีนำเข้าทีละห้อง)</label>
              <select id="imp-override-room" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white">
                <option value="">อ่านชื่อห้องจากข้อมูลที่นำเข้า (ทั้งโรงเรียน)</option>
                ${rooms.map(r => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">หรือพิมพ์ชื่อห้องเอง / กลุ่มย่อย</label>
              <input id="imp-override-room-custom" type="text" placeholder="เช่น ม.4/1 (เว้นว่างถ้าเลือกด้านซ้าย)" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
            </div>
          </div>

          <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <label class="text-xs font-bold text-slate-800">วิธีที่ 1: อัปโหลดไฟล์ Excel (.xlsx) หรือ CSV (.csv)</label>
              <button type="button" onclick="downloadStudentTemplate()" class="text-[11px] font-bold text-brand-700 hover:underline">ดาวน์โหลดไฟล์ตัวอย่าง .xlsx</button>
            </div>
            <input type="file" accept=".xlsx,.xls,.csv,text/csv,text/plain,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onchange="handleStudentFileSelect(this.files[0])" class="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700" />
          </div>

          <div class="p-3.5 rounded-2xl bg-brand-50/50 border border-brand-100 space-y-2">
            <label class="block text-xs font-bold text-brand-900">วิธีที่ 2: พิมพ์หรือวางรายชื่อจาก Google Sheets / Excel / ข้อความ (บรรทัดละ 1 คน)</label>
            <p class="text-[11px] text-slate-500">รองรับทั้งคั่นด้วย <b>ช่องว่าง (Space)</b>, Tab หรือคอมม่า เช่น <code>16031 นายณัฐภัทร บุญทานนท</code></p>
            <textarea id="imp-stu-paste" rows="6" placeholder="16031 นายณัฐภัทร บุญทานนท&#10;16032 นางสาวณิชานันท์ เสาสุวรรณ์" class="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:border-brand-600"></textarea>
            <button type="button" onclick="previewPastedStudents()" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">ตรวจสอบข้อมูลที่วาง</button>
          </div>

          <div id="imp-preview-area"></div>
        </div>
      `, 'max-w-2xl');
    }

    function downloadStudentTemplate() {
      if (!window.XLSX) return showToast('ไม่สามารถโหลดตัวสร้าง Excel ได้', 'error');
      const ws = XLSX.utils.aoa_to_sheet([
        ['รหัสนักเรียน', 'คำนำหน้า', 'ชื่อ', 'นามสกุล', 'ระดับชั้น', 'ห้องเรียน', 'กลุ่มย่อย'],
        ['69001', 'นาย', 'สมชาย', 'ใจดี', 'ม.4', 'ม.4/1', ''],
        ['69002', 'นางสาว', 'สมหญิง', 'รักเรียน', 'ม.4', 'ม.4/1', '']
      ]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Students');
      XLSX.writeFile(wb, 'KMCheck_Student_Template.xlsx');
    }

    async function handleStudentFileSelect(file) {
      if (!file) return;
      try {
        const rows = await readSpreadsheetFile(file);
        processStudentImportRows(rows);
      } catch (err) {
        showToast('อ่านไฟล์ไม่สำเร็จ: ' + err.message, 'error');
      }
    }

    function previewPastedStudents() {
      const text = document.getElementById('imp-stu-paste').value.trim();
      if (!text) return showToast('กรุณาวางหรือพิมพ์รายชื่อนักเรียนก่อน', 'warning');
      const rows = parseCSVText(text);
      processStudentImportRows(rows);
    }

    function processStudentImportRows(rawRows) {
      const selectRoom = document.getElementById('imp-override-room').value.trim();
      const customRoom = document.getElementById('imp-override-room-custom').value.trim();
      const overrideRoom = customRoom || selectRoom;

      const existingCodes = new Set(state.students.map(s => s.studentCode));
      const seenInFile = new Set();
      let newCount = 0, updateCount = 0;
      const errors = [];
      pendingStudentImport = [];

      const trimmedRows = rawRows.map(r => {
        const copy = [...r];
        while (copy.length > 0 && copy[0] === '') copy.shift();
        return copy;
      }).filter(r => r.length > 0);

      let startIdx = 0;
      let colMap = null;
      if (trimmedRows.length > 0) {
        const firstJoined = trimmedRows[0].join(' ');
        if (firstJoined.includes('รหัส') || firstJoined.includes('ชื่อ') || firstJoined.includes('student')) {
          startIdx = 1;
          colMap = {};
          trimmedRows[0].forEach((h, i) => {
            const hl = h.toLowerCase();
            if (hl.includes('รหัส') || hl.includes('เลขประจำตัว') || hl.includes('code')) colMap.code = i;
            else if (hl.includes('คำนำหน้า') || hl.includes('prefix')) colMap.prefix = i;
            else if (hl.includes('ชื่อ-สกุล') || hl.includes('ชื่อ-นามสกุล') || hl.includes('fullname')) colMap.fullName = i;
            else if (hl === 'ชื่อ' || hl.includes('first')) colMap.firstName = i;
            else if (hl.includes('นามสกุล') || hl.includes('last')) colMap.lastName = i;
            else if (hl.includes('ระดับชั้น') || hl === 'ชั้น' || hl.includes('grade')) colMap.grade = i;
            else if (hl.includes('ห้อง') || hl.includes('room')) colMap.room = i;
            else if (hl.includes('กลุ่ม') || hl.includes('sub')) colMap.subgroup = i;
          });
        }
      }

      for (let i = startIdx; i < trimmedRows.length; i++) {
        const r = trimmedRows[i];
        let code = '', prefix = '', firstName = '', lastName = '', gradeLevel = '', classroom = '', subgroup = '';

        if (colMap && (colMap.code !== undefined || colMap.fullName !== undefined || colMap.firstName !== undefined)) {
          code = String(r[colMap.code] ?? '').trim();
          if (colMap.fullName !== undefined) {
            const sp = splitThaiFullName(r[colMap.fullName]);
            prefix = sp.prefix; firstName = sp.firstName; lastName = sp.lastName;
          } else {
            prefix = colMap.prefix !== undefined ? String(r[colMap.prefix] ?? '').trim() : '';
            firstName = colMap.firstName !== undefined ? String(r[colMap.firstName] ?? '').trim() : '';
            lastName = colMap.lastName !== undefined ? String(r[colMap.lastName] ?? '').trim() : '';
            if (!prefix && !lastName && firstName.includes(' ')) {
              const sp = splitThaiFullName(firstName);
              prefix = sp.prefix; firstName = sp.firstName; lastName = sp.lastName;
            }
          }
          classroom = overrideRoom || (colMap.room !== undefined ? String(r[colMap.room] ?? '').trim() : '');
          gradeLevel = colMap.grade !== undefined ? String(r[colMap.grade] ?? '').trim() : '';
          subgroup = colMap.subgroup !== undefined ? String(r[colMap.subgroup] ?? '').trim() : '';
        } else if (r.length === 1) {
          // รองรับกรณีวางข้อความที่คั่นด้วยช่องว่าง (Space) เช่น "16031  นายณัฐภัทร บุญทานนท" หรือ "1 16031 นายณัฐภัทร บุญทานนท ม.5/1"
          let line = String(r[0] || '').replace(/\s+/g, ' ').trim();
          // ตัดเลขลำดับด้านหน้าออกถ้ามี 2 กลุ่มตัวเลขติดกัน เช่น "1. 16031 นาย..." หรือ "1 16031 นาย..."
          const twoNums = line.match(/^\d+\.?\s+(\d{4,})\s+(.+)$/);
          let rest = '';
          if (twoNums) {
            code = twoNums[1];
            rest = twoNums[2].trim();
          } else {
            const oneNum = line.match(/^(\d{3,})\s+(.+)$/);
            if (oneNum) {
              code = oneNum[1];
              rest = oneNum[2].trim();
            }
          }
          // ตรวจว่ามีชื่อห้องต่อท้ายหรือไม่ เช่น "ม.5/1"
          const roomTrail = rest.match(/\s+(ม\.\d+\/\d+(?:\s*\([^)]+\))?)$/);
          if (roomTrail) {
            classroom = overrideRoom || roomTrail[1].trim();
            rest = rest.slice(0, roomTrail.index).trim();
          } else {
            classroom = overrideRoom || '';
          }
          const sp = splitThaiFullName(rest);
          prefix = sp.prefix; firstName = sp.firstName; lastName = sp.lastName;
        } else {
          code = r[0] || '';
          if (r.length >= 5 && ['นาย', 'นางสาว', 'เด็กชาย', 'เด็กหญิง', 'ด.ช.', 'ด.ญ.', 'น.ส.'].includes(r[1])) {
            prefix = r[1]; firstName = r[2] || ''; lastName = r[3] || '';
            classroom = overrideRoom || r[4] || '';
          } else if (r.length >= 4 && !r[1].includes(' ') && !r[2].includes('/')) {
            const sp = splitThaiFullName(r[1]);
            prefix = sp.prefix; firstName = sp.firstName; lastName = r[2] || '';
            classroom = overrideRoom || r[3] || '';
          } else {
            const sp = splitThaiFullName(r[1] || '');
            prefix = sp.prefix; firstName = sp.firstName; lastName = sp.lastName;
            classroom = overrideRoom || r[2] || '';
          }
        }

        if (!gradeLevel && classroom) gradeLevel = classroom.split('/')[0].replace(/\s*\(.*\)/, '').trim();
        if (!code || !firstName) { errors.push(`แถวที่ ${i + 1}: ข้อมูลรหัสนักเรียนหรือชื่อไม่ครบ`); continue; }
        if (seenInFile.has(code)) { errors.push(`แถวที่ ${i + 1}: รหัส "${code}" ซ้ำในชุดข้อมูล`); continue; }
        seenInFile.add(code);

        if (existingCodes.has(code)) updateCount++; else newCount++;
        pendingStudentImport.push({ studentCode: code, prefix, firstName, lastName, gradeLevel, classroom, subgroup });
      }

      document.getElementById('imp-preview-area').innerHTML = `
        <div class="grid grid-cols-4 gap-2 text-center mb-3">
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200"><div class="text-[10px] text-slate-500">ทั้งหมด</div><div class="text-base font-extrabold">${trimmedRows.length - startIdx}</div></div>
          <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200"><div class="text-[10px] text-emerald-700">เพิ่มใหม่</div><div class="text-base font-extrabold text-emerald-800">${newCount}</div></div>
          <div class="p-2.5 rounded-xl bg-blue-50 border border-blue-200"><div class="text-[10px] text-blue-700">อัปเดตเดิม</div><div class="text-base font-extrabold text-blue-800">${updateCount}</div></div>
          <div class="p-2.5 rounded-xl bg-red-50 border border-red-200"><div class="text-[10px] text-red-700">ข้าม/ผิดพลาด</div><div class="text-base font-extrabold text-red-800">${errors.length}</div></div>
        </div>
        ${pendingStudentImport.length > 0 ? `
          <div class="text-[11px] text-slate-500 mb-2">ตัวอย่าง 3 รายการแรก: ${pendingStudentImport.slice(0, 3).map(x => `<b>${escapeHtml(x.studentCode)}</b> ${escapeHtml(x.prefix + x.firstName + ' ' + x.lastName)} (${escapeHtml(x.classroom || '-')})`).join(' • ')}</div>
        ` : ''}
        ${errors.length > 0 ? `<div class="p-2.5 rounded-xl bg-red-50 border border-red-200 text-[11px] text-red-700 max-h-24 overflow-y-auto mb-3">${errors.slice(0, 8).map(escapeHtml).join('<br>')}</div>` : ''}
        <div class="flex justify-end gap-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">ยกเลิก</button>
          <button type="button" onclick="commitStudentImport()" ${pendingStudentImport.length === 0 ? 'disabled' : ''} class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-40">ยืนยันนำเข้า ${pendingStudentImport.length} รายการ</button>
        </div>
      `;
    }

    async function commitStudentImport() {
      if (pendingStudentImport.length === 0) return;
      const ayId = getCurrentAY().id;
      const nowIso = getBangkokDateParts().iso;
      const byCode = new Map(state.students.map(s => [s.studentCode, s]));
      const toSave = [];
      pendingStudentImport.forEach(item => {
        const existing = byCode.get(item.studentCode);
        if (existing) {
          const upd = { ...existing, ...item, status: 'ACTIVE', updatedAt: nowIso };
          byCode.set(item.studentCode, upd); toSave.push(upd);
        } else {
          const created = { id: uid('stu'), ...item, nickname: '', academicYearId: ayId, status: 'ACTIVE', notes: '', createdAt: nowIso, updatedAt: nowIso };
          byCode.set(item.studentCode, created); toSave.push(created);
        }
      });
      state.students = Array.from(byCode.values());
      closeModal();
      renderCurrentPagePreserveScroll();
      showToast('กำลังบันทึกข้อมูลนักเรียน...', 'info');
      await dbPutMany('students', toSave);
      await addAuditLog('IMPORT_STUDENTS', 'STUDENT', 'BATCH', `นำเข้ารายชื่อนักเรียน ${toSave.length} รายการ`);
      showToast(`นำเข้ารายชื่อนักเรียนสำเร็จ ${toSave.length} รายการ`);
    }

    function openBulkStudentsModal() {
      const activeStudents = state.students.filter(s => s.status !== 'INACTIVE');
      const noRoomCount = activeStudents.filter(s => getRoomLabel(s) === '-').length;
      const rooms = getAllRoomLabels();

      openModal('จัดการรายชื่อนักเรียนแบบกลุ่ม', `
        <div class="space-y-5">
          <!-- ส่วนที่ 1: กำหนด/ย้ายห้องทีเดียวทั้งกลุ่ม -->
          <div class="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <h4 class="text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
              <i data-lucide="arrow-right-left" class="w-4 h-4 text-emerald-700"></i> ใส่ชื่อห้อง / ย้ายห้องทีเดียวทั้งกลุ่ม (ไม่ต้องลบ)
            </h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">เลือกกลุ่มนักเรียนที่จะแก้</label>
                <select id="bulk-assign-src" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
                  <option value="__NO_ROOM__" ${noRoomCount > 0 ? 'selected' : ''}>นักเรียนที่ยังไม่มีห้อง (${noRoomCount} คน)</option>
                  ${rooms.map(r => {
                    const cnt = activeStudents.filter(s => getRoomLabel(s) === r).length;
                    return `<option value="${escapeHtml(r)}">ห้อง ${escapeHtml(r)} (${cnt} คน)</option>`;
                  }).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">กำหนดเป็นห้องเรียน</label>
                <select id="bulk-assign-dest" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
                  <option value="">-- เลือกห้องปลายทาง --</option>
                  ${rooms.map(r => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <input id="bulk-assign-custom" type="text" placeholder="หรือพิมพ์ชื่อห้องเอง เช่น ม.5/1 (เว้นว่างถ้าเลือกด้านบน)" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
            </div>
            <div class="flex justify-end">
              <button type="button" onclick="bulkAssignRoomToStudents()" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs">บันทึกชื่อห้องให้ทั้งกลุ่ม</button>
            </div>
          </div>

          <!-- ส่วนที่ 2: ลบรายชื่อแบบกลุ่ม / ลบทั้งหมด -->
          <div class="p-4 rounded-2xl bg-red-50/70 border border-red-200 space-y-3">
            <h4 class="text-sm font-extrabold text-red-950 flex items-center gap-1.5">
              <i data-lucide="trash-2" class="w-4 h-4 text-red-700"></i> ลบรายชื่อนักเรียนแบบกลุ่ม / ล้างทั้งหมด
            </h4>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">เลือกรายการที่จะลบออกจากระบบและ Google Sheets</label>
              <select id="bulk-del-target" class="w-full px-3 py-2.5 rounded-xl border border-red-200 bg-white text-xs font-bold text-red-900">
                <option value="__NO_ROOM__">ลบเฉพาะนักเรียนที่ยังไม่มีห้อง (${noRoomCount} คน)</option>
                ${rooms.map(r => {
                  const cnt = activeStudents.filter(s => getRoomLabel(s) === r).length;
                  return `<option value="${escapeHtml(r)}">ลบทั้งห้อง ${escapeHtml(r)} (${cnt} คน)</option>`;
                }).join('')}
                <option value="__ALL__">ล้างรายชื่อนักเรียนทั้งหมดในระบบ (${activeStudents.length} คน)</option>
              </select>
            </div>
            <div class="flex justify-end">
              <button type="button" onclick="bulkDeleteStudents()" class="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs">ลบรายชื่อที่เลือก</button>
            </div>
          </div>
        </div>
      `, 'max-w-lg');
    }

    async function bulkAssignRoomToStudents() {
      const src = document.getElementById('bulk-assign-src').value;
      const destSelect = document.getElementById('bulk-assign-dest').value.trim();
      const destCustom = document.getElementById('bulk-assign-custom').value.trim();
      const targetLabel = destCustom || destSelect;
      if (!targetLabel) return showToast('กรุณาเลือกหรือพิมพ์ชื่อห้องปลายทางก่อน', 'warning');

      const targets = state.students.filter(s => s.status !== 'INACTIVE' && (src === '__NO_ROOM__' ? getRoomLabel(s) === '-' : getRoomLabel(s) === src));
      if (targets.length === 0) return showToast('ไม่พบนักเรียนในกลุ่มที่เลือก', 'warning');

      const subMatch = targetLabel.match(/^(.+?)\s*\((.+)\)$/);
      const classroom = subMatch ? subMatch[1].trim() : targetLabel;
      const subgroup = subMatch ? subMatch[2].trim() : '';
      const gradeLevel = classroom.split('/')[0].trim();
      const nowIso = getBangkokDateParts().iso;

      targets.forEach(st => {
        st.classroom = classroom;
        st.subgroup = subgroup;
        st.gradeLevel = gradeLevel;
        st.updatedAt = nowIso;
      });

      closeModal();
      renderCurrentPagePreserveScroll();
      showToast(`กำลังอัปเดตห้อง ${targetLabel} ให้ ${targets.length} คน...`, 'info');
      await dbPutMany('students', targets);
      await addAuditLog('BULK_ASSIGN_ROOM', 'STUDENT', targetLabel, `กำหนดห้อง ${targetLabel} ให้นักเรียน ${targets.length} คน`);
      showToast(`อัปเดตห้อง ${targetLabel} ให้ครบ ${targets.length} คนเรียบร้อยแล้ว`);
    }

    async function bulkDeleteStudents() {
      const target = document.getElementById('bulk-del-target').value;
      const toRemove = target === '__ALL__'
        ? state.students
        : state.students.filter(s => (target === '__NO_ROOM__' ? getRoomLabel(s) === '-' : getRoomLabel(s) === target));

      if (toRemove.length === 0) return showToast('ไม่พบรายชื่อนักเรียนในกลุ่มที่เลือก', 'warning');

      const labelText = target === '__ALL__'
        ? `นักเรียนทั้งหมด ${toRemove.length} คนในระบบ`
        : target === '__NO_ROOM__'
          ? `นักเรียนที่ยังไม่มีห้องจำนวน ${toRemove.length} คน`
          : `นักเรียนห้อง ${target} ทั้งหมด ${toRemove.length} คน`;

      const ok = await showConfirm({
        title: 'ยืนยันการลบรายชื่อนักเรียน',
        message: `ต้องการลบ ${labelText} ออกจากระบบและ Google Sheets ใช่หรือไม่?`,
        okText: 'ยืนยันลบทั้งหมด'
      });
      if (!ok) return;

      const removeIds = new Set(toRemove.map(s => s.id));
      state.students = state.students.filter(s => !removeIds.has(s.id));
      state.studentFilterRoom = '';
      state.studentPage = 1;
      closeModal();
      renderCurrentPagePreserveScroll();
      showToast('กำลังลบข้อมูลออกจาก Google Sheets...', 'info');
      try {
        await dbReplaceStore('students', state.students);
        await addAuditLog('BULK_DELETE_STUDENTS', 'STUDENT', target, `ลบรายชื่อนักเรียน: ${labelText}`);
        showToast(`ลบรายชื่อนักเรียน ${toRemove.length} คนเรียบร้อยแล้ว`);
      } catch (err) {
        showToast('ลบในเครื่องแล้ว แต่ซิงก์ขึ้นชีตไม่สำเร็จ: ' + err.message, 'warning');
      }
    }
