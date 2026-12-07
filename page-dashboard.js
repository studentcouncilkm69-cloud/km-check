'use strict';

    /* =====================================================================
       8. PAGE 1: DASHBOARD
    ===================================================================== */
    function renderDashboardPage(container) {
      const ay = getCurrentAY();
      const todayStr = getBangkokDateParts().dateStr;
      const activeStudents = state.students.filter(s => s.status !== 'INACTIVE');
      const ayLates = state.lateRecords.filter(r => r.status === 'ACTIVE' && r.academicYearId === ay.id);
      const todayLates = ayLates.filter(r => r.lateDate === todayStr);
      const studentMetrics = activeStudents.map(st => ({ st, ...getStudentStats(st.id, ay.id) }));
      const lateStudentsCount = studentMetrics.filter(x => x.lateCount > 0).length;
      const totalReqBottles = studentMetrics.reduce((s, x) => s + x.requiredBottles, 0);
      const totalSubBottles = studentMetrics.reduce((s, x) => s + x.submittedBottles, 0);
      const totalRemBottles = studentMetrics.reduce((s, x) => s + x.remainingBottles, 0);
      const followUpList = studentMetrics.filter(x => x.remainingBottles > 0 || x.lateCount >= 3).sort((a, b) => b.remainingBottles - a.remainingBottles || b.lateCount - a.lateCount).slice(0, 8);

      container.innerHTML = `
        <div class="space-y-5">
          <div class="hero-red-gradient rounded-3xl p-5 sm:p-6 text-white shadow-lg shadow-brand-900/15 relative overflow-hidden">
            <div class="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div class="text-xs font-medium text-red-100">สวัสดี, ${escapeHtml(state.currentUser?.fullName || '')}</div>
                <h1 class="text-xl sm:text-2xl font-extrabold mt-0.5">ภาพรวมการมาสาย • ปีการศึกษา ${escapeHtml(ay.displayName)}</h1>
                <p class="text-xs text-red-100/90 mt-1">${formatThaiDate(todayStr, true)}</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="navigateTo('checkin')" class="px-4 py-2.5 rounded-2xl bg-white text-brand-800 hover:bg-red-50 font-bold text-xs sm:text-sm shadow-sm flex items-center gap-2 transition"><i data-lucide="clock-alert" class="w-4 h-4"></i><span>บันทึกการมาสาย</span></button>
                <button onclick="navigateTo('bottles')" class="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs sm:text-sm flex items-center gap-2 transition"><i data-lucide="recycle" class="w-4 h-4"></i><span>รับส่งขวด</span></button>
              </div>
            </div>
          </div>

          ${activeStudents.length === 0 ? `
            <div class="bg-amber-50 border border-amber-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 class="text-sm font-bold text-amber-900">เริ่มต้นตั้งค่าข้อมูลโรงเรียนคำม่วง</h3>
                <p class="text-xs text-amber-800/80 mt-0.5">ตั้งค่ารายชื่อห้องเรียน นำเข้ารายชื่อนักเรียน และนำเข้ารายชื่อสภานักเรียนได้เลย</p>
              </div>
              <div class="flex items-center gap-2 flex-wrap">
                ${isAdmin() ? `<button onclick="navigateTo('classrooms')" class="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold">1. ตั้งค่าห้องเรียน</button>` : ''}
                <button onclick="navigateTo('students')" class="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold">2. นำเข้านักเรียน</button>
                ${isAdmin() ? `<button onclick="navigateTo('inspectors')" class="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold">3. นำเข้าสภานักเรียน</button>` : ''}
              </div>
            </div>
          ` : ''}

          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div class="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
              <div class="flex items-center justify-between"><span class="text-xs font-semibold text-slate-500">มาสายวันนี้</span><div class="w-9 h-9 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center"><i data-lucide="clock-alert" class="w-4 h-4"></i></div></div>
              <div class="text-2xl sm:text-3xl font-extrabold text-brand-700 mt-2">${todayLates.length.toLocaleString()}</div>
              <div class="text-[11px] text-slate-400 mt-1">สะสมทั้งหมด ${ayLates.length.toLocaleString()} ครั้ง</div>
            </div>
            <div class="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
              <div class="flex items-center justify-between"><span class="text-xs font-semibold text-slate-500">นักเรียนในระบบ</span><div class="w-9 h-9 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center"><i data-lucide="users" class="w-4 h-4"></i></div></div>
              <div class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">${activeStudents.length.toLocaleString()}</div>
              <div class="text-[11px] text-slate-400 mt-1">เคยมาสาย ${lateStudentsCount.toLocaleString()} คน</div>
            </div>
            <div class="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
              <div class="flex items-center justify-between"><span class="text-xs font-semibold text-slate-500">ขวดที่ส่งแล้ว</span><div class="w-9 h-9 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><i data-lucide="check-circle-2" class="w-4 h-4"></i></div></div>
              <div class="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-2">${totalSubBottles.toLocaleString()}</div>
              <div class="text-[11px] text-slate-400 mt-1">จากที่ต้องเก็บ ${totalReqBottles.toLocaleString()} ขวด</div>
            </div>
            <div class="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
              <div class="flex items-center justify-between"><span class="text-xs font-semibold text-slate-500">ขวดค้างส่ง</span><div class="w-9 h-9 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center"><i data-lucide="recycle" class="w-4 h-4"></i></div></div>
              <div class="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-2">${totalRemBottles.toLocaleString()}</div>
              <div class="text-[11px] text-slate-400 mt-1">อัตราสำเร็จ ${totalReqBottles > 0 ? Math.round((totalSubBottles / totalReqBottles) * 100) : 100}%</div>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div class="lg:col-span-2 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
              <h3 class="text-sm font-bold text-slate-900">สถิติการมาสาย 7 วันล่าสุด</h3>
              <p class="text-[11px] text-slate-400 mb-4">จำนวนรายการบันทึกการมาสายรายวัน</p>
              <div class="h-56 relative"><canvas id="chart-daily-lates"></canvas></div>
            </div>
            <div class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
              <h3 class="text-sm font-bold text-slate-900 mb-1">เปรียบเทียบตามระดับชั้น</h3>
              <p class="text-[11px] text-slate-400 mb-4">จำนวนครั้งที่มาสายแยกตามระดับชั้น</p>
              <div class="h-56 relative"><canvas id="chart-grade-lates"></canvas></div>
            </div>
          </div>

          <div class="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div><h3 class="text-sm font-bold text-slate-900">นักเรียนที่ต้องติดตาม (ค้างส่งขวด / มาสายบ่อย)</h3></div>
              <button onclick="navigateTo('bottles')" class="text-xs font-bold text-brand-700 hover:underline shrink-0">ดูทั้งหมด</button>
            </div>
            ${followUpList.length === 0 ? `<div class="p-8 text-center text-xs text-slate-400">ยังไม่มีรายการนักเรียนที่ค้างส่งขวด</div>` : `
              <div class="sm:hidden divide-y divide-slate-100">
                ${followUpList.map(x => `
                  <div onclick="openStudentProfileModal('${x.st.id}')" class="p-4 active:bg-slate-50 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                      <div class="text-sm font-bold text-slate-900 truncate">${escapeHtml(x.st.prefix || '')}${escapeHtml(x.st.firstName)} ${escapeHtml(x.st.lastName)}</div>
                      <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(getRoomLabel(x.st))} • มาสาย <b class="text-brand-700">${x.lateCount}</b> ครั้ง • ส่งแล้ว ${x.submittedBottles}/${x.requiredBottles}</div>
                    </div>
                    <span class="px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${x.remainingBottles > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}">ค้าง ${x.remainingBottles}</span>
                  </div>
                `).join('')}
              </div>
              <div class="hidden sm:block overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead class="bg-slate-50 text-[11px] uppercase text-slate-500 font-bold">
                    <tr><th class="px-5 py-3">นักเรียน</th><th class="px-4 py-3">ห้อง</th><th class="px-4 py-3 text-center">มาสาย</th><th class="px-4 py-3 text-center">ต้องเก็บ</th><th class="px-4 py-3 text-center">ส่งแล้ว</th><th class="px-4 py-3 text-center">คงเหลือ</th></tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${followUpList.map(x => `
                      <tr class="hover:bg-slate-50/80 cursor-pointer" onclick="openStudentProfileModal('${x.st.id}')">
                        <td class="px-5 py-3"><div class="font-bold text-slate-900">${escapeHtml(x.st.prefix || '')}${escapeHtml(x.st.firstName)} ${escapeHtml(x.st.lastName)}</div><div class="text-[11px] text-slate-400">${escapeHtml(x.st.studentCode)}</div></td>
                        <td class="px-4 py-3 text-xs font-semibold text-slate-600">${escapeHtml(getRoomLabel(x.st))}</td>
                        <td class="px-4 py-3 text-center font-bold text-brand-700">${x.lateCount} ครั้ง</td>
                        <td class="px-4 py-3 text-center font-semibold text-slate-700">${x.requiredBottles}</td>
                        <td class="px-4 py-3 text-center font-semibold text-emerald-700">${x.submittedBottles}</td>
                        <td class="px-4 py-3 text-center"><span class="px-2.5 py-1 rounded-full text-xs font-bold ${x.remainingBottles > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}">${x.remainingBottles} ขวด</span></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      `;
      renderDashboardCharts(ayLates);
    }

    function renderDashboardCharts(ayLates) {
      try {
        Object.values(state.dashCharts).forEach(c => c?.destroy?.());
        state.dashCharts = {};
        if (!window.Chart) return;
        const labels = [], counts = [], now = new Date();
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now); d.setDate(now.getDate() - i);
          const p = getBangkokDateParts(d);
          labels.push(formatThaiDate(p.dateStr).replace(/ \d{4}$/, ''));
          counts.push(ayLates.filter(r => r.lateDate === p.dateStr).length);
        }
        const ctx1 = document.getElementById('chart-daily-lates');
        if (ctx1) {
          state.dashCharts.daily = new Chart(ctx1, {
            type: 'bar',
            data: { labels, datasets: [{ label: 'จำนวนครั้งที่มาสาย', data: counts, backgroundColor: '#dc2626', borderRadius: 10, maxBarThickness: 36 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } } }
          });
        }
        const gradeMap = {};
        ayLates.forEach(r => { const g = r.gradeLevel || 'ไม่ระบุ'; gradeMap[g] = (gradeMap[g] || 0) + 1; });
        const gLabels = Object.keys(gradeMap).sort(), gCounts = gLabels.map(k => gradeMap[k]);
        const ctx2 = document.getElementById('chart-grade-lates');
        if (ctx2) {
          state.dashCharts.grade = new Chart(ctx2, {
            type: 'doughnut',
            data: { labels: gLabels.length ? gLabels : ['ยังไม่มีข้อมูล'], datasets: [{ data: gCounts.length ? gCounts : [1], backgroundColor: gCounts.length ? ['#b91c1c', '#dc2626', '#ef4444', '#f87171', '#fca5a5', '#94a3b8'] : ['#e2e8f0'], borderWidth: 0 }] },
            options: { responsive: true, maintainAspectRatio: false, cutout: '64%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Noto Sans Thai', size: 11 } } } } }
          });
        }
      } catch (e) {}
    }
