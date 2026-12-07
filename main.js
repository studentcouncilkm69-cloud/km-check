'use strict';

    /* =====================================================================
       19. BOOTSTRAP & INITIALIZATION
    ===================================================================== */
    document.addEventListener('click', (e) => {
      const dd = document.getElementById('login-user-dropdown');
      const search = document.getElementById('login-user-search');
      if (dd && !dd.classList.contains('hidden') && !dd.contains(e.target) && e.target !== search && !e.target.closest('button[onclick="toggleLoginUserDropdown()"]')) {
        dd.classList.add('hidden');
      }
    });

    async function bootstrap() {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('mode') === 'bottle-qr') {
          await initStudentQRPortal();
          return;
        }

        try { await loadLocalDataIntoState(); } catch (e) { console.error('local load error:', e); }
        try { applyBranding(); } catch (e) { console.error(e); }

        const savedUid = sessionStorage.getItem('kmcheck_session_uid');
        const restoredUser = savedUid ? state.users.find(u => u.id === savedUid && u.isActive !== false) : null;
        if (restoredUser) {
          state.currentUser = restoredUser;
          enterApp();
        } else {
          document.getElementById('login-view').classList.remove('hidden');
          document.getElementById('app-shell').classList.add('hidden');
          refreshIcons();
        }

        // ซิงก์ข้อมูลล่าสุดจาก Google Sheets เบื้องหลัง
        if (getGasApiUrl()) {
          const changed = await loadAllData(false);
          applyBranding();
          if (state.currentUser) {
            const fresh = state.users.find(u => u.id === state.currentUser.id && u.isActive !== false);
            if (fresh) { state.currentUser = fresh; updateUserChrome(); }
            if (changed) renderCurrentPagePreserveScroll();
          } else {
            const freshSaved = savedUid ? state.users.find(u => u.id === savedUid && u.isActive !== false) : null;
            if (freshSaved) {
              state.currentUser = freshSaved;
              enterApp();
            }
          }
          startAutoSyncLoop();
        }
        scrollToTopNow();
      } catch (err) {
        console.error('Bootstrap error:', err);
        document.getElementById('login-view').classList.remove('hidden');
        document.getElementById('app-shell').classList.add('hidden');
        showToast('เกิดข้อผิดพลาดในการเริ่มต้นระบบ: ' + err.message, 'error');
      }
    }

    /* ---- ครู/ผู้บริหาร: ดูอย่างเดียว บล็อกฟังก์ชันที่แก้ไขข้อมูล ---- */
    ['openStudentFormModal','saveStudentForm','deactivateStudent','openImportStudentsModal','commitStudentImport',
     'openBulkStudentsModal','bulkAssignRoomToStudents','bulkDeleteStudents','saveSingleLateCheckin','handleLateAndBottleNow',
     'voidLateRecord','openBottleSubmitModal','saveBottleSubmission','voidBottleSubmission','approveBottleRequest',
     'rejectBottleRequest','approveAllBottleRequests','saveSingleClassroom','deleteClassroom','generateClassroomsBulk',
     'saveInspectorForm','deleteInspector','saveImportedInspectors','saveGeneralSettings','saveBottleRule','saveSharedPassword',
     'addNewAcademicYear','restoreDatabaseJSON'].forEach(function (name) {
      try {
        var orig = window[name];
        if (typeof orig !== 'function') return;
        window[name] = function () {
          if (isViewer()) { showToast('สิทธิ์ครู / ผู้บริหารดูข้อมูลได้อย่างเดียว', 'warning'); return; }
          return orig.apply(this, arguments);
        };
      } catch (e) {}
    });

    window.addEventListener('DOMContentLoaded', bootstrap);
