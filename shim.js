    /* กันจอขาว: storage ถูกบล็อก / lucide โหลดไม่ขึ้น / แสดง error แทนหน้าว่าง */
    ['localStorage', 'sessionStorage'].forEach(function (n) {
      try { window[n].getItem('x'); }
      catch (e) {
        var mem = {};
        Object.defineProperty(window, n, { configurable: true, value: {
          getItem: function (k) { return (k in mem) ? mem[k] : null; },
          setItem: function (k, v) { mem[k] = String(v); },
          removeItem: function (k) { delete mem[k]; },
          clear: function () { mem = {}; }
        }});
      }
    });
    window.lucide = window.lucide || { createIcons: function () {} };
    window.addEventListener('error', function (e) {
      setTimeout(function () {
        var lv = document.getElementById('login-view'), as = document.getElementById('app-shell');
        var visible = (lv && !lv.classList.contains('hidden')) || (as && !as.classList.contains('hidden'));
        if (!visible && document.body) {
          var d = document.createElement('div');
          d.style.cssText = 'padding:24px;font-family:sans-serif';
          d.innerHTML = '<h3>เกิดข้อผิดพลาด</h3><pre style="white-space:pre-wrap;color:#b91c1c"></pre><button onclick="sessionStorage.clear();location.reload()">รีเซ็ตและโหลดใหม่</button>';
          d.querySelector('pre').textContent = String(e.message);
          document.body.appendChild(d);
        }
      }, 300);
    });
    /* fetch พร้อม timeout 12 วินาที */
    window.fetchTimeout = function (url, opts) {
      var ctrl = new AbortController();
      var t = setTimeout(function () { ctrl.abort(); }, 12000);
      return fetch(url, Object.assign({}, opts, { signal: ctrl.signal })).finally(function () { clearTimeout(t); });
    };
  
