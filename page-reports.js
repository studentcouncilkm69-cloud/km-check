'use strict';

    /* =====================================================================
       14. PAGE 6: REPORTS & EXPORT (WITH LIVE PREVIEW & IPAD PDF FIX)
    ===================================================================== */
    function renderReportsPage(container) {
      const grades = getAllGradeLevels(), rooms = getAllRoomLabels();
      container.innerHTML = `
        <div class="space-y-5">
          <div><h1 class="text-xl font-extrabold text-slate-900">รายงานและส่งออกเอกสาร</h1><p class="text-xs text-slate-500">ดูตัวอย่างรายงานก่อนส่งออก เป็นไฟล์ PDF (A4), Excel (.xlsx) และ CSV</p></div>
          <div class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div><label class="block text-xs font-bold text-slate-700 mb-1">ประเภทรายงาน</label><select id="rep-type" onchange="refreshReportPreviewIfOpen()" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white"><option value="student_summary">สรุปการมาสายและยอดขวดรายบุคคล</option><option value="pending_bottles">รายชื่อนักเรียนค้างส่งขวด</option><option value="late_log">ประวัติการบันทึกมาสายทั้งหมด</option></select></div>
              <div><label class="block text-xs font-bold text-slate-700 mb-1">ระดับชั้น</label><select id="rep-grade" onchange="refreshReportPreviewIfOpen()" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"><option value="">ทุกระดับชั้น</option>${grades.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('')}</select></div>
              <div><label class="block text-xs font-bold text-slate-700 mb-1">ห้องเรียน</label><select id="rep-room" onchange="refreshReportPreviewIfOpen()" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"><option value="">ทุกห้องเรียน</option>${rooms.map(r => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('')}</select></div>
              <div class="min-w-0"><label class="block text-xs font-bold text-slate-700 mb-1">ตั้งแต่วันที่</label><input id="rep-from" type="date" onchange="refreshReportPreviewIfOpen()" class="w-full max-w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm" /></div>
              <div class="min-w-0"><label class="block text-xs font-bold text-slate-700 mb-1">ถึงวันที่</label><input id="rep-to" type="date" onchange="refreshReportPreviewIfOpen()" class="w-full max-w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm" /></div>
              <div><label class="block text-xs font-bold text-slate-700 mb-1">แนวกระดาษ PDF</label><select id="rep-orient" onchange="refreshReportPreviewIfOpen()" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"><option value="landscape" selected>A4 แนวนอน (แนะนำ)</option><option value="portrait">A4 แนวตั้ง</option></select></div>
            </div>
            <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
              <button type="button" onclick="previewReportDocument()" class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm flex items-center gap-2"><i data-lucide="eye" class="w-4 h-4"></i><span>ดูตัวอย่างรายงาน</span></button>
              <button type="button" onclick="exportReport('pdf')" class="px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-sm flex items-center gap-2"><i data-lucide="file-text" class="w-4 h-4"></i><span>ดาวน์โหลด PDF (A4)</span></button>
              <button type="button" onclick="exportReport('xlsx')" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center gap-2"><i data-lucide="file-spreadsheet" class="w-4 h-4"></i><span>ส่งออก Excel (.xlsx)</span></button>
              <button type="button" onclick="exportReport('csv')" class="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow-sm flex items-center gap-2"><i data-lucide="download" class="w-4 h-4"></i><span>ส่งออก CSV</span></button>
            </div>
          </div>

          <!-- พื้นที่แสดงตัวอย่างเอกสารรายงานจริง -->
          <div id="report-preview-section" class="hidden space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-brand-600"></span>
                <h2 class="text-sm font-extrabold text-slate-900">ตัวอย่างเอกสารรายงาน (ก่อนส่งออก PDF)</h2>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="exportReport('pdf')" class="px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5"><i data-lucide="download" class="w-3.5 h-3.5"></i><span>บันทึก / แชร์ PDF นี้</span></button>
                <button type="button" onclick="document.getElementById('report-preview-section').classList.add('hidden')" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">ซ่อนตัวอย่าง</button>
              </div>
            </div>
            <div class="bg-slate-200/70 p-3 sm:p-5 rounded-3xl border border-slate-300/70 overflow-x-auto">
              <div id="report-preview-paper" class="bg-white shadow-lg mx-auto rounded-lg"></div>
            </div>
          </div>
        </div>
      `;
    }

    function buildReportData() {
      const ay = getCurrentAY(), type = document.getElementById('rep-type').value;
      const grade = document.getElementById('rep-grade').value, room = document.getElementById('rep-room').value;
      const from = document.getElementById('rep-from').value, to = document.getElementById('rep-to').value;
      let title = '', headers = [], rows = [];
      if (type === 'late_log') {
        title = 'รายงานประวัติการมาสาย';
        headers = ['วันที่', 'เวลา', 'รหัสนักเรียน', 'ชื่อ - นามสกุล', 'ห้องเรียน', 'ครั้งที่', 'สภานักเรียน', 'หมายเหตุ'];
        rows = state.lateRecords.filter(r => r.status === 'ACTIVE' && r.academicYearId === ay.id)
          .filter(r => !grade || r.gradeLevel === grade).filter(r => !room || (r.subgroup ? `${r.classroom} (${r.subgroup})` : r.classroom) === room)
          .filter(r => !from || r.lateDate >= from).filter(r => !to || r.lateDate <= to)
          .sort((a, b) => (b.lateDate + b.lateTime).localeCompare(a.lateDate + a.lateTime))
          .map(r => [formatThaiDate(r.lateDate), r.lateTime, String(r.studentCode), r.studentName, r.subgroup ? `${r.classroom} (${r.subgroup})` : r.classroom, r.cumulativeCountSnapshot, r.recordedByName, r.notes || '-']);
      } else {
        const seatMap = getStudentSeatNumberMap();
        title = type === 'pending_bottles' ? 'รายงานนักเรียนค้างส่งขวด' : 'รายงานสรุปการมาสายและยอดขวดรายบุคคล';
        headers = ['เลขที่', 'รหัสนักเรียน', 'ชื่อ - นามสกุล', 'ห้องเรียน', 'มาสาย (ครั้ง)', 'ต้องเก็บ (ขวด)', 'ส่งแล้ว (ขวด)', 'คงเหลือ (ขวด)', 'สถานะ'];
        rows = state.students.filter(s => s.status !== 'INACTIVE').filter(s => !grade || s.gradeLevel === grade).filter(s => !room || getRoomLabel(s) === room)
          .map(st => ({ st, seatNo: seatMap.get(st.id) || '-', ...getStudentStats(st.id, ay.id) })).filter(x => type === 'pending_bottles' ? x.remainingBottles > 0 : x.lateCount > 0)
          .sort((a, b) => getRoomLabel(a.st).localeCompare(getRoomLabel(b.st), 'th', { numeric: true }) || String(a.st.studentCode || '').localeCompare(String(b.st.studentCode || ''), undefined, { numeric: true }))
          .map(x => [x.seatNo, String(x.st.studentCode), `${x.st.prefix || ''}${x.st.firstName} ${x.st.lastName}`, getRoomLabel(x.st), x.lateCount, x.requiredBottles, x.submittedBottles, x.remainingBottles, x.bottleStatusLabel]);
      }
      return { title, headers, rows, type, grade, room, from, to, ay };
    }

    function buildReportDocumentHTML(data) {
      const { title, rows, type, grade, room, from, to, ay } = data;
      const todayThai = formatThaiDate(getBangkokDateParts().dateStr);
      const dateRangeText = (from && to)
        ? `${formatThaiDate(from)} - ${formatThaiDate(to)}`
        : from ? `ตั้งแต่ ${formatThaiDate(from)}`
        : to ? `ถึง ${formatThaiDate(to)}`
        : todayThai;
      const gradeText = grade || 'ทุกระดับชั้น';
      const roomText = room || 'ทุกห้องเรียน';

      let tableHeadHTML = '';
      let tableBodyHTML = '';

      if (type === 'late_log') {
        tableHeadHTML = `
          <tr>
            <th style="border:1px solid #f87171;padding:8px 6px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:36px;">ที่</th>
            <th style="border:1px solid #f87171;padding:8px 8px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:88px;">วันที่</th>
            <th style="border:1px solid #f87171;padding:8px 6px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:54px;">เวลา</th>
            <th style="border:1px solid #f87171;padding:8px 8px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:72px;">รหัส</th>
            <th style="border:1px solid #f87171;padding:8px 10px;background:#b91c1c;color:#ffffff;text-align:left;font-weight:700;">ชื่อ - นามสกุล</th>
            <th style="border:1px solid #f87171;padding:8px 8px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:74px;">ห้องเรียน</th>
            <th style="border:1px solid #f87171;padding:8px 6px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:54px;">ครั้งที่</th>
            <th style="border:1px solid #f87171;padding:8px 8px;background:#b91c1c;color:#ffffff;text-align:left;font-weight:700;width:130px;">สภานักเรียน</th>
            <th style="border:1px solid #f87171;padding:8px 8px;background:#b91c1c;color:#ffffff;text-align:left;font-weight:700;">หมายเหตุ</th>
          </tr>
        `;
        tableBodyHTML = rows.map((r, idx) => {
          const bg = idx % 2 === 1 ? '#fff5f5' : '#ffffff';
          return `
            <tr style="background:${bg};page-break-inside:avoid;">
              <td style="border:1px solid #e2e8f0;padding:6px;text-align:center;color:#64748b;">${idx + 1}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;text-align:center;color:#334155;">${escapeHtml(r[0])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px;text-align:center;color:#475569;">${escapeHtml(r[1])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;text-align:center;color:#334155;font-weight:600;">${escapeHtml(r[2])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 10px;text-align:left;color:#0f172a;font-weight:600;">${escapeHtml(r[3])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;text-align:center;color:#334155;">${escapeHtml(r[4])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px;text-align:center;color:#b91c1c;font-weight:700;">${escapeHtml(r[5])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;text-align:left;color:#475569;">${escapeHtml(r[6])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;text-align:left;color:#64748b;">${escapeHtml(r[7])}</td>
            </tr>
          `;
        }).join('');
      } else {
        tableHeadHTML = `
          <tr>
            <th rowspan="2" style="border:1px solid #f87171;padding:7px 6px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:36px;">ที่</th>
            <th rowspan="2" style="border:1px solid #f87171;padding:7px 6px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:48px;">เลขที่</th>
            <th rowspan="2" style="border:1px solid #f87171;padding:7px 8px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:74px;">รหัส</th>
            <th rowspan="2" style="border:1px solid #f87171;padding:7px 10px;background:#b91c1c;color:#ffffff;text-align:left;font-weight:700;">ชื่อ - นามสกุล</th>
            <th rowspan="2" style="border:1px solid #f87171;padding:7px 8px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:78px;">ห้องเรียน</th>
            <th colspan="4" style="border:1px solid #f87171;padding:6px 8px;background:#991b1b;color:#ffffff;text-align:center;font-weight:700;">รายละเอียดการมาสายและเครดิตขวด</th>
            <th rowspan="2" style="border:1px solid #f87171;padding:7px 8px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:96px;">สถานะ</th>
          </tr>
          <tr>
            <th style="border:1px solid #f87171;padding:6px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:70px;">มาสาย (ครั้ง)</th>
            <th style="border:1px solid #f87171;padding:6px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:66px;">ต้องเก็บ</th>
            <th style="border:1px solid #f87171;padding:6px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:66px;">ส่งแล้ว</th>
            <th style="border:1px solid #f87171;padding:6px;background:#b91c1c;color:#ffffff;text-align:center;font-weight:700;width:66px;">คงเหลือ</th>
          </tr>
        `;
        tableBodyHTML = rows.map((r, idx) => {
          const bg = idx % 2 === 1 ? '#fff5f5' : '#ffffff';
          const subQty = Number(r[6] || 0);
          const remQty = Number(r[7] || 0);
          const statusText = String(r[8] || '-');
          const statusColor = statusText === 'ส่งครบแล้ว' ? '#15803d' : statusText === 'ส่งบางส่วน' ? '#1d4ed8' : '#b45309';
          return `
            <tr style="background:${bg};page-break-inside:avoid;">
              <td style="border:1px solid #e2e8f0;padding:6px;text-align:center;color:#64748b;">${idx + 1}</td>
              <td style="border:1px solid #e2e8f0;padding:6px;text-align:center;color:#475569;font-weight:600;">${escapeHtml(r[0])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;text-align:center;color:#334155;">${escapeHtml(r[1])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 10px;text-align:left;color:#0f172a;font-weight:600;">${escapeHtml(r[2])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;text-align:center;color:#334155;font-weight:600;">${escapeHtml(r[3])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px;text-align:center;color:#b91c1c;font-weight:700;">${escapeHtml(r[4])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px;text-align:center;color:#0f172a;font-weight:700;">${escapeHtml(r[5])}</td>
              <td style="border:1px solid #e2e8f0;padding:6px;text-align:center;color:${subQty > 0 ? '#15803d' : '#94a3b8'};font-weight:700;">${subQty > 0 ? '+' + subQty : '0'}</td>
              <td style="border:1px solid #e2e8f0;padding:6px;text-align:center;color:${remQty > 0 ? '#dc2626' : '#15803d'};font-weight:700;">${remQty}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;text-align:center;color:${statusColor};font-weight:700;">${escapeHtml(statusText)}</td>
            </tr>
          `;
        }).join('');
      }

      return `
        <div class="pdf-sarabun" style="background:#ffffff;color:#0f172a;font-family:'Sarabun',sans-serif;padding:20px 24px;">
          <div style="display:flex;align-items:center;gap:14px;padding-bottom:12px;border-bottom:1.5px solid #fecaca;">
            <img src="${escapeHtml(state.settings.logoUrl || DEFAULT_LOGO_URL)}" crossorigin="anonymous" onerror="this.style.display='none'" style="width:50px;height:50px;object-fit:contain;" />
            <div>
              <div style="font-size:21px;font-weight:700;color:#b91c1c;line-height:1.25;">รายงานการมาสายของนักเรียน</div>
              <div style="font-size:12px;font-weight:500;color:#64748b;margin-top:2px;">สภานักเรียน${escapeHtml(state.settings.schoolName || 'โรงเรียนคำม่วง')} อำเภอคำม่วง จังหวัดกาฬสินธุ์</div>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:22px;padding:11px 2px 12px 2px;font-size:11.5px;color:#1e293b;font-weight:700;">
            <span>ประเภท: <span style="font-weight:600;color:#334155;">${escapeHtml(title)}</span></span>
            <span>วันที่: <span style="font-weight:600;color:#334155;">${escapeHtml(dateRangeText)}</span></span>
            <span>ระดับชั้น: <span style="font-weight:600;color:#334155;">${escapeHtml(gradeText)}</span></span>
            <span>ห้องเรียน: <span style="font-weight:600;color:#334155;">${escapeHtml(roomText)}</span></span>
            <span>ปีการศึกษา: <span style="font-weight:600;color:#334155;">${escapeHtml(ay.displayName)}</span></span>
            <span style="margin-left:auto;color:#64748b;font-weight:500;">ทั้งหมด ${rows.length} รายการ</span>
          </div>

          <table style="width:100%;border-collapse:collapse;font-size:11px;">
            <thead style="display:table-header-group;">
              ${tableHeadHTML}
            </thead>
            <tbody>
              ${tableBodyHTML}
            </tbody>
          </table>

          <div style="margin-top:28px;display:flex;justify-content:flex-end;page-break-inside:avoid;">
            <div style="text-align:center;width:240px;font-size:11px;color:#334155;">
              <div>ลงชื่อ......................................................</div>
              <div style="margin-top:6px;font-weight:600;">(${escapeHtml(state.currentUser?.fullName || '........................................')})</div>
              <div style="font-size:10px;color:#64748b;margin-top:2px;">สภานักเรียน${escapeHtml(state.settings.schoolName || 'โรงเรียนคำม่วง')}</div>
            </div>
          </div>
        </div>
      `;
    }

    function previewReportDocument(silentIfEmpty = false) {
      const data = buildReportData();
      const sec = document.getElementById('report-preview-section');
      const paper = document.getElementById('report-preview-paper');
      if (!sec || !paper) return false;
      if (data.rows.length === 0) {
        sec.classList.add('hidden');
        if (!silentIfEmpty) showToast('ไม่มีข้อมูลสำหรับเงื่อนไขที่เลือก', 'warning');
        return false;
      }
      const orient = document.getElementById('rep-orient').value;
      paper.style.width = orient === 'landscape' ? '1040px' : '740px';
      paper.innerHTML = buildReportDocumentHTML(data);
      sec.classList.remove('hidden');
      refreshIcons();
      if (!silentIfEmpty) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    }

    function refreshReportPreviewIfOpen() {
      const sec = document.getElementById('report-preview-section');
      if (sec && !sec.classList.contains('hidden')) previewReportDocument(true);
    }

    async function exportReport(format) {
      const data = buildReportData();
      const { headers, rows } = data;
      if (rows.length === 0) return showToast('ไม่มีข้อมูลสำหรับเงื่อนไขที่เลือก', 'warning');
      if (format === 'xlsx') {
        const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Report');
        XLSX.writeFile(wb, `KMCheck_Report_${getBangkokDateParts().dateStr}.xlsx`);
        showToast('ส่งออกไฟล์ Excel เรียบร้อยแล้ว');
      } else if (format === 'csv') {
        const csvLines = [headers, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
        const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `KMCheck_Report_${getBangkokDateParts().dateStr}.csv`; a.click(); URL.revokeObjectURL(url);
        showToast('ส่งออกไฟล์ CSV เรียบร้อยแล้ว');
      } else if (format === 'pdf') {
        if (!window.html2pdf) return showToast('ไม่สามารถโหลดตัวสร้างไฟล์ PDF ได้ กรุณารีเฟรชหน้าเว็บ', 'error');
        const orient = document.getElementById('rep-orient').value;
        const todayThai = formatThaiDate(getBangkokDateParts().dateStr);
        const fileName = `รายงานการมาสายของนักเรียน_${todayThai.replace(/\s+/g, '_')}.pdf`;

        // แสดงตัวอย่างกระดาษจริงบนหน้าจอก่อน แล้วจับภาพจาก element ที่มองเห็นได้จริง (แก้ปัญหา PDF หน้าขาวบน iPad Safari)
        try {
          if (document.fonts) {
            await Promise.all(['400','600','700'].map(w => document.fonts.load(w + ' 16px "Sarabun"')));
            await document.fonts.ready;
          }
        } catch (e) {}
        previewReportDocument(true);
        const paper = document.getElementById('report-preview-paper');
        showToast('กำลังสร้างไฟล์ PDF กรุณารอสักครู่...', 'info');

        // รอให้รูปและฟอนต์ในกล่องตัวอย่างเรนเดอร์ครบก่อนจับภาพ
        await new Promise(r => setTimeout(r, 250));

        try {
          const opt = {
            margin: [8, 8, 10, 8],
            filename: fileName,
            image: { type: 'jpeg', quality: 0.96 },
            html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0, logging: false },
            jsPDF: { unit: 'mm', format: 'a4', orientation: orient },
            pagebreak: { mode: ['css', 'legacy'] }
          };
          const pdfBlob = await html2pdf().set(opt).from(paper).outputPdf('blob');
          const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

          // บน iPad/iPhone เปิด Share Sheet ให้กด "บันทึกไปยังไฟล์" หรือส่งไลน์ได้ทันที โดยไม่เปิดแท็บว่างเปล่า
          if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
            await navigator.share({ files: [pdfFile], title: fileName });
            showToast('สร้างไฟล์ PDF เรียบร้อยแล้ว');
            return;
          }

          const blobUrl = URL.createObjectURL(pdfBlob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
          showToast('ดาวน์โหลดไฟล์ PDF เรียบร้อยแล้ว');
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          console.error('PDF export error:', err);
          showToast('สร้างไฟล์ PDF ไม่สำเร็จ: ' + err.message, 'error');
        }
      }
    }
