'use strict';

    /* =====================================================================
       15. PAGE 7: INSPECTORS / STUDENT COUNCIL
    ===================================================================== */
    function renderInspectorsPage(container) {
      const activeUsers = state.users.filter(u => u.isActive !== false);
      container.innerHTML = `
        <div class="space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div><h1 class="text-xl font-extrabold text-slate-900">รายชื่อสภานักเรียน</h1><p class="text-xs text-slate-500">ทั้งหมด ${activeUsers.length} คน • แสดงชื่อและรูปโปรไฟล์ในหน้าเข้าสู่ระบบทันที</p></div>
            <div class="flex items-center gap-2 flex-wrap">
              <button onclick="openImportInspectorsModal()" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5"><i data-lucide="file-spreadsheet" class="w-4 h-4"></i><span>นำเข้า / วางรายชื่อ</span></button>
              <button onclick="openInspectorFormModal()" class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5"><i data-lucide="user-plus" class="w-4 h-4"></i><span>เพิ่มสภานักเรียน</span></button>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            ${activeUsers.map(u => `
              <div class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  ${renderAvatarHTML(u, 'w-12 h-12 border border-slate-200 shrink-0')}
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-slate-900 truncate">${escapeHtml(u.fullName)}</div>
                    <div class="text-[11px] text-slate-500 truncate">${escapeHtml(u.position || defaultPositionFor(u))}</div>
                    <span class="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${u.role === 'ADMIN' ? 'bg-brand-50 text-brand-700' : u.role === 'VIEWER' ? 'bg-sky-100 text-sky-700' : 'bg-slate-100 text-slate-600'}">${escapeHtml(roleLabel(u))}</span>
                  </div>
                </div>
                <button onclick="openInspectorFormModal('${u.id}')" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0">แก้ไข</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    function openInspectorFormModal(userId = null) {
      const u = userId ? state.users.find(x => x.id === userId) : null;
      openModal(u ? 'แก้ไขข้อมูลสภานักเรียน' : 'เพิ่มสภานักเรียน', `
        <form onsubmit="saveInspectorForm(event, '${userId || ''}')" class="space-y-3.5">
          <div><label class="block text-xs font-bold text-slate-700 mb-1">ชื่อ - สกุล *</label><input id="if-name" type="text" required value="${escapeHtml(u?.fullName || '')}" placeholder="เช่น นายชนะศักดิ์ โสธิธรรม" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label class="block text-xs font-bold text-slate-700 mb-1">ตำแหน่ง</label><input id="if-pos" type="text" value="${escapeHtml(u?.position || 'สภานักเรียน')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
            <div><label class="block text-xs font-bold text-slate-700 mb-1">ระดับสิทธิ์</label><select id="if-role" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"><option value="STAFF" ${(u?.role !== 'ADMIN' && u?.role !== 'VIEWER') ? 'selected' : ''}>สภานักเรียน (Staff)</option><option value="VIEWER" ${u?.role === 'VIEWER' ? 'selected' : ''}>ครู / ผู้บริหาร (ดูรายงานอย่างเดียว)</option><option value="ADMIN" ${u?.role === 'ADMIN' ? 'selected' : ''}>ผู้ดูแลระบบ (Admin)</option></select></div>
          </div>
          <div><label class="block text-xs font-bold text-slate-700 mb-1">รูปโปรไฟล์ (URL)</label><input id="if-avatar" type="url" value="${escapeHtml(u?.avatarUrl || '')}" placeholder="https://i.postimg.cc/..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          <div><label class="block text-xs font-bold text-slate-700 mb-1">รหัสผ่านเฉพาะบุคคล (เว้นว่างเพื่อใช้รหัสกลางสภาฯ)</label><input id="if-pw" type="password" placeholder="${u ? 'เว้นว่างหากไม่เปลี่ยน' : 'เว้นว่างใช้รหัสผ่านกลาง'}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          <div class="flex items-center justify-between pt-3 border-t border-slate-100">
            ${u && u.id !== 'user_admin' ? `<button type="button" onclick="deleteInspector('${u.id}')" class="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-bold">ลบรายชื่อ</button>` : '<div></div>'}
            <div class="flex gap-2">
              <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold">ยกเลิก</button>
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-bold">บันทึก</button>
            </div>
          </div>
        </form>
      `, 'max-w-lg');
    }

    async function saveInspectorForm(e, userId) {
      e.preventDefault();
      const existing = userId ? state.users.find(x => x.id === userId) : null;
      const pw = document.getElementById('if-pw').value.trim();
      let passwordHash = existing?.passwordHash || '', useSharedPassword = existing ? existing.useSharedPassword : true;
      if (pw) { passwordHash = await hashPassword(pw); useSharedPassword = false; }
      const obj = {
        id: existing ? existing.id : uid('usr'), fullName: document.getElementById('if-name').value.trim(),
        position: document.getElementById('if-pos').value.trim() || 'สภานักเรียน',
        role: document.getElementById('if-role').value, avatarUrl: document.getElementById('if-avatar').value.trim(),
        passwordHash, useSharedPassword, isActive: true, createdAt: existing?.createdAt || getBangkokDateParts().iso
      };
      if (existing) state.users[state.users.findIndex(x => x.id === existing.id)] = obj;
      else state.users.push(obj);
      if (state.currentUser?.id === obj.id) { state.currentUser = obj; updateUserChrome(); }
      closeModal();
      renderCurrentPagePreserveScroll();
      showToast('บันทึกข้อมูลสภานักเรียนเรียบร้อยแล้ว');
      await dbPut('users', obj);
    }

    async function deleteInspector(userId) {
      const u = state.users.find(x => x.id === userId);
      if (!u) return;
      const ok = await showConfirm({ title: 'ลบรายชื่อสภานักเรียน', message: `ต้องการลบ "${u.fullName}" ออกจากระบบใช่หรือไม่?`, okText: 'ลบรายชื่อ' });
      if (!ok) return;
      u.isActive = false;
      closeModal();
      renderCurrentPagePreserveScroll();
      showToast('ลบรายชื่อสภานักเรียนแล้ว');
      await dbPut('users', u);
    }

    function extractInspectorsFromRows(rows) {
      const parsed = [];
      rows.forEach(r => {
        const nonEmpty = r.map(c => String(c ?? '').trim()).filter(c => c !== '');
        if (nonEmpty.length === 0) return;
        const urlCell = nonEmpty.find(c => /^https?:\/\//i.test(c)) || '';
        const nameCell = nonEmpty.find(c => c !== urlCell && !/^\d+$/.test(c)) || '';
        if (!nameCell) return;
        if (nameCell.includes('ชื่อ-สกุล') || nameCell.includes('รูปโปรไฟล์') || nameCell === 'ชื่อ') return;
        parsed.push({ fullName: nameCell, avatarUrl: urlCell });
      });
      return parsed;
    }

    function openImportInspectorsModal() {
      openModal('นำเข้ารายชื่อสภานักเรียน', `
        <div class="space-y-4">
          <div class="p-3.5 rounded-2xl bg-brand-50/70 border border-brand-100 text-xs text-brand-900">
            ระบบตรวจจับคอลัมน์ <b>ชื่อ-สกุล</b> และ <b>รูปโปรไฟล์ (URL)</b> ให้อัตโนมัติแม้คอลัมน์ A ในชีตจะว่างอยู่
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">วิธีที่ 1: อัปโหลดไฟล์ Excel (.xlsx) / CSV (.csv)</label>
            <input type="file" accept=".xlsx,.xls,.csv,text/csv,text/plain,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onchange="handleInspectorFileUpload(this.files[0])" class="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">วิธีที่ 2: ก๊อปปี้จาก Google Sheets มาวางในช่องนี้</label>
            <textarea id="imp-insp-paste" rows="6" placeholder="นายชนะศักดิ์ โสธิธรรม&#9;https://i.postimg.cc/...&#10;นายภูธนากร หงษ์ทอง&#9;https://i.postimg.cc/..." class="w-full p-3 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-brand-600"></textarea>
          </div>
          <div class="flex justify-end gap-2">
            <button onclick="closeModal()" class="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">ยกเลิก</button>
            <button onclick="commitPastedInspectors()" class="px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">นำเข้ารายชื่อที่วาง</button>
          </div>
        </div>
      `, 'max-w-xl');
    }

    async function handleInspectorFileUpload(file) {
      if (!file) return;
      try {
        const rows = await readSpreadsheetFile(file);
        const parsed = extractInspectorsFromRows(rows);
        await saveImportedInspectors(parsed);
      } catch (err) {
        showToast('อ่านไฟล์ไม่สำเร็จ: ' + err.message, 'error');
      }
    }

    async function commitPastedInspectors() {
      const text = document.getElementById('imp-insp-paste').value.trim();
      if (!text) return showToast('กรุณาวางข้อมูลก่อนกดนำเข้า', 'warning');
      const rows = parseCSVText(text);
      const parsed = extractInspectorsFromRows(rows);
      await saveImportedInspectors(parsed);
    }

    async function saveImportedInspectors(list) {
      if (list.length === 0) return showToast('ไม่พบรายชื่อที่ถูกต้องสำหรับนำเข้า', 'warning');
      const byName = new Map(state.users.map(u => [u.fullName.trim(), u]));
      const toSave = [];
      list.forEach(item => {
        const existing = byName.get(item.fullName);
        if (existing) {
          const upd = { ...existing, avatarUrl: item.avatarUrl || existing.avatarUrl, isActive: true };
          byName.set(item.fullName, upd); toSave.push(upd);
        } else {
          const created = { id: uid('usr'), fullName: item.fullName, position: 'สภานักเรียน', role: 'STAFF', avatarUrl: item.avatarUrl, passwordHash: '', useSharedPassword: true, isActive: true, createdAt: getBangkokDateParts().iso };
          byName.set(item.fullName, created); toSave.push(created);
        }
      });
      state.users = Array.from(byName.values());
      closeModal();
      renderCurrentPagePreserveScroll();
      showToast('กำลังบันทึกรายชื่อสภานักเรียน...', 'info');
      await dbPutMany('users', toSave);
      await addAuditLog('IMPORT_USERS', 'USER', 'BATCH', `นำเข้ารายชื่อสภานักเรียน ${toSave.length} คน`);
      showToast(`นำเข้ารายชื่อสภานักเรียนสำเร็จ ${toSave.length} คน`);
    }

    /* =====================================================================
       16. PAGE 8: SETTINGS, RULES & BACKUP
    ===================================================================== */
    function renderSettingsPage(container) {
      const s = state.settings;
      const rule = getActiveRule();
      const tiers = rule.tiers || [{ min: 1, max: 1, bottles: 3 }, { min: 2, max: 2, bottles: 5 }, { min: 3, max: null, bottles: 10 }];
      const t1 = tiers[0]?.bottles ?? 3;
      const t2 = tiers[1]?.bottles ?? 5;
      const t3 = tiers[2]?.bottles ?? 10;

      container.innerHTML = `
        <div class="space-y-5">
          <div>
            <h1 class="text-xl font-extrabold text-slate-900">ตั้งค่าระบบและเกณฑ์เก็บขวด</h1>
            <p class="text-xs text-slate-500">จัดการข้อมูลโรงเรียน รหัสผ่านกลาง เกณฑ์การคำนวณขวด ปีการศึกษา และการสำรองข้อมูล</p>
          </div>

          <div class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><i data-lucide="cloud" class="w-4 h-4 text-brand-700"></i> การเชื่อมต่อ Google Sheets</h3>
              <p class="text-xs text-slate-500 mt-0.5">${cloudConnected ? `เชื่อมต่อออนไลน์แล้ว${cloudSheetName ? ` (${escapeHtml(cloudSheetName)})` : ''}` : 'สามารถตั้งค่าหรือทดสอบลิงก์ Google Apps Script ได้ที่นี่'}</p>
            </div>
            <button type="button" onclick="openGasConfigModal()" class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold self-start sm:self-auto">ตั้งค่า API ชีต</button>
          </div>

          <form onsubmit="saveGeneralSettings(event)" class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <h3 class="text-sm font-bold text-slate-900">ข้อมูลโรงเรียนและหน้าตาแอป</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div><label class="block text-xs font-bold text-slate-700 mb-1">ชื่อโรงเรียน</label><input id="set-school-name" type="text" required value="${escapeHtml(s.schoolName || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
              <div><label class="block text-xs font-bold text-slate-700 mb-1">ชื่อระบบ (App Name)</label><input id="set-app-name" type="text" required value="${escapeHtml(s.appName || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
              <div class="sm:col-span-2"><label class="block text-xs font-bold text-slate-700 mb-1">คำอธิบายใต้ชื่อระบบ</label><input id="set-app-sub" type="text" value="${escapeHtml(s.appSubtitle || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
              <div class="sm:col-span-2"><label class="block text-xs font-bold text-slate-700 mb-1">ลิงก์โลโก้โรงเรียน (URL)</label><input id="set-logo-url" type="url" value="${escapeHtml(s.logoUrl || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
            </div>
            <label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input id="set-prevent-dup" type="checkbox" ${s.preventDuplicateSameDay !== false ? 'checked' : ''} class="w-4 h-4 rounded border-slate-300 text-brand-700" />
              <span>ป้องกันการบันทึกมาสายซ้ำคนเดิมในวันเดียวกัน</span>
            </label>
            <div class="flex justify-end">
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-xs">บันทึกข้อมูลทั่วไป</button>
            </div>
          </form>

          <form onsubmit="saveBottleRule(event)" class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <h3 class="text-sm font-bold text-slate-900">เกณฑ์การคำนวณเครดิตขวด</h3>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">รูปแบบการคำนวณ</label>
              <select id="rule-mode" class="w-full sm:w-80 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white">
                <option value="TIERED_CUMULATIVE" ${rule.mode !== 'PER_INCIDENT' ? 'selected' : ''}>สะสมตามขั้น (เช่น สาย 1=3, สาย 2=5, สาย 3+=10 ขวด)</option>
                <option value="PER_INCIDENT" ${rule.mode === 'PER_INCIDENT' ? 'selected' : ''}>บวกเพิ่มทุกครั้งที่มาสาย</option>
              </select>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div><label class="block text-xs font-bold text-slate-700 mb-1">มาสายครั้งที่ 1 (ขวด)</label><input id="rule-t1" type="number" min="0" required value="${t1}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-bold" /></div>
              <div><label class="block text-xs font-bold text-slate-700 mb-1">มาสายครั้งที่ 2 (ขวด)</label><input id="rule-t2" type="number" min="0" required value="${t2}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-bold" /></div>
              <div><label class="block text-xs font-bold text-slate-700 mb-1">ครั้งที่ 3 ขึ้นไป (ขวด)</label><input id="rule-t3" type="number" min="0" required value="${t3}" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-bold" /></div>
            </div>
            <div class="flex justify-end">
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-xs">บันทึกเกณฑ์เก็บขวด</button>
            </div>
          </form>

          <form onsubmit="saveSharedPassword(event)" class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 class="text-sm font-bold text-slate-900">เปลี่ยนรหัสผ่านกลางสำหรับสภานักเรียน</h3>
            <p class="text-xs text-slate-500">ใช้กับบัญชีสภานักเรียนทุกคนที่ไม่ได้ตั้งรหัสผ่านเฉพาะบุคคล</p>
            <div class="flex flex-col sm:flex-row gap-2.5">
              <input id="set-shared-pw" type="password" required minlength="4" placeholder="กรอกรหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร)" class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">อัปเดตรหัสผ่านกลาง</button>
            </div>
          </form>

          <div class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <h3 class="text-sm font-bold text-slate-900">จัดการปีการศึกษา / ภาคเรียน</h3>
            <div class="flex flex-wrap gap-2">
              ${state.academicYears.map(ay => `
                <button type="button" onclick="switchAcademicYear('${ay.id}')" class="px-3.5 py-2 rounded-xl border text-xs font-bold transition ${ay.id === getCurrentAY().id ? 'bg-brand-700 text-white border-brand-700' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}">
                  ปีการศึกษา ${escapeHtml(ay.displayName)} ${ay.id === getCurrentAY().id ? '(ใช้งานอยู่)' : ''}
                </button>
              `).join('')}
            </div>
            <form onsubmit="addNewAcademicYear(event)" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
              <input id="ay-term" type="text" required placeholder="ภาคเรียน (เช่น 1 หรือ 2)" class="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              <input id="ay-year" type="text" required placeholder="ปี พ.ศ. (เช่น 2570)" class="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              <button type="submit" class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">+ เพิ่มภาคเรียนใหม่</button>
            </form>
          </div>

          <div class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 class="text-sm font-bold text-slate-900">สำรองและกู้คืนข้อมูล (JSON Backup)</h3>
            <div class="flex flex-wrap items-center gap-2.5">
              <button type="button" onclick="backupDatabaseJSON()" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"><i data-lucide="download" class="w-4 h-4"></i> ดาวน์โหลดไฟล์สำรอง (.json)</button>
              <label class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                <i data-lucide="upload" class="w-4 h-4"></i> กู้คืนจากไฟล์สำรอง
                <input type="file" accept=".json,application/json" onchange="restoreDatabaseJSON(this.files[0])" class="sr-only" />
              </label>
            </div>
          </div>
        </div>
      `;
    }

    async function saveGeneralSettings(e) {
      e.preventDefault();
      state.settings.schoolName = document.getElementById('set-school-name').value.trim();
      state.settings.schoolShort = state.settings.schoolName.replace(/^โรงเรียน\s*/, '').trim() || 'คำม่วง';
      state.settings.appName = document.getElementById('set-app-name').value.trim();
      state.settings.appSubtitle = document.getElementById('set-app-sub').value.trim();
      state.settings.logoUrl = document.getElementById('set-logo-url').value.trim() || DEFAULT_LOGO_URL;
      state.settings.preventDuplicateSameDay = document.getElementById('set-prevent-dup').checked;
      applyBranding();
      showToast('บันทึกการตั้งค่าทั่วไปแล้ว');
      await dbPut('settings', state.settings);
      await addAuditLog('UPDATE_SETTINGS', 'SETTINGS', 'main', 'แก้ไขการตั้งค่าทั่วไปของระบบ');
    }

    async function saveBottleRule(e) {
      e.preventDefault();
      const mode = document.getElementById('rule-mode').value;
      const b1 = parseInt(document.getElementById('rule-t1').value, 10) || 0;
      const b2 = parseInt(document.getElementById('rule-t2').value, 10) || 0;
      const b3 = parseInt(document.getElementById('rule-t3').value, 10) || 0;

      state.bottleRules.forEach(r => { r.isActive = false; });
      const newRule = {
        id: uid('rule'),
        version: state.bottleRules.length + 1,
        name: `เกณฑ์เวอร์ชัน ${state.bottleRules.length + 1}`,
        mode,
        tiers: [{ min: 1, max: 1, bottles: b1 }, { min: 2, max: 2, bottles: b2 }, { min: 3, max: null, bottles: b3 }],
        effectiveFrom: getBangkokDateParts().dateStr,
        isActive: true,
        createdAt: getBangkokDateParts().iso
      };
      state.bottleRules.push(newRule);
      showToast('บันทึกเกณฑ์การเก็บขวดใหม่แล้ว');
      await dbPutMany('bottleRules', state.bottleRules);
      await addAuditLog('UPDATE_RULE', 'BOTTLE_RULE', newRule.id, `อัปเดตเกณฑ์ขวด (${b1}/${b2}/${b3} ขวด)`);
    }

    async function saveSharedPassword(e) {
      e.preventDefault();
      const pw = document.getElementById('set-shared-pw').value.trim();
      if (pw.length < 4) return showToast('รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร', 'warning');
      state.settings.defaultCouncilPasswordHash = await hashPassword(pw);
      document.getElementById('set-shared-pw').value = '';
      showToast('เปลี่ยนรหัสผ่านกลางสภานักเรียนเรียบร้อยแล้ว');
      await dbPut('settings', state.settings);
      await addAuditLog('CHANGE_SHARED_PW', 'SETTINGS', 'main', 'เปลี่ยนรหัสผ่านกลางสำหรับสภานักเรียน');
    }

    async function addNewAcademicYear(e) {
      e.preventDefault();
      const term = document.getElementById('ay-term').value.trim();
      const yearLabel = document.getElementById('ay-year').value.trim();
      const displayName = `${term}/${yearLabel}`;
      if (state.academicYears.some(a => a.displayName === displayName)) return showToast(`มีภาคเรียน ${displayName} อยู่แล้ว`, 'warning');
      const newAY = { id: `ay_${yearLabel}_${term}_${Date.now().toString(36)}`, yearLabel, term, displayName, isCurrent: false, status: 'ACTIVE' };
      state.academicYears.push(newAY);
      state.settings.currentAcademicYearId = newAY.id;
      applyBranding();
      renderCurrentPagePreserveScroll();
      showToast(`เพิ่มและสลับไปใช้ปีการศึกษา ${displayName} แล้ว`);
      await dbPut('academicYears', newAY);
      await dbPut('settings', state.settings);
    }

    function backupDatabaseJSON() {
      const payload = {
        exportedAt: getBangkokDateParts().iso,
        data: {
          settings: [state.settings],
          academicYears: state.academicYears,
          classrooms: state.classrooms,
          users: state.users,
          students: state.students,
          lateRecords: state.lateRecords,
          bottleRules: state.bottleRules,
          bottleSubmissions: state.bottleSubmissions,
          bottleRequests: state.bottleRequests,
          auditLogs: state.auditLogs
        }
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `KMCheck_Backup_${getBangkokDateParts().dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('ดาวน์โหลดไฟล์สำรองข้อมูลเรียบร้อยแล้ว');
    }

    async function restoreDatabaseJSON(file) {
      if (!file) return;
      const ok = await showConfirm({ title: 'ยืนยันการกู้คืนข้อมูล', message: 'การกู้คืนจะเขียนทับข้อมูลปัจจุบันทั้งหมด ต้องการดำเนินการต่อหรือไม่?', okText: 'ยืนยันกู้คืน' });
      if (!ok) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          const d = parsed.data || parsed;
          for (const storeName of STORES) {
            if (Array.isArray(d[storeName])) {
              await dbReplaceStore(storeName, d[storeName]);
            }
          }
          await loadLocalDataIntoState();
          applyBranding();
          renderCurrentPagePreserveScroll();
          showToast('กู้คืนข้อมูลจากไฟล์สำรองเรียบร้อยแล้ว');
        } catch (err) {
          showToast('ไฟล์สำรองไม่ถูกต้อง: ' + err.message, 'error');
        }
      };
      reader.readAsText(file);
    }

    /* =====================================================================
       17. PAGE 9: AUDIT LOGS
    ===================================================================== */
    function renderAuditPage(container) {
      const logs = state.auditLogs.slice(0, 150);
      container.innerHTML = `
        <div class="space-y-4">
          <div>
            <h1 class="text-xl font-extrabold text-slate-900">ประวัติการดำเนินงาน (Audit Log)</h1>
            <p class="text-xs text-slate-500">บันทึกกิจกรรมสำคัญในระบบล่าสุด ${logs.length} รายการ</p>
          </div>
          <div class="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            ${logs.length === 0 ? `<div class="p-10 text-center text-xs text-slate-400">ยังไม่มีประวัติการดำเนินงาน</div>` : `
              <div class="divide-y divide-slate-100">
                ${logs.map(log => `
                  <div class="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 hover:bg-slate-50/70">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold font-mono">${escapeHtml(log.actionType)}</span>
                        <span class="text-xs font-bold text-slate-900">${escapeHtml(log.actorName || 'ระบบ')}</span>
                      </div>
                      <div class="text-xs text-slate-600 mt-1">${escapeHtml(log.summary)}</div>
                    </div>
                    <div class="text-[11px] text-slate-400 shrink-0">${formatThaiDateTime(log.createdAt)}</div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      `;
    }
