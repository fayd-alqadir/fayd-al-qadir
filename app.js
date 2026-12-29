const MANIFEST_URL = 'kitabs.json';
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
  const parts = [`فيض القدير: ج${e.vol} ص${e.page}، رقم ${e.n}`];
  if (e.takhrij) parts.push(`تخريج المصنف: ${e.takhrij}`);
  if (e.musnad) parts.push(`المسند: ${e.musnad}`);
  return parts.map(p => `<span>${p}</span>`).join('');
}

function hukmHTML(e) {
  return e.hukm
    ? `<p class="hukm"><span class="hl">ما ذكره المناوي في حاله</span> ${e.hukm}</p>`
    : `<p class="hukm none">لم يحكم عليه المناوي</p>`;
}

function entryHTML(e) {
  return `<article class="entry" id="${e.id}">
    <p class="matn">${e.matn || ''}</p>
    ${hukmHTML(e)}
    <p class="sharh">${e.sharh || ''}</p>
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
      <p class="matn">${matn.slice(0, 200)}</p>
      ${hukmHTML(e)}
      ${snippet ? `<p class="sharh">…${snippet}…</p>` : ''}
      <div class="ref"><a href="#${e.id}" data-goto="${it.bab.id}">اذهب إلى الباب</a>${refLine(e)}</div>
    </article>`;
  }).join('');
  $('#results').innerHTML = head + body + (hits.length > 300 ? '<p class="res-count">تُعرض أول 300 نتيجة، ضيّق البحث.</p>' : '');
  window.scrollTo(0, 0);
}

async function boot() {
  try {
    const m = await (await fetch(MANIFEST_URL)).json();
    if (Array.isArray(m) && m.length && m[0].file) DATA_URL = m[0].file;
  } catch (e) { /* single-kitab fallback */ }
  const res = await fetch(DATA_URL);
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
  const h = location.hash.replace('#', '');
  if (h) showBab(h);
}
boot();
