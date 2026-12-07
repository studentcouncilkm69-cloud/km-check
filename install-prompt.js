'use strict';

/* =====================================================================
   INSTALL PROMPT: ปุ่มติดตั้งแอปลงหน้าจอโฮม (iPhone / iPad / Android / คอมพิวเตอร์)
===================================================================== */
(function () {
  var DISMISS_KEY = 'km_install_dismissed_at';
  var DISMISS_DAYS = 7;
  var deferredPrompt = null;

  function isStandalone() {
    return window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function recentlyDismissed() {
    try {
      var t = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return t && (Date.now() - t) < DISMISS_DAYS * 86400000;
    } catch (e) { return false; }
  }
  function logoSrc() {
    try { return (state && state.settings && state.settings.logoUrl) || DEFAULT_LOGO_URL; }
    catch (e) { return DEFAULT_LOGO_URL; }
  }
  function esc(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* manifest แบบสร้างตอนรัน เพื่อใช้โลโก้ตัวเดียวกับระบบ */
  function injectManifest() {
    try {
      if (document.getElementById('km-manifest')) return;
      var abs = function (u) { try { return new URL(u, location.href).href; } catch (e) { return u; } };
      var icon = abs(logoSrc());
      var manifest = {
        name: 'KM Check — ระบบบันทึกการมาสาย',
        short_name: 'KM Check',
        start_url: location.origin + location.pathname,
        scope: location.origin + location.pathname.replace(/[^/]*$/, ''),
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#b91c1c',
        lang: 'th',
        icons: [
          { src: icon, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: icon, sizes: '512x512', type: 'image/png', purpose: 'any' }
        ]
      };
      var link = document.createElement('link');
      link.id = 'km-manifest';
      link.rel = 'manifest';
      link.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
      document.head.appendChild(link);
    } catch (e) {}
  }

  function removeBanner() {
    var el = document.getElementById('install-banner');
    if (el) el.remove();
  }

  function dismissBanner() {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
    removeBanner();
  }

  function renderBanner(mode) {
    removeBanner();
    var ios = mode === 'ios';
    var sub = ios
      ? 'แตะปุ่มแชร์ของ Safari แล้วเลือก \u201Cเพิ่มลงในหน้าจอโฮม\u201D'
      : 'ติดตั้งลงหน้าจอโฮมเพื่อเปิดใช้งานได้รวดเร็วเหมือนแอป';
    var el = document.createElement('div');
    el.id = 'install-banner';
    el.style.cssText = 'position:fixed;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:95;display:flex;justify-content:center;padding:0 12px;pointer-events:none;';
    el.innerHTML =
      '<div style="pointer-events:auto;display:flex;align-items:center;gap:12px;max-width:520px;width:100%;background:#fff;border:1px solid #e2e8f0;border-radius:26px;box-shadow:0 12px 36px rgba(15,23,42,.18);padding:12px 14px;">' +
        '<img id="install-logo" src="' + esc(logoSrc()) + '" alt="โลโก้โรงเรียน" style="width:48px;height:48px;object-fit:contain;flex-shrink:0;" onerror="this.style.display=\'none\'" />' +
        '<div style="min-width:0;flex:1;">' +
          '<div style="font-size:15px;font-weight:800;color:#0f172a;line-height:1.3;">ติดตั้งแอป KM Check</div>' +
          '<div style="font-size:12px;color:#64748b;line-height:1.35;margin-top:2px;">' + sub + '</div>' +
        '</div>' +
        (ios ? '' : '<button id="install-do" type="button" style="flex-shrink:0;padding:9px 16px;border-radius:14px;background:#b91c1c;color:#fff;font-weight:800;font-size:13px;border:0;">ติดตั้ง</button>') +
        '<button id="install-close" type="button" style="flex-shrink:0;padding:9px 16px;border-radius:14px;background:#f1f5f9;color:#334155;font-weight:700;font-size:13px;border:0;">ปิด</button>' +
      '</div>';
    document.body.appendChild(el);
    document.getElementById('install-close').onclick = dismissBanner;
    var doBtn = document.getElementById('install-do');
    if (doBtn) {
      doBtn.onclick = function () {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () { deferredPrompt = null; removeBanner(); });
      };
    }
  }

  /* force = true เมื่อผู้ใช้กดปุ่ม "ติดตั้งแอป" เอง (ไม่สนว่าเคยกดปิดไว้) */
  window.showInstallPrompt = function (force) {
    if (isStandalone()) { if (force && typeof showToast === 'function') showToast('ติดตั้งแอปบนเครื่องนี้แล้ว', 'info'); return; }
    if (!force && recentlyDismissed()) return;
    if (new URLSearchParams(location.search).get('mode') === 'bottle-qr') return;
    if (deferredPrompt) renderBanner('prompt');
    else if (isIOS()) renderBanner('ios');
    else if (force && typeof showToast === 'function') showToast('เบราว์เซอร์นี้ยังไม่รองรับปุ่มติดตั้ง ลองใช้เมนูของเบราว์เซอร์ > ติดตั้งแอป / เพิ่มลงหน้าจอโฮม', 'info');
  };

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    setTimeout(function () { window.showInstallPrompt(false); }, 1200);
  });
  window.addEventListener('appinstalled', function () { deferredPrompt = null; removeBanner(); });

  window.addEventListener('load', function () {
    injectManifest();
    if (isIOS()) setTimeout(function () { window.showInstallPrompt(false); }, 2000);
  });
})();
