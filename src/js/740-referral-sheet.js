/* ===== 0.9.3.212 · «Лист обстежень»: квадратики для галочок, найчастіші обстеження лікаря =====
   Пункти — лише з «Плану обстеження» програми (і те, що лікар додав сам). Частота рахується з планів збережених
   пацієнтів за 90 днів. Це не форма МОЗ. Вибраний список — localStorage, ключ po.reflist. */
const RF_FMT = {a6:{t:'А6 — чотири на аркуші', n:4, max:22, blank:2}, a5:{t:'А5 — два на аркуші', n:2, max:40, blank:4}};
/* скільки рядків займе пункт: на аркуші в один рядок вміщається близько 55 знаків; довгий свій пункт рахується за кілька */
const rfLines = (list, dates) => list.reduce((n, t)=>n + Math.max(1, Math.ceil((t.length + (dates[t] ? 13 : 0)) / 55)), 0);
const rfAll = () => F('dx.plan').opts.map(o=>g(O(o).t));
function rfCount(){
  const n = {}, f = F('dx.plan'), since = Date.now() - 90 * 864e5;
  Object.values(loadStore()).forEach(p=>{
    if (!p || !p.snap || (p.updated && p.updated < since)) return;
    const c = p.snap.c || {};
    f.chips.forEach((ch, i)=>{ if (ch.id && c[ch.id] && c[ch.id].p){ const t = g(O(f.opts[i]).t); n[t] = (n[t] || 0) + 1; } });
  });
  return n;
}
/* найчастіші спершу; чого ще не призначали — у порядку програми */
function rfTop(max){
  const n = rfCount(), all = rfAll();
  return all.map((t, i)=>({t, i, n:n[t] || 0})).sort((a, b)=>b.n - a.n || a.i - b.i).slice(0, max).map(x=>x.t);
}
const rfCurrent = () => { const f = F('dx.plan'); return f.chips.map((c, i)=>c.getAttribute('aria-pressed') === 'true' ? g(O(f.opts[i]).t) : '').filter(Boolean); };
function rfSaved(){ try{ const a = JSON.parse(localStorage.getItem('po.reflist') || 'null'); return Array.isArray(a) ? a.filter(x=>typeof x === 'string').map(x=>x.slice(0, 120)).slice(0, 60) : null; }catch(e){ return null; } }
function rfSave(list){ try{ localStorage.setItem('po.reflist', JSON.stringify(list)); }catch(e){} }
function rfSheet(list, fmt, patient, when, dates){
  const F_ = RF_FMT[fmt], marked = patient ? new Set(rfCurrent()) : new Set();
  const all = patient ? [...list, ...[...marked].filter(t=>!list.includes(t))] : list;
  const line = (label, v) => h('div', {class:'rf-line'}, label + ' ', h('span', {class:'rf-fill'}, v || ''));
  const one = () => h('div', {class:'rf-card'},
    h('div', {class:'rf-org'}, mv('zoz') || ''),
    h('b', {class:'rf-title'}, 'Лист обстежень'),
    line('Пацієнт', patient ? mv('pib') : ''),
    h('div', {class:'rf-two'}, line('Виписано', patient ? fmtD(todayISO()) : ''), line('Лікар', mv('doc'))),
    h('div', {class:'rf-when'}, line('Обстеження на', when ? fmtD(when) : '')),
    h('ul', {class:'rf-list'}, ...all.map(t=>h('li', {}, h('span', {class:'rf-box'}, marked.has(t) || (dates && dates[t]) ? '✓' : ''), h('span', {}, t, dates && dates[t] ? h('b', {class:'rf-date'}, ' — ' + fmtD(dates[t])) : null)))),
    ...Array.from({length:F_.blank}, ()=>h('div', {class:'rf-line rf-empty'}, h('span', {class:'rf-box'}), h('span', {class:'rf-fill'}))));
  return h('div', {class:'refl refl-' + fmt}, ...Array.from({length:F_.n}, one));
}
function rfPrint(list, fmt, patient, when, dates){
  const P = document.getElementById('print'); P.innerHTML = ''; P.append(rfSheet(list, fmt, patient, when, dates));
  window.print();
}
function rfOpen(){
  const old = document.getElementById('rfDlg'); if (old) old.remove();
  const sel = new Set(rfSaved() || rfTop(RF_FMT.a6.max));
  const dates = {};   // окремі дати — лише для цього друку, не запам’ятовуються
  const box = h('div', {class:'rf-pick'}), cnt = h('p', {class:'chips-hint', 'data-rf':'count'});
  const fmt = h('select', {'aria-label':'Формат'}, ...Object.entries(RF_FMT).map(([k, v])=>h('option', {value:k}, v.t)));
  const pat = h('input', {type:'checkbox'}); pat.checked = !!mv('pib');
  const when = h('input', {type:'date', 'data-rf':'when'});   // дата лише для цього друку, не запам’ятовується
  const own = h('input', {type:'text', maxlength:'120', placeholder:'Свій пункт', 'aria-label':'Свій пункт'});
  const count = () => { cnt.textContent = `Обрано ${sel.size} з ${RF_FMT[fmt.value].max} можливих.`; };
  const draw = () => {
    const freq = rfCount(), items = [...new Set([...rfTop(999), ...sel])];
    box.innerHTML = '';
    items.forEach(t=>{ const c = h('input', {type:'checkbox'}); c.checked = sel.has(t);
      const d = h('input', {type:'date', class:'rf-own-date', title:'Окрема дата для цього обстеження', 'aria-label':'Дата: ' + t});
      d.value = dates[t] || ''; d.hidden = !c.checked;
      d.addEventListener('change', ()=>{ d.value ? dates[t] = d.value : delete dates[t]; });
      c.addEventListener('change', ()=>{ c.checked ? sel.add(t) : sel.delete(t); d.hidden = !c.checked; rfSave([...sel]); count(); });
      box.append(h('div', {class:'rf-row'}, h('label', {class:'rf-opt'}, c, ' ' + t + (freq[t] ? ` (${freq[t]})` : '')), d)); });
    count();
  };
  fmt.addEventListener('change', count);
  const addOwn = () => { const t = own.value.trim(); if (!t) return; sel.add(t); rfSave([...sel]); own.value = ''; draw(); };
  own.addEventListener('keydown', e=>{ if (e.key === 'Enter'){ e.preventDefault(); addOwn(); } });
  const dlg = h('div', {id:'rfDlg', class:'navsheet packsheet', role:'dialog', 'aria-modal':'true', 'aria-label':'Лист обстежень'},
    h('div', {class:'nvbox'},
      h('div', {class:'nshead'}, h('b', {}, 'Лист обстежень із галочками'), h('button', {type:'button', class:'btn', onclick:()=>dlg.remove()}, 'Закрити')),
      h('p', {class:'chips-hint'}, 'Спершу ті, що ви призначаєте найчастіше (у дужках — скільки пацієнтів за 90 днів). Вибір запам’ятовується. Праворуч можна вказати окрему дату для обстеження — біля нього стане галочка.'),
      box, h('div', {class:'rf-add'}, own, h('button', {type:'button', class:'btn', onclick:addOwn}, 'Додати')),
      h('label', {class:'rf-opt'}, pat, ' Вписати поточного пацієнта і відмітити його план обстеження'),
      h('label', {class:'rf-opt'}, 'На коли обстеження (можна не вказувати) ', when),
      cnt,
      h('div', {class:'acts2'}, fmt,
        h('button', {type:'button', class:'btn primary', 'data-rf':'print', onclick:()=>{
          const list = [...new Set([...rfTop(999), ...sel])].filter(t=>sel.has(t));
          const extra = pat.checked ? rfCurrent().filter(t=>!sel.has(t)) : [], max = RF_FMT[fmt.value].max;
          if (!list.length && !extra.length){ toast('Оберіть хоча б одне обстеження'); return; }
          if (rfLines([...list, ...extra], dates) > max){ toast(`На такий формат вміщається ${max} рядків — зніміть зайві, скоротіть довгі пункти або оберіть А5`, 5000); return; }
          dlg.remove(); rfPrint(list, fmt.value, pat.checked, when.value, dates); }}, 'Друкувати'),
        h('button', {type:'button', class:'more', onclick:()=>{ sel.clear(); rfTop(RF_FMT[fmt.value].max).forEach(t=>sel.add(t)); rfSave([...sel]); draw(); }}, 'Зібрати за частотою заново'))));
  dlg.addEventListener('keydown', e=>{ if (e.key === 'Escape') dlg.remove(); });
  document.body.append(dlg); draw();
}
/* вхід: бічна панель «Інструменти», пошук Ctrl+K, аркуш дій на телефоні */
function rfNav(){
  const box = document.getElementById('tabs'); if (!box) return;
  const gr = [...box.querySelectorAll('.tgrp')].find(x=>{ const l = x.querySelector('.tgl'); return l && l.textContent === 'Інструменти'; });
  let b = document.getElementById('tab_refl');
  if (!gr){ if (b) b.remove(); return; }
  if (!b) b = h('button', {type:'button', class:'tab-act', role:'tab', 'aria-selected':'false', id:'tab_refl', 'data-ic':'☑', title:'Обстеження з квадратиками для галочок', onclick:()=>rfOpen()}, '☑ Лист обстежень');
  if (b.parentElement !== gr){ const lab = gr.querySelector('.tgl'); if (lab) lab.after(b); else gr.prepend(b); }
}
{ const x0 = layoutTabs; layoutTabs = function(){ const r = x0.apply(this, arguments); try{ rfNav(); }catch(e){} return r; }; }
try{ rfNav(); }catch(e){}
{ const x0 = searchItems; searchItems = function(){ const L = x0.apply(this, arguments);
  L.push({k:'Дія', t:'Лист обстежень із галочками', s:'направлення обстеження галочки друк', go:()=>rfOpen()}); return L; }; }
{ const x0 = openActs; openActs = function(){ const r = x0.apply(this, arguments);
  try{ const sh = document.querySelector('.actsheet'), list = sh && sh.querySelectorAll('.as-list')[0];
    if (list && !list.querySelector('.as-refl')) list.append(h('button', {type:'button', class:'btn as-refl', onclick:()=>{ sh.remove(); document.body.style.overflow = ''; rfOpen(); }}, '☑ Лист обстежень'));
  }catch(e){}
  return r; }; }
