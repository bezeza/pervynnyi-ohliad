/* ===== 0.9.3.217 · «Мої бланки»: власні бланки з полями (до 8) =====
   Опис бланка — localStorage po.myblanks (і папка даних). Тексти пацієнта — приховане поле #cb_vals (JSON), тож
   зберігаються з ним. У кожного поля своє дерево фраз; працюють пропуски «#» і варіанти «[а /// б]». */
const CB_MAX = 30, CB_FIELDS = 8;
const CB_BASE = ['Скарги', 'Анамнез хвороби', 'Анамнез життя', 'Об’єктивний статус', 'Діагноз', 'Рекомендації'];
const cbStr = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
function cbList(){
  try{ const a = JSON.parse(localStorage.getItem('po.myblanks') || '[]');
    return (Array.isArray(a) ? a : []).filter(b=>b && /^[a-z0-9]{1,20}$/.test(b.id) && Array.isArray(b.fields)).slice(0, CB_MAX)
      .map(b=>({id:b.id, name:cbStr(b.name, 80) || 'Бланк', fields:b.fields.filter(f=>f && /^f[1-8]$/.test(f.id) && typeof f.label === 'string').slice(0, CB_FIELDS).map(f=>({id:f.id, label:f.label.slice(0, 60)}))}));
  }catch(e){ return []; }
}
function cbStore(a){ try{ localStorage.setItem('po.myblanks', JSON.stringify(a)); if (typeof fsSchedule === 'function') fsSchedule(false); return true; }catch(e){ toast('Не вдалося зберегти бланк: сховище переповнене', 5000); return false; } }
const cbInput = () => document.getElementById('cb_vals');
function cbVals(){ try{ const o = JSON.parse(cbInput().value || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }catch(e){ return {}; } }
function cbSetVal(blank, field, text){
  if (typeof lkAt === 'function' && lkAt(PID)){ toast('Запис заблоковано — бланк не зберігається', 3500); return; }
  const o = cbVals(), b = o[blank] && typeof o[blank] === 'object' ? o[blank] : {};
  if (text) b[field] = text; else delete b[field];
  if (Object.keys(b).length) o[blank] = b; else delete o[blank];
  cbInput().value = Object.keys(o).length ? JSON.stringify(o) : ''; autosave();
}
{ const x0 = lexFieldTitle; lexFieldTitle = function(key){
  if (!key.startsWith('cb.')) return x0.apply(this, arguments);
  const [, id, fid] = key.split('.'), b = cbList().find(x=>x.id === id), f = b && b.fields.find(x=>x.id === fid);
  return b && f ? b.name + ' — ' + f.label : 'Мій бланк';
}; }
const cbClose = () => { const d = document.getElementById('cbDlg'); if (d) d.remove(); if (lexKey && lexKey.startsWith('cb.')) lexClose(); };
function cbShell(title, ...body){
  const old = document.getElementById('cbDlg'); if (old) old.remove();
  const dlg = h('div', {id:'cbDlg', class:'navsheet packsheet', role:'dialog', 'aria-label':title},
    h('div', {class:'nvbox'}, h('div', {class:'nshead'}, h('b', {}, title), h('button', {type:'button', class:'btn', 'data-cb':'close', onclick:cbClose}, 'Закрити')), ...body));
  dlg.addEventListener('keydown', e=>{ if (e.key === 'Escape') cbClose(); });
  document.body.append(dlg); return dlg;
}
/* список бланків */
function cbOpen(){
  const L = cbList();
  cbShell('Мої бланки',
    L.length ? h('div', {class:'cb-list'}, ...L.map(b=>h('div', {class:'cb-item'},
      h('button', {type:'button', class:'btn cb-name', 'data-cb':'fill', onclick:()=>cbFill(b.id)}, b.name),
      h('button', {type:'button', class:'more', 'data-cb':'edit', onclick:()=>cbEdit(b.id)}, 'Налаштувати'))))
    : h('p', {class:'chips-hint'}, 'Бланків ще немає. Створіть свій: назва й до восьми полів.'),
    h('div', {class:'acts2'}, h('button', {type:'button', class:'btn primary', 'data-cb':'new', onclick:()=>cbEdit(null)}, '＋ Новий бланк')));
}
/* конструктор: назва й поля. Номер рядка — незмінний ідентифікатор поля, тож перейменування не губить фрази й тексти */
function cbEdit(id){
  const L = cbList(), b = L.find(x=>x.id === id);
  if (!b && L.length >= CB_MAX){ toast('Більше ' + CB_MAX + ' бланків не створити'); return; }
  const name = h('input', {type:'text', maxlength:'80', placeholder:'Наприклад: Консультація пульмонолога', 'aria-label':'Назва бланка', 'data-cb':'title'});
  name.value = b ? b.name : '';
  const rows = Array.from({length:CB_FIELDS}, (_, i)=>{
    const e = h('input', {type:'text', maxlength:'60', 'aria-label':'Поле ' + (i + 1), 'data-cb':'label'});
    const f = b && b.fields.find(x=>x.id === 'f' + (i + 1)); e.value = b ? (f ? f.label : '') : (CB_BASE[i] || ''); return e; });
  const save = () => {
    const nm = name.value.trim(), fields = rows.map((e, i)=>({id:'f' + (i + 1), label:e.value.trim()})).filter(f=>f.label);
    if (!nm){ toast('Введіть назву бланка'); name.focus(); return; }
    if (!fields.length){ toast('Потрібне хоча б одне поле'); return; }
    const all = cbList(), rec = {id:b ? b.id : 'b' + Date.now().toString(36), name:nm, fields};
    const i = all.findIndex(x=>x.id === rec.id); if (i < 0) all.push(rec); else all[i] = rec;
    if (cbStore(all)) cbFill(rec.id);
  };
  const del = b ? h('button', {type:'button', class:'more', 'data-cb':'del', onclick:()=>{ if (!del.dataset.arm){ del.dataset.arm = '1'; del.textContent = 'Точно видалити бланк?'; setTimeout(()=>{ delete del.dataset.arm; del.textContent = 'Видалити бланк'; }, 3000); return; } cbStore(cbList().filter(x=>x.id !== b.id)); cbOpen(); }}, 'Видалити бланк') : null;
  cbShell(b ? 'Налаштувати бланк' : 'Новий бланк',
    h('label', {class:'cb-field'}, 'Назва бланка', name),
    h('p', {class:'chips-hint'}, 'Поля бланка (до восьми). Порожні рядки не враховуються.'),
    ...rows,
    h('div', {class:'acts2'}, h('button', {type:'button', class:'btn primary', 'data-cb':'save', onclick:save}, 'Зберегти бланк'), h('button', {type:'button', class:'btn', onclick:cbOpen}, 'Скасувати'), del));
  name.focus();
}
/* заповнення для поточного пацієнта */
let cbArm = 0;
function cbFill(id){
  const b = cbList().find(x=>x.id === id); if (!b){ cbOpen(); return; }
  const vals = cbVals()[b.id] || {};
  const areas = b.fields.map(f=>{
    const e = h('textarea', {rows:'3', 'data-cb':f.id, 'aria-label':f.label});
    e.value = cbStr(vals[f.id], 20000); e.readOnly = !!(typeof lkAt === 'function' && lkAt(PID)); e.dataset.lexKey = 'cb.' + b.id + '.' + f.id;
    const put = () => cbSetVal(b.id, f.id, e.value);
    e.addEventListener('input', put); e.addEventListener('change', put);
    return {f, e};
  });
  const print = () => {
    const filled = areas.filter(a=>a.e.value.trim());
    if (!filled.length){ toast('Бланк порожній'); return; }
    if (filled.some(a=>LEX_GAP.test(a.e.value)) && Date.now() > cbArm){ cbArm = Date.now() + 8000; toast('Лишились незаповнені «#» або варіанти «[… /// …]». Заповніть їх або натисніть «Друкувати» ще раз.', 6000); return; }
    const nodes = [...filled.map(a=>h('div', {class:'cb-print'}, h('h3', {}, a.f.label), h('div', {class:'cb-text'}, g(a.e.value.trim())))),
      h('p', {class:'cb-sign'}, 'Лікар: ' + (mv('doc') || '________________') + '    Підпис: ____________')];
    cbClose(); printNode(b.name, nodes);
  };
  cbShell(b.name,
    patientName() || PID ? null : h('p', {class:'chips-hint'}, 'Спершу впишіть ПІБ пацієнта — без нього текст не збережеться.'),
    areas.some(a=>a.e.readOnly) ? h('p', {class:'chips-hint'}, '🔒 Запис заблоковано: бланк можна лише переглянути й надрукувати.') : null,
    ...areas.map(a=>h('div', {class:'cb-field'}, h('b', {}, a.f.label), a.e,
      h('button', {type:'button', class:'more lex-btn', 'data-cb':'phr', onclick:()=>{ if (a.e.readOnly){ toast('Запис заблоковано'); return; } lexLast = a.e; a.e.focus(); const key = a.e.dataset.lexKey;
        if (!document.getElementById('lexPanel')) lexOpen(key); else { lexKey = key; lexSel = null; if (lexRedraw) lexRedraw(); } }}, '≡ Фрази'))),
    h('div', {class:'acts2'}, h('button', {type:'button', class:'btn primary', 'data-cb':'print', onclick:print}, 'Друкувати'), h('button', {type:'button', class:'btn', onclick:cbOpen}, 'До списку бланків')));
}
/* значення пацієнта й входи */
{ const t = TABS.find(x=>x.id === 'dx'); if (t && t.panel) t.panel.append(h('input', {type:'hidden', id:'cb_vals', value:''})); }
{ const x0 = clearAll; clearAll = function(){ const e = cbInput(); if (e) e.value = ''; return x0.apply(this, arguments); }; }
{ const x0 = restore; restore = function(){ const d = document.getElementById('cbDlg'); if (d) cbClose(); return x0.apply(this, arguments); }; }
function cbNav(){
  const box = document.getElementById('tabs'); if (!box) return;
  const gr = [...box.querySelectorAll('.tgrp')].find(x=>{ const l = x.querySelector('.tgl'); return l && l.textContent === 'Інструменти'; });
  let b = document.getElementById('tab_cb');
  if (!gr){ if (b) b.remove(); return; }
  if (!b) b = h('button', {type:'button', class:'tab-act', role:'tab', 'aria-selected':'false', id:'tab_cb', 'data-ic':'📝', title:'Власні бланки: свої поля, друк', onclick:()=>cbOpen()}, '📝 Мої бланки');
  if (b.parentElement !== gr){ const lab = gr.querySelector('.tgl'); if (lab) lab.after(b); else gr.prepend(b); }
}
{ const x0 = layoutTabs; layoutTabs = function(){ const r = x0.apply(this, arguments); try{ cbNav(); }catch(e){} return r; }; }
try{ cbNav(); }catch(e){}
{ const x0 = searchItems; searchItems = function(){ const L = x0.apply(this, arguments);
  L.push({k:'Дія', t:'Мої бланки', s:'конструктор бланків консультація свій бланк', go:()=>cbOpen()});
  cbList().forEach(b=>L.push({k:'Бланк', t:b.name, s:'мій бланк', go:()=>cbFill(b.id)})); return L; }; }
{ const x0 = openActs; openActs = function(){ const r = x0.apply(this, arguments);
  try{ const sh = document.querySelector('.actsheet'), list = sh && sh.querySelectorAll('.as-list')[0];
    if (list && !list.querySelector('.as-cb')) list.append(h('button', {type:'button', class:'btn as-cb', onclick:()=>{ sh.remove(); document.body.style.overflow = ''; cbOpen(); }}, '📝 Мої бланки'));
  }catch(e){}
  return r; }; }
