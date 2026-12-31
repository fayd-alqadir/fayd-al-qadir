/* مفتاح الرموز — نافذة تشرح رموز التخريج */
(function () {
  'use strict';
  var ROWS = '<tr><td class="sym">خ</td><td>البخاري</td></tr><tr><td class="sym">م</td><td>مسلم</td></tr><tr><td class="sym">ق</td><td>متفق عليه — رواه البخاري ومسلم</td></tr><tr><td class="sym">د</td><td>أبو داود</td></tr><tr><td class="sym">ت</td><td>الترمذي</td></tr><tr><td class="sym">ن</td><td>النسائي</td></tr><tr><td class="sym">هـ</td><td>ابن ماجه</td></tr><tr><td class="sym">حم</td><td>أحمد بن حنبل</td></tr><tr><td class="sym">ك</td><td>الحاكم</td></tr><tr><td class="sym">طب</td><td>الطبراني</td></tr><tr><td class="sym">طس</td><td>الطبراني — المعجم الأوسط</td></tr><tr><td class="sym">عد</td><td>ابن عدي</td></tr><tr><td class="sym">هب</td><td>البيهقي</td></tr><tr><td class="sym">قط</td><td>الدارقطني</td></tr><tr><td class="sym">حل</td><td>الحلية لأبي نعيم</td></tr><tr><td class="sym">خط</td><td>الخطيب البغدادي</td></tr><tr><td class="sym">صح</td><td>صحيح</td></tr><tr><td class="sym">ح</td><td>حسن</td></tr><tr><td class="sym">ض</td><td>ضعيف</td></tr>';
  function build() {
    if (document.getElementById('btn-symbols')) return;
    var css = document.createElement('style');
    css.textContent = '#btn-symbols{min-width:34px;height:34px;border-radius:8px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.4);color:#fff;font-family:inherit;font-size:15px;padding:0 8px;cursor:pointer}' +
      '#btn-symbols:active{background:rgba(255,255,255,.3)}' +
      '.sym-modal{position:fixed;inset:0;background:rgba(20,20,20,.55);display:flex;align-items:center;justify-content:center;z-index:200;padding:16px}' +
      '.sym-modal[hidden]{display:none}' +
      '.sym-box{background:#fff;color:#1a1a1a;border-radius:14px;max-width:520px;width:100%;max-height:82vh;overflow:auto;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);font-family:inherit}' +
      '.sym-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e3ddd0;padding-bottom:8px;margin-bottom:10px}' +
      '.sym-head h2{margin:0;font-size:18px;color:#1f5f4a}' +
      '.sym-close{background:#f2f0ea;border:0;border-radius:8px;width:32px;height:32px;font-size:16px;cursor:pointer;color:#333}' +
      '.sym-table{width:100%;border-collapse:collapse;font-size:15px}' +
      '.sym-table td{border-bottom:1px solid #eee;padding:6px 4px;vertical-align:top}' +
      '.sym-table td.sym{width:70px;font-weight:700;color:#1f5f4a;white-space:nowrap}' +
      '.sym-note{font-size:13px;color:#555;margin:10px 0 0;line-height:1.7}';
    document.head.appendChild(css);
    var btn = document.createElement('button');
    btn.id = 'btn-symbols'; btn.className = 'icon'; btn.type = 'button';
    btn.setAttribute('aria-label', 'مفتاح الرموز'); btn.title = 'مفتاح الرموز';
    btn.textContent = '؟';
    var print = document.getElementById('btn-print');
    var bar = document.querySelector('header .bar') || document.querySelector('header');
    if (bar) { if (print) bar.insertBefore(btn, print); else bar.appendChild(btn); }
    var modal = document.createElement('div');
    modal.className = 'sym-modal'; modal.id = 'sym-modal'; modal.hidden = true;
    modal.innerHTML = '<div class="sym-box" role="dialog" aria-modal="true" aria-label="مفتاح الرموز">' +
      '<div class="sym-head"><h2>مفتاح الرموز</h2><button class="sym-close" id="sym-close" aria-label="إغلاق">✕</button></div>' +
      '<p class="sym-note">الرموز المستعملة في تخريج المناوي في «فيض القدير».</p>' +
      '<table class="sym-table">' + ROWS + '</table>' +
      '<p class="sym-note"><b>ق</b> = متفق عليه، أي رواه البخاري ومسلم، وليست رمزًا للقرآن.</p></div>';
    document.body.appendChild(modal);
    function open() { modal.hidden = false; }
    function close() { modal.hidden = true; }
    btn.addEventListener('click', open);
    document.getElementById('sym-close').addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    var foot = document.querySelector('.foot');
    if (foot) {
      var fl = document.createElement('button');
      fl.type = 'button'; fl.textContent = 'مفتاح الرموز';
      fl.style.cssText = 'margin-top:6px;color:#1f5f4a;text-decoration:underline;background:none;border:0;font-family:inherit;font-size:14px;cursor:pointer';
      fl.addEventListener('click', open);
      foot.appendChild(fl);
    }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', build); } else { build(); }
})();
