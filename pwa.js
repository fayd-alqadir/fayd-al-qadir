/* فيض القدير — تثبيت التطبيق + زر المشاركة */
(function () {
  'use strict';

  // تسجيل الـservice worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' })
        .then(function (reg) { reg.update().catch(function () {}); })
        .catch(function () {});
    });
  }
(function () {
  'use strict';

  // تسجيل الـservice worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' })
        .then(function (reg) { reg.update().catch(function () {}); })
        .catch(function () {});
    });
  }

  var installBtn = document.getElementById('btn-install');
  var deferred = null;
  var standalone = window.matchMedia('(display-mode: standalone)').matches ||
                   window.navigator.standalone === true;

  function showInstall() { if (installBtn) installBtn.hidden = false; }
  function hideInstall() { if (installBtn) installBtn.hidden = true; }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    showInstall();
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    hideInstall();
    toast('تم تثبيت التطبيق');
  });

  if (installBtn) {
    if (standalone) hideInstall();
    installBtn.addEventListener('click', async function () {
      if (!deferred) { toast('التثبيت من قائمة المتصفح: ⋮ ← إضافة إلى الشاشة الرئيسية'); return; }
      deferred.prompt();
      var res = await deferred.userChoice.catch(function () { return { outcome: 'dismissed' }; });
      deferred = null;
      if (res && res.outcome === 'accepted') hideInstall();
    });
  }

  // زر المشاركة
  var shareBtn = document.getElementById('btn-share');
  var SHARE = {
    title: 'فيض القدير — شرح الجامع الصغير',
    text: 'فيض القدير مرتبًا على أبواب الفقه، مع شرح الصنعاني وحكم السيوطي',
    url: location.origin + location.pathname
  };

  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  async function copyLink() {
    var link = SHARE.url;
    try {
      await navigator.clipboard.writeText(link);
      toast('اتنسخ اللينك');
      return;
    } catch (_) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = link;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      toast(ok ? 'اتنسخ اللينك' : link);
    } catch (_) {
      toast(link);
    }
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', async function () {
      if (navigator.share) {
        try {
          await navigator.share(SHARE);
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      copyLink();
    });
  }

  /* مفتاح الرموز: يُحمَّل من ملف مستقل */
  var sc = document.createElement('script');
  sc.src = 'symbols.js?v=1';
  sc.async = true;
  document.body.appendChild(sc);
})();
