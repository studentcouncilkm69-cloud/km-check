'use strict';

    /* =====================================================================
       1. CONSTANTS, TIMEZONE (Asia/Bangkok) & UTILITIES
    ===================================================================== */
    const DEFAULT_LOGO_URL = EMBEDDED_LOGO_DATA_URL || 'https://i.postimg.cc/wBN5btrp/rong-re-yn-kham-wng.png';
    const DB_NAME = 'KMCheckDB_v5';
    const DB_VERSION = 1;

    const THAI_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const THAI_MONTHS_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    const THAI_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
    const THAI_DAYS_FULL = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];

    function getBangkokDateParts(date = new Date()) {
      const fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      });
      const parts = Object.fromEntries(fmt.formatToParts(date).map(p => [p.type, p.value]));
      return {
        dateStr: `${parts.year}-${parts.month}-${parts.day}`,
        timeStr: `${parts.hour}:${parts.minute}`,
        iso: `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}+07:00`
      };
    }

    function formatThaiDate(dateStr, includeDay = false) {
      if (!dateStr) return '-';
      const [y, m, d] = String(dateStr).split('-').map(Number);
      if (!y || !m || !d) return dateStr;
      const dt = new Date(y, m - 1, d);
      const thaiYear = y + 543;
      return includeDay
        ? `${THAI_DAYS_FULL[dt.getDay()]}ที่ ${d} ${THAI_MONTHS_FULL[m - 1]} ${thaiYear}`
        : `${d} ${THAI_MONTHS_SHORT[m - 1]} ${thaiYear}`;
    }

    function formatThaiDateTime(isoStr) {
      if (!isoStr) return '-';
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return isoStr;
      const p = getBangkokDateParts(d);
      return `${formatThaiDate(p.dateStr)} ${p.timeStr} น.`;
    }

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function uid(prefix = 'id') {
      return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    }

    async function hashPassword(pw) {
      try {
        const enc = new TextEncoder().encode('kmcheck_salt_' + pw);
        const buf = await crypto.subtle.digest('SHA-256', enc);
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch {
        let h = 0;
        const s = 'kmcheck_salt_' + pw;
        for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
        return 'fb_' + Math.abs(h).toString(16);
      }
    }

    function renderAvatarHTML(user, sizeClass = 'w-9 h-9') {
      const name = user?.fullName || 'U';
      const initials = name.replace(/^(นาย|นางสาว|นาง|เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.|น\.ส\.)\s*/, '').slice(0, 2);
      if (user?.avatarUrl) {
        return `<img src="${escapeHtml(user.avatarUrl)}" alt="${escapeHtml(name)}" class="${sizeClass} rounded-full object-cover" onerror="this.outerHTML='<div class=\\'${sizeClass} rounded-full bg-brand-100 text-brand-800 font-bold text-xs flex items-center justify-center\\'>${escapeHtml(initials)}</div>'" />`;
      }
      return `<div class="${sizeClass} rounded-full bg-brand-100 text-brand-800 font-bold text-xs flex items-center justify-center">${escapeHtml(initials)}</div>`;
    }

    function refreshIcons() {
      try { if (window.lucide) window.lucide.createIcons(); } catch (e) {}
    }

    function parseCSVText(text) {
      const clean = text.replace(/^\uFEFF/, '');
      const rows = [];
      let row = [], cell = '', inQuotes = false;
      for (let i = 0; i < clean.length; i++) {
        const ch = clean[i], next = clean[i + 1];
        if (inQuotes) {
          if (ch === '"' && next === '"') { cell += '"'; i++; }
          else if (ch === '"') inQuotes = false;
          else cell += ch;
        } else {
          if (ch === '"') inQuotes = true;
          else if (ch === ',' || ch === '\t') { row.push(cell.trim()); cell = ''; }
          else if (ch === '\r' && next === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; i++; }
          else if (ch === '\n' || ch === '\r') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
          else cell += ch;
        }
      }
      if (cell.length > 0 || row.length > 0) { row.push(cell.trim()); rows.push(row); }
      return rows.filter(r => r.some(c => c !== ''));
    }

    function splitThaiFullName(raw) {
      let s = String(raw || '').trim().replace(/\s+/g, ' ');
      let prefix = '';
      const prefixes = ['เด็กชาย', 'เด็กหญิง', 'นางสาว', 'ด.ช.', 'ด.ญ.', 'น.ส.', 'นาย', 'นาง'];
      for (const p of prefixes) {
        if (s.startsWith(p)) {
          prefix = p;
          s = s.slice(p.length).trim();
          break;
        }
      }
      const parts = s.split(' ');
      const firstName = parts[0] || '';
      const lastName = parts.slice(1).join(' ') || '';
      return { prefix, firstName, lastName };
    }

    function readSpreadsheetFile(file) {
      return new Promise((resolve, reject) => {
        const isCSV = file.name.toLowerCase().endsWith('.csv') || file.type.includes('csv') || file.type.includes('text');
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ได้'));
        if (isCSV) {
          reader.onload = (e) => {
            try { resolve(parseCSVText(e.target.result)); }
            catch (err) { reject(err); }
          };
          reader.readAsText(file, 'UTF-8');
        } else {
          reader.onload = (e) => {
            try {
              if (!window.XLSX) throw new Error('ไม่พบไลบรารีอ่านไฟล์ Excel');
              const wb = XLSX.read(e.target.result, { type: 'array' });
              const sheet = wb.Sheets[wb.SheetNames[0]];
              const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
              resolve(rows.map(r => r.map(c => String(c ?? '').trim())).filter(r => r.some(c => c !== '')));
            } catch (err) { reject(err); }
          };
          reader.readAsArrayBuffer(file);
        }
      });
    }
