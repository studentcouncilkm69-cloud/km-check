'use strict';

    /* =====================================================================
       13. PAGE 5: LATE HISTORY
    ===================================================================== */
    function renderHistoryPage(container) {
      const ay = getCurrentAY();
      container.innerHTML = `
        <div class="space-y-4">
          <div><h1 class="text-xl font-extrabold text-slate-900">ประวัติการมาสาย</h1><p id="history-count-sub" class="text-xs text-slate-500">ภาคเรียน ${escapeHtml(ay.displayName)}</p></div>
          <div class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
            <div class="relative flex-1"><i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i><input type="text" value="${escapeHtml(state.historySearch)}" oninput="state.historySearch=this.value; renderHistoryListOnly();" placeholder="ค้นหาชื่อนักเรียน รหัส ห้องเรียน หรือชื่อสภานักเรียน..." class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
            <input type="date" value="${state.historyDateFilter}" onchange="state.historyDateFilter=this.value; renderPageById('history');" class="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm min-w-0" />
            ${state.historyDateFilter ? `<button onclick="state.historyDateFilter=''; renderPageById('history');" class="px-3 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-600">ล้างวันที่</button>` : ''}
          </div>
          <div id="history-list-wrap" class="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden"></div>
        </div>
      `;
      renderHistoryListOnly();
    }

    function renderHistoryListOnly() {
      const wrap = document.getElementById('history-list-wrap');
      if (!wrap) return;
      const ay = getCurrentAY();
      const q = state.historySearch.trim().toLowerCase();
      const filtered = state.lateRecords
        .filter(r => r.academicYearId === ay.id)
        .filter(r => !state.historyDateFilter || r.lateDate === state.historyDateFilter)
        .filter(r => !q || (r.studentCode || '').toLowerCase().includes(q) || (r.studentName || '').toLowerCase().includes(q) || (r.classroom || '').toLowerCase().includes(q) || (r.recordedByName || '').toLowerCase().includes(q))
        .sort((a, b) => (b.recordedAt || '').localeCompare(a.recordedAt || ''));

      const subEl = document.getElementById('history-count-sub');
      if (subEl) subEl.textContent = `ภาคเรียน ${ay.displayName} (${filtered.length} รายการ)`;

      wrap.innerHTML = filtered.length === 0 ? `<div class="p-10 text-center text-xs text-slate-400">ไม่พบประวัติการมาสาย</div>` : `
        <div class="sm:hidden divide-y divide-slate-100">
          ${filtered.slice(0, 100).map(r => `
            <div class="p-4 flex items-start justify-between gap-3 ${r.status === 'VOIDED' ? 'opacity-55' : ''}">
              <div class="min-w-0" onclick="openStudentProfileModal('${r.studentId}')">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-sm font-bold text-slate-900">${escapeHtml(r.studentName)}</span>
                  <span class="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 text-[10px] font-bold">ครั้งที่ ${r.cumulativeCountSnapshot}</span>
                </div>
                <div class="text-[11px] text-slate-500 mt-1">${escapeHtml(r.classroom)}${r.subgroup ? ` (${escapeHtml(r.subgroup)})` : ''} • ${formatThaiDate(r.lateDate)} ${escapeHtml(r.lateTime)} น.</div>
                <div class="text-[11px] text-slate-400 mt-0.5">สภานักเรียน: ${escapeHtml(r.recordedByName)} ${r.status === 'VOIDED' ? '• (ยกเลิกแล้ว)' : ''}</div>
              </div>
              ${r.status === 'ACTIVE' ? `<button onclick="voidLateRecord('${r.id}')" class="px-2.5 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-bold shrink-0">ยกเลิก</button>` : ''}
            </div>
          `).join('')}
        </div>
        <div class="hidden sm:block overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 text-[11px] uppercase text-slate-500 font-bold"><tr><th class="px-5 py-3">วันที่ / เวลา</th><th class="px-4 py-3">นักเรียน</th><th class="px-4 py-3">ห้อง</th><th class="px-4 py-3 text-center">ครั้งที่</th><th class="px-4 py-3">สภานักเรียน</th><th class="px-4 py-3 text-center">สถานะ</th><th class="px-5 py-3 text-right">จัดการ</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
              ${filtered.slice(0, 100).map(r => `
                <tr class="hover:bg-slate-50/70 ${r.status === 'VOIDED' ? 'opacity-55' : ''}">
                  <td class="px-5 py-3 whitespace-nowrap text-xs"><div class="font-bold text-slate-800">${formatThaiDate(r.lateDate)}</div><div class="text-slate-400">${escapeHtml(r.lateTime)} น.</div></td>
                  <td class="px-4 py-3 cursor-pointer" onclick="openStudentProfileModal('${r.studentId}')"><div class="font-bold text-slate-900">${escapeHtml(r.studentName)}</div><div class="text-[11px] text-slate-400">${escapeHtml(r.studentCode)}</div></td>
                  <td class="px-4 py-3 text-xs font-semibold text-slate-600">${escapeHtml(r.classroom)}${r.subgroup ? ` (${escapeHtml(r.subgroup)})` : ''}</td>
                  <td class="px-4 py-3 text-center font-bold text-brand-700">${r.cumulativeCountSnapshot}</td>
                  <td class="px-4 py-3 text-xs text-slate-600">${escapeHtml(r.recordedByName)}</td>
                  <td class="px-4 py-3 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${r.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}">${r.status === 'ACTIVE' ? 'ปกติ' : 'ยกเลิก'}</span></td>
                  <td class="px-5 py-3 text-right">${r.status === 'ACTIVE' ? `<button onclick="voidLateRecord('${r.id}')" class="text-xs font-bold text-red-600 hover:underline">ยกเลิก</button>` : '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
