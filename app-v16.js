const MANIFEST_URL = 'kitabs-v4.json';
let DATA_URL = 'tahara.json';
let DATA = null;
let IDX = [];

const norm = (s) => (s || '')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0610-\u061A]/g, '')
  .replace(/\u0640/g, '')
  .replace(/[إأآٱا]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ؤ/g, 'و')
  .replace(/ئ/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const $ = (s) => document.querySelector(s);

function refLine(e) {
  const parts = [`فيض القدير: ج${e.vol} ص${e.page}، <a class="num" href="#n${e.n}" data-goto-n="${e.n}">رقم ${e.n}</a>`, `ط. المكتبة التجارية الكبرى`];
  if (e.takhrij) parts.push(`تخريج المصنف: ${e.takhrij}`);
  if (e.musnad) parts.push(`المسند: ${e.musnad}`);
  return parts.map(p => `<span>${p}</span>`).join('');
}

function hukmCore(e) {
  const k = e.hukm_kind || '';
  if (!e.hukm) return `<p class="hukm none">لم يُستخرج له حكم بعد</p>`;
  if (k === 'lughawi') {
    return `<p class="hukm quoted"><span class="hl">نقل لغوي — ليس حكمًا على الحديث</span> ${e.hukm}</p>`;
  }
  if (k === 'unclear') {
    return `<p class="hukm quoted"><span class="hl">حكم منقول لا يُنسب للمناوي</span> ${e.hukm}</p>`;
  }
  if (k === 'quoted:المطبوع' && e.hukm.indexOf('لم يحكم عليه المصنف') === 0) {
    return `<p class="hukm none">لم يحكم عليه المصنف في الجامع الصغير</p>`;
  }
  if (k === 'quoted:المطبوع') {
    return `<p class="hukm quoted"><span class="hl">المطبوع</span> ${e.hukm}</p>`;
  }
  if (k === 'quoted:السيوطي (رمز المصنف)') {
    return `<p class="hukm"><span class="hl">حكم السيوطي في الجامع الصغير</span> ${e.hukm}</p>`;
  }
  if (k.indexOf('quoted:') === 0) {
    const who = k.slice(7);
    return `<p class="hukm quoted"><span class="hl">نقلًا عن ${who} — وليس حكمًا للمناوي</span> ${e.hukm}</p>`;
  }
  return `<p class="hukm"><span class="hl">ما ذكره المناوي في حاله</span> ${e.hukm}</p>`;
}

function manawiHTML(e) {
  if (!e.manawi) return '';
  const t = e.manawi;
  let who = '';
  const m = t.slice(0, 40).match(/^\s*قال\s+(المناوي|الهيثمي|الترمذي|ابن حجر|الذهبي|العراقي|المنذري|ابن الجوزي|الحاكم)/);
  if (m) who = m[1];
  const hl = who ? (who === 'المناوي' ? 'ما ذكره المناوي في حال الحديث' : `نقلًا عن ${who}`) : 'ما ذُكر في حال الحديث';
  return `<p class="hukm quoted"><span class="hl">${hl}</span> ${t}</p>`;
}


/* ---------- شرح الصنعاني (تحميل عند الطلب) ---------- */
const MUNAAWI = new Map();
const SAN_CHUNK = new Map();
const SAN_CACHE = new Map();
const SAN_CH = 500;
async function sananiFor(n) {
  if (SAN_CACHE.has(n)) return SAN_CACHE.get(n);
  const c = Math.ceil(n / SAN_CH);
  if (!SAN_CHUNK.has(c)) {
    try {
      const r = await fetch(`sanani-${c}.json?v=13`);
      SAN_CHUNK.set(c, r.ok ? await r.json() : {});
    } catch (e) { SAN_CHUNK.set(c, {}); }
  }
  const d = SAN_CHUNK.get(c)[String(n)] || null;
  SAN_CACHE.set(n, d);
  return d;
}
/* ---------- الكوكب المنير للعلقمي (تحميل عند الطلب) ---------- */
const KOKAB = new Map();
const KOK_CHUNK = new Map();
async function kokabFor(n) {
  if (KOKAB.has(n)) return KOKAB.get(n);
  const c = Math.ceil(n / 500);
  if (!KOK_CHUNK.has(c)) {
    try {
      const r = await fetch(`kokab-${c}.json?v=1`);
      KOK_CHUNK.set(c, r.ok ? await r.json() : {});
    } catch (e) { KOK_CHUNK.set(c, {}); }
  }
  const d = KOK_CHUNK.get(c)[String(n)] || null;
  KOKAB.set(n, d);
  return d;
}
/* المداخل ذات المفتاح الموضعي (رقم + «ب»): تُعرض بعد مضيفها في ترتيب المناوي الأصلي */
async function compositesFor(recs) {
  const out = new Map();
  const chunks = new Set(recs.map(r => Math.ceil(Number(r.n) / SAN_CH)));
  for (const c of chunks) {
    if (!SAN_CHUNK.has(c)) {
      try {
        const r = await fetch(`sanani-${c}.json?v=13`);
        SAN_CHUNK.set(c, r.ok ? await r.json() : {});
      } catch (e) { SAN_CHUNK.set(c, {}); }
    }
    const d = SAN_CHUNK.get(c) || {};
    for (const k of Object.keys(d)) {
      if (k.slice(-1) === '\u0628') out.set(k.slice(0, -1), d[k]);
    }
  }
  return out;
}
function compositeEntryHTML(key, e) {
  return `<article class="aslentry" id="n${key}">
    <p class="matn">${e.matn || ''}</p>
    <div class="cpanel" style="margin-top:8px">
      <p class="src">التنوير شرح الجامع الصغير للصنعاني — رقم ${e.tn} — ج${e.vol} ص${e.page}</p>
      ${e.gap_note ? `<p class="snote">${e.gap_note}</p>` : ''}
      <div class="cbody">${e.sharh || ''}</div>
    </div>
    <div class="ref"><span>التنوير رقم ${e.tn} — ج${e.vol} ص${e.page} — دار السلام</span></div>
  </article>`;
}
function commentaryHTML(e, sanani) {
  MUNAAWI.set(e.n, e.sharh || '');
  const has = !!sanani;
  return `<div class="ctabs" data-n="${e.n}" data-mvol="${e.vol}" data-mpage="${e.page}"
        data-svol="${has ? sanani.vol : ''}" data-spage="${has ? sanani.page : ''}">
      <button class="ctab on" data-panel="m">شرح المناوي</button>
      <button class="ctab" data-panel="s">شرح الصنعاني</button>
      <button class="ctab" data-panel="k">الكوكب المنير</button>
    </div>
    <div class="cpanel">
      <p class="src">فيض القدير للمناوي — ج${e.vol} ص${e.page}</p>
      <div class="cbody">${e.sharh || '<span class="small">اضغط الحديث لعرض شرح المناوي</span>'}</div>
    </div>`;
}

function hukmHTML(e) {
  var html = hukmCore(e);
  var st = e.hukm_status || '';
  if (e.hukm && st.indexOf('محتاج نظر') >= 0) {
    html += '<p style="display:inline-block;margin:2px 0 6px;padding:2px 10px;border-radius:999px;background:#fde2e1;color:#8a1c1c;border:1px solid #f3b4b1;font-size:12.5px;font-family:inherit;font-weight:600">مُراجَع — لكن الرمز محتاج نظر: مش محسوم</p>';
  } else if (e.hukm && st === 'غير مُراجَع') {
    html += '<p style="display:inline-block;margin:2px 0 6px;padding:2px 10px;border-radius:999px;background:#fff3cd;color:#7a5b00;font-size:12.5px;font-family:inherit">حكم غير مُراجَع — لم يُقابل على المطبوع</p>';
  } else if (e.hukm && st.indexOf('مُراجَع') === 0) {
    html += '<p style="display:inline-block;margin:2px 0 6px;padding:2px 10px;border-radius:999px;background:#e8f3ec;color:#1f5f4a;font-size:12.5px;font-family:inherit">حكم مُراجَع على المطبوع</p>';
  }
  return html;
}

function entryHTML(e) {
  return `<article class="entry" id="${e.id}">
    ${hukmHTML(e)}${manawiHTML(e)}
    <p class="matn">${e.matn || ''}</p>
    ${e.takhrij ? `<p class="takh"><span class="hl">التخريج</span> ${e.takhrij}</p>` : ''}
    ${commentaryHTML(e, null)}
    <div class="ref">${refLine(e)}</div>
  </article>`;
}

function buildIndex() {
  IDX = [];
  for (const s of DATA.sections) {
    for (const b of s.babs) {
      for (const e of b.entries) {
        IDX.push({ e, bab: b, sec: s, hay: norm(e.matn + ' ' + e.sharh) });
      }
    }
  }
  for (const a of DATA.appendices) {
    for (const e of a.entries) {
      IDX.push({ e, bab: { id: a.id, title: a.title }, sec: { title: a.title }, hay: norm(e.matn + ' ' + (e.sharh || '')) });
    }
  }
}

function renderTOC() {
  const parts = [];
  for (const s of DATA.sections) {
    parts.push(`<h2>${s.title}</h2><div class="grp">`);
    for (const b of s.babs) {
      parts.push(`<a href="#${b.id}" data-goto="${b.id}">${b.title} <span class="c">(${b.entries.length})</span></a>`);
    }
    parts.push('</div>');
  }
  parts.push('<h2>ملاحق</h2><div class="grp">');
  for (const a of DATA.appendices) {
    parts.push(`<a href="#${a.id}" data-goto="${a.id}">${a.title} <span class="c">(${a.entries.length})</span></a>`);
  }
  parts.push('</div>');
  $('#toc').innerHTML = parts.join('');
}

function showBab(id) {
  const all = [];
  for (const s of DATA.sections) for (const b of s.babs) all.push({ s, b });
  for (const a of DATA.appendices) all.push({ s: { title: 'ملاحق' }, b: { id: a.id, title: a.title, entries: a.entries, note: a.note } });
  const hit = all.find(x => x.b.id === id);
  if (!hit) return false;
  const { s, b } = hit;
  $('#home').hidden = true;
  $('#results').hidden = true;
  $('#content').hidden = false;
  $('#content').innerHTML =
    `<div class="sec-title">${s.title}</div>
     <div class="bab-title">${b.title}</div>
     ${b.note ? `<p class="lead">${b.note}</p>` : ''}
     ${b.entries.map(entryHTML).join('')}`;
  window.scrollTo(0, 0);
  return true;
}

function search(q) {
  const nq = norm(q);
  if (!nq) { $('#results').hidden = true; $('#content').hidden = true; $('#home').hidden = false; return; }
  const words = nq.split(' ').filter(Boolean);
  const hits = [];
  for (const it of IDX) {
    let ok = true;
    for (const w of words) { if (!it.hay.includes(w)) { ok = false; break; } }
    if (ok) hits.push(it);
  }
  $('#home').hidden = true;
  $('#content').hidden = true;
  $('#results').hidden = false;
  const head = `<p class="res-count">${hits.length} نتيجة</p>`;
  const body = hits.slice(0, 300).map(it => {
    const e = it.e;
    const matn = e.matn || '';
    const src = e.sharh || matn;
    const p = norm(src).indexOf(words[0]);
    const snippet = p >= 0 ? src.slice(Math.max(0, p - 60), p + 260) : src.slice(0, 200);
    return `<article class="entry" id="r-${e.id}">
      <div class="ref" style="border:0;padding:0;margin:0 0 4px"><span>${it.sec.title} ← ${it.bab.title}</span></div>
      ${hukmHTML(e)}${manawiHTML(e)}
      <p class="matn">${matn.slice(0, 200)}</p>
      ${e.takhrij ? `<p class="takh"><span class="hl">التخريج</span> ${e.takhrij}</p>` : ''}
      ${snippet ? `<p class="sharh">…${snippet}…</p>` : ''}
      <div class="ref"><a href="#${e.id}" data-goto="${it.bab.id}">اذهب إلى الباب</a>${refLine(e)}</div>
    </article>`;
  }).join('');
  $('#results').innerHTML = head + body + (hits.length > 300 ? '<p class="res-count">تُعرض أول 300 نتيجة، ضيّق البحث.</p>' : '');
  window.scrollTo(0, 0);
}


/* ---------- ترتيب المناوي الأصلي ---------- */
const ASL = { index: null, where: null, cache: new Map(), failed: new Set() };

async function aslIndex() {
  if (!ASL.index) ASL.index = await (await fetch('asl-index-v1.json',{cache:'no-cache'})).json();
  return ASL.index;
}
async function aslWhere() {
  if (!ASL.where) ASL.where = await (await fetch('asl-where-v1.json',{cache:'no-cache'})).json();
  return ASL.where;
}
async function aslVol(v) {
  if (!ASL.cache.has(v)) {
    let recs = null;
    try {
      const r = await fetch(`asl-idx-vol${v}.json`,{cache:'no-cache'});
      if (r.ok) recs = await r.json();
    } catch (e) { recs = null; }
    /* لا رجوع صامت إلى البيانات الخام: عرض رمز قديم على أنه مراجَع أسوأ من عدم العرض */
    if (!recs) { ASL.failed.add(v); recs = []; }
    ASL.cache.set(v, recs);
  }
  return ASL.cache.get(v);
}

/* شرح المناوي يُحمَّل عند فتح الحديث فقط (ملف لكل جزء) */
const ASL_SHARH = new Map();
async function sharhFor(n, v) {
  if (MUNAAWI.get(n)) return MUNAAWI.get(n);
  if (!ASL_SHARH.has(v)) {
    try {
      const r = await fetch(`asl-sharh-vol${v}.json`,{cache:'no-cache'});
      ASL_SHARH.set(v, r.ok ? await r.json() : {});
    } catch (e) { ASL_SHARH.set(v, {}); }
  }
  const s = ASL_SHARH.get(v)[String(n)] || '';
  MUNAAWI.set(n, s);
  return s;
}

function setTab(which) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active',
    (which === 'asl' && t.id === 'tab-asl') || (which === 'fiqh' && t.id === 'tab-fiqh')));
}

async function showAslList() {
  setTab('asl');
  const idx = await aslIndex();
  $('#home').hidden = true; $('#results').hidden = true; $('#content').hidden = false;
  $('#content').innerHTML = `<div class="sec-title">ترتيب المناوي الأصلي</div>
    <p class="lead">الكتاب كما طُبع: ستة أجزاء، كل حديث في موضعه. اختر جزءًا، أو ابحث برقم الحديث.</p>` +
    idx.map(v => `<button class="volbtn" data-vol="${v.vol}">الجزء ${v.vol}
      <small> — من الحديث ${v.n0} إلى ${v.n1} (${v.count} حديثًا، ص ${v.pages[0]}–${v.pages[1]})</small></button>`).join('');
  window.scrollTo(0, 0);
}

function aslEntryHTML(r) {
  const bab = r.bab
    ? `<a class="bablink" href="#${r.bab.id}" data-goto="${r.bab.id}">بابه في ترتيب الفقه: ${r.bab.title}</a>`
    : `<span class="bablink" style="background:#fafafa;color:#8a8a8a">ليس داخل كتاب الطهارة المرتَّب بعد</span>`;
  return `<article class="aslentry" id="n${r.n}">
    ${hukmHTML(r)}${manawiHTML(r)}
    <p class="matn">${r.matn || ''}</p>
    ${r.takhrij ? `<p class="takh"><span class="hl">التخريج</span> ${r.takhrij}</p>` : ''}
    ${commentaryHTML(r, null)}
    <div class="ref"><span>رقم ${r.n} — ج${r.vol} ص${r.page} — ط. المكتبة التجارية الكبرى</span></div>
    ${bab}
  </article>`;
}

const ASL_PAGE = 50;
let ASL_VIEW = null;
function appendAslChunk() {
  if (!ASL_VIEW) return;
  const wrap = document.getElementById('asl-list');
  if (!wrap) return;
  const recs = ASL_VIEW.recs, comps = ASL_VIEW.comps;
  const end = Math.min(ASL_VIEW.i + ASL_PAGE, recs.length);
  let h = '';
  for (let k = ASL_VIEW.i; k < end; k++) {
    const r = recs[k];
    h += aslEntryHTML(r) + (comps.has(String(r.n)) ? compositeEntryHTML(String(r.n) + '\u0628', comps.get(String(r.n))) : '');
  }
  wrap.insertAdjacentHTML('beforeend', h);
  ASL_VIEW.i = end;
  const more = document.getElementById('asl-more');
  if (more) more.textContent = end >= recs.length ? '— انتهى الجزء —' : `جارٍ تحميل بقية الأحاديث (${end}/${recs.length})…`;
}
async function showAslVol(v, focusN) {
  setTab('asl');
  const recs = await aslVol(v);
  if (ASL.failed.has(v) || !recs.length) {
    $('#home').hidden = true; $('#results').hidden = true; $('#content').hidden = false;
    $('#content').innerHTML = `<div class="sec-title">الجزء ${v}</div>` +
      `<p class="hukm none" style="font-size:1rem">تعذّر تحميل بيانات هذا الجزء المراجَعة، والأحكام مش محدَّثة — فمش بنعرض الأحاديث هنا لحد ما يتحمّل. حدّث الصفحة أو جرّب تاني.</p>`;
    window.scrollTo(0, 0);
    return;
  }
  const comps = await compositesFor(recs);
  ASL_VIEW = { recs: recs, comps: comps, i: 0, vol: v };
  $('#home').hidden = true; $('#results').hidden = true; $('#content').hidden = false;
  $('#content').innerHTML = `<div class="sec-title">الجزء ${v}</div>` +
    `<p class="lead">${recs.length} حديثًا — تُعرض خمسون في المرة، وتزيد كلما نزلت.</p>` +
    `<div id="asl-list"></div><div id="asl-more" class="small"></div>`;
  let start = 0;
  if (focusN) {
    const k = recs.findIndex(function (r) { return String(r.n) === String(focusN); });
    if (k >= 0) start = Math.floor(k / ASL_PAGE) * ASL_PAGE;
  }
  ASL_VIEW.i = start;
  appendAslChunk();
  const more = document.getElementById('asl-more');
  if (more && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) appendAslChunk();
    }, { rootMargin: '700px' });
    io.observe(more);
  }
  if (focusN) {
    const el = document.getElementById('n' + focusN);
    if (el) { el.scrollIntoView({ block: 'start' }); el.style.background = '#fffbe9'; }
  } else window.scrollTo(0, 0);
}

async function openByNumber(n) {
  const where = await aslWhere();
  const v = where[String(n)];
  if (!v) { showAslList(); return false; }
  await showAslVol(v, n);
  history.replaceState(null, '', '#n' + n);
  return true;
}


document.body.addEventListener('click', async (ev) => {
  const art = ev.target.closest('article.aslentry');
  if (art && !ev.target.closest('.ctab') && !ev.target.closest('a')) {
    const tabs = art.querySelector('.ctabs');
    const body = art.querySelector('.cpanel .cbody');
    if (tabs && body && !MUNAAWI.get(Number(tabs.dataset.n))) {
      body.textContent = 'جارٍ تحميل الشرح…';
      body.textContent = (await sharhFor(Number(tabs.dataset.n), tabs.dataset.mvol)) || 'الشرح غير متاح لهذا الحديث.';
    }
  }
});

document.body.addEventListener('click', async (ev) => {
  const b = ev.target.closest('.ctab');
  if (!b) return;
  const tabs = b.closest('.ctabs');
  const panel = tabs.parentElement.querySelector('.cpanel');
  const src = panel.querySelector('.src');
  const body = panel.querySelector('.cbody');
  tabs.querySelectorAll('.ctab').forEach(x => x.classList.toggle('on', x === b));
  const n = Number(tabs.dataset.n);
  if (b.dataset.panel === 'm') {
    src.textContent = `فيض القدير للمناوي — ج${tabs.dataset.mvol} ص${tabs.dataset.mpage}`;
    const _on = panel.querySelector('.snote'); if (_on) _on.remove();
    if (MUNAAWI.get(n)) { body.textContent = MUNAAWI.get(n); return; }
    body.textContent = 'جارٍ تحميل الشرح…';
    const txt = await sharhFor(n, tabs.dataset.mvol);
    body.textContent = txt || 'الشرح غير متاح لهذا الحديث.';
    return;
  }
  if (b.dataset.panel === 'k') {
    body.textContent = 'جارٍ تحميل الكوكب المنير…';
    const kb = await kokabFor(n);
    if (!kb) {
      src.textContent = 'الكوكب المنير للعلقمي';
      body.textContent = 'لا يوجد نص محقَّق لهذا الحديث في الكوكب المنير.';
      return;
    }
    src.textContent = `الكوكب المنير للعلقمي — ورقة ${kb.f || '—'}${kb.fe === false ? ' (تقريبية)' : ''}`;
    body.textContent = kb.t || '';
    return;
  }
  body.textContent = 'جارٍ تحميل شرح الصنعاني…';
  const sn = await sananiFor(n);
  if (!sn) {
    src.textContent = 'شرح الصنعاني';
    body.textContent = 'لا يوجد شرح الصنعاني لهذا الحديث في النسخة المرقّمة.';
    return;
  }
  src.textContent = `التنوير شرح الجامع الصغير للصنعاني — رقم ${sn.tn} — ج${sn.vol} ص${sn.page}`;
  body.textContent = sn.sharh || '';
  let nt = panel.querySelector('.snote');
  if (sn.gap_note) {
    if (!nt) { nt = document.createElement('p'); nt.className = 'snote'; body.before(nt); }
    nt.textContent = sn.gap_note;
  } else if (nt) { nt.remove(); }
});

async function boot() {
  try {
    const m = await (await fetch(MANIFEST_URL,{cache:'no-cache'})).json();
    if (Array.isArray(m) && m.length && m[0].file) DATA_URL = m[0].file;
  } catch (e) { /* single-kitab fallback */ }
  const res = await fetch(DATA_URL,{cache:'no-cache'});
  DATA = await res.json();
  buildIndex();
  renderTOC();
  const nPlaced = DATA.sections.reduce((a, s) => a + s.babs.reduce((x, b) => x + b.entries.length, 0), 0);
  const nAppx = DATA.appendices.reduce((a, x) => a + x.entries.length, 0);
  $('#lead').textContent = DATA.method || '';
  $('#stats').innerHTML =
    `<div class="stat"><b>${DATA.sections.length}</b> أقسام</div>
     <div class="stat"><b>${DATA.sections.reduce((a, s) => a + s.babs.length, 0)}</b> بابًا</div>
     <div class="stat"><b>${nPlaced}</b> حديثًا</div>
     <div class="stat"><b>${nAppx}</b> في الملاحق</div>`;
  $('#foot-note').textContent = DATA.source || '';

  document.body.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-goto]');
    if (a) {
      ev.preventDefault();
      const id = a.getAttribute('data-goto');
      if (showBab(id)) { $('#toc').hidden = true; history.replaceState(null, '', '#' + id); }
    }
  });
  $('#btn-toc').onclick = () => { $('#toc').hidden = !$('#toc').hidden; };
  $('#btn-start').onclick = () => { $('#toc').hidden = false; };
  $('#btn-print').onclick = () => window.print();
  let t;
  $('#q').addEventListener('input', (e) => {
    $('#btn-clear').hidden = !e.target.value;
    clearTimeout(t);
    t = setTimeout(() => search(e.target.value), 180);
  });
  $('#btn-clear').onclick = () => { $('#q').value = ''; $('#btn-clear').hidden = true; search(''); };
  $('#tab-fiqh').onclick = () => { location.hash = ''; $('#results').hidden = true; $('#content').hidden = true; $('#home').hidden = false; setTab('fiqh'); };
  $('#tab-asl').onclick = () => { showAslList(); history.replaceState(null, '', '#asl'); };
  window.addEventListener('hashchange', route);
  document.body.addEventListener('click', (ev) => {
    const vb = ev.target.closest('[data-vol]');
    if (vb) { showAslVol(vb.getAttribute('data-vol')); history.replaceState(null, '', '#asl-' + vb.getAttribute('data-vol')); }
    const nl = ev.target.closest('[data-goto-n]');
    if (nl) { ev.preventDefault(); openByNumber(nl.getAttribute('data-goto-n')); }
  });
  route();

  function route() {
    const h = location.hash.replace('#', '');
    if (!h) { setTab('fiqh'); $('#home').hidden = false; $('#content').hidden = true; $('#results').hidden = true; return; }
    if (h === 'asl') { showAslList(); return; }
    if (h.startsWith('asl-')) { showAslVol(h.slice(4)); return; }
    if (/^n\d+$/.test(h)) { openByNumber(h.slice(1)); return; }
    setTab('fiqh');
    if (!showBab(h)) { $('#home').hidden = false; }
  }
}
boot();


