'use strict';

    /* =====================================================================
       11. PAGE: CLASSROOM MANAGEMENT
    ===================================================================== */
    function renderClassroomsPage(container) {
      const activeRooms = state.classrooms.filter(c => c.isActive !== false).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name, 'th', { numeric: true }));
      const grouped = {};
      activeRooms.forEach(r => { (grouped[r.gradeLevel] = grouped[r.gradeLevel] || []).push(r); });
      const gradeKeys = Object.keys(grouped).sort((a, b) => a.localeCompare(b, 'th', { numeric: true }));

      container.innerHTML = `
        <div class="space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 class="text-xl font-extrabold text-slate-900">ตั้งค่ารายชื่อห้องเรียน</h1>
              <p class="text-xs text-slate-500">กำหนดจำนวนห้องในแต่ละระดับชั้นและกลุ่มย่อย เพื่อใช้ตอนนำเข้ารายชื่อนักเรียนและเช็กมาสาย (${activeRooms.length} ห้อง)</p>
            </div>
            <button onclick="openAddSingleClassroomModal()" class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 self-start sm:self-auto">
              <i data-lucide="plus" class="w-4 h-4"></i><span>เพิ่มห้อง / กลุ่มย่อย</span>
            </button>
          </div>

          <form onsubmit="generateClassroomsBulk(event)" class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><i data-lucide="wand-2" class="w-4 h-4 text-brand-700"></i> สร้างห้องเรียนอัตโนมัติตามระดับชั้น</h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">ระดับชั้น</label>
                <select id="gen-grade" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white">
                  ${['ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'].map(g => `<option value="${g}">${g}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">จำนวนห้อง (เช่น 10 ห้อง)</label>
                <input id="gen-count" type="number" min="1" max="30" value="10" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold" />
              </div>
              <button type="submit" class="py-2.5 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs">สร้างห้องเรียน</button>
            </div>
          </form>

          ${gradeKeys.length === 0 ? `
            <div class="bg-white rounded-3xl p-10 text-center border border-slate-200/80 text-xs text-slate-400">
              ยังไม่ได้ตั้งค่ารายชื่อห้องเรียน เลือกระดับชั้นและจำนวนห้องด้านบนแล้วกด <b>สร้างห้องเรียน</b> ได้เลยครับ
            </div>
          ` : `
            <div class="space-y-4">
              ${gradeKeys.map(g => `
                <div class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
                  <div class="flex items-center justify-between mb-3">
                    <h3 class="text-sm font-extrabold text-slate-900">ระดับชั้น ${escapeHtml(g)} <span class="text-xs font-medium text-slate-400">(${grouped[g].length} ห้อง)</span></h3>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    ${grouped[g].map(r => {
                      const label = r.subgroup ? `${r.name} (${r.subgroup})` : r.name;
                      const stCount = state.students.filter(s => s.status !== 'INACTIVE' && getRoomLabel(s) === label).length;
                      return `
                        <div class="px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-2.5">
                          <div>
                            <div class="text-xs font-extrabold text-slate-800">${escapeHtml(label)}</div>
                            <div class="text-[10px] text-slate-400">${stCount} คน</div>
                          </div>
                          <button onclick="deleteClassroom('${r.id}')" title="ลบห้องนี้" class="w-6 h-6 rounded-lg hover:bg-red-100 text-slate-400 hover:text-red-600 flex items-center justify-center transition">
                            <i data-lucide="x" class="w-3.5 h-3.5"></i>
                          </button>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      `;
    }

    async function generateClassroomsBulk(e) {
      e.preventDefault();
      const grade = document.getElementById('gen-grade').value;
      const count = parseInt(document.getElementById('gen-count').value, 10) || 1;
      const existingNames = new Set(state.classrooms.filter(c => c.isActive !== false).map(c => `${c.name}|${c.subgroup || ''}`));
      const toAdd = [];
      const gradeNum = parseInt(grade.replace(/\D/g, ''), 10) || 0;

      for (let i = 1; i <= count; i++) {
        const name = `${grade}/${i}`;
        if (!existingNames.has(`${name}|`)) {
          toAdd.push({
            id: uid('cls'), gradeLevel: grade, roomNumber: String(i), name, subgroup: '',
            isActive: true, sortOrder: gradeNum * 100 + i
          });
        }
      }
      if (toAdd.length === 0) return showToast(`ห้องเรียนระดับชั้น ${grade}/1 ถึง ${grade}/${count} มีอยู่ครบแล้ว`, 'info');
      state.classrooms.push(...toAdd);
      renderCurrentPagePreserveScroll();
      showToast(`สร้างห้องเรียน ${grade} เรียบร้อย ${toAdd.length} ห้อง`);
      await dbPutMany('classrooms', toAdd);
      await addAuditLog('CREATE_CLASSROOMS', 'CLASSROOM', grade, `สร้างห้องเรียน ${grade} เพิ่ม ${toAdd.length} ห้อง`);
    }

    function openAddSingleClassroomModal() {
      openModal('เพิ่มห้องเรียน / กลุ่มย่อย', `
        <form onsubmit="saveSingleClassroom(event)" class="space-y-3.5">
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-xs font-bold text-slate-700 mb-1">ระดับชั้น *</label><input id="cls-grade" type="text" required placeholder="เช่น ม.3" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
            <div><label class="block text-xs font-bold text-slate-700 mb-1">ชื่อห้องเรียน *</label><input id="cls-name" type="text" required placeholder="เช่น ม.3/1" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          </div>
          <div><label class="block text-xs font-bold text-slate-700 mb-1">กลุ่มย่อย (ไม่บังคับ)</label><input id="cls-sub" type="text" placeholder="เช่น กลุ่ม A หรือ กลุ่ม B" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" /></div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">ยกเลิก</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold">บันทึกห้องเรียน</button>
          </div>
        </form>
      `, 'max-w-md');
    }

    async function saveSingleClassroom(e) {
      e.preventDefault();
      const gradeLevel = document.getElementById('cls-grade').value.trim();
      const name = document.getElementById('cls-name').value.trim();
      const subgroup = document.getElementById('cls-sub').value.trim();
      const roomNumber = name.split('/')[1] || '';
      const obj = { id: uid('cls'), gradeLevel, roomNumber, name, subgroup, isActive: true, sortOrder: 999 };
      state.classrooms.push(obj);
      closeModal();
      renderCurrentPagePreserveScroll();
      showToast(`เพิ่มห้อง ${subgroup ? `${name} (${subgroup})` : name} เรียบร้อยแล้ว`);
      await dbPut('classrooms', obj);
    }

    async function deleteClassroom(clsId) {
      const c = state.classrooms.find(x => x.id === clsId);
      if (!c) return;
      const ok = await showConfirm({ title: 'ลบห้องเรียน', message: `ต้องการลบห้อง "${c.name}${c.subgroup ? ` (${c.subgroup})` : ''}" หรือไม่?`, okText: 'ลบห้อง' });
      if (!ok) return;
      c.isActive = false;
      state.classrooms = state.classrooms.filter(x => x.id !== clsId);
      renderCurrentPagePreserveScroll();
      showToast('ลบห้องเรียนแล้ว');
      await dbPut('classrooms', c);
    }
