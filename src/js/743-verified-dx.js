/* ===== 0.9.3.215 · «Лист уточнених діагнозів» пацієнта =====
   Дата встановлення й зняття, код МКХ-10, формулювання, «вперше» чи «раніше відомий», лікар. Зберігається з пацієнтом
   (приховане поле #dx_vlist, як дати плану) — тож потрапляє в копії й папку даних. Заповнює лише лікар: програма
   пропонує поточний діагноз, але сама нічого не додає. */
const VDX_MAX = 50, VDX_KEYS = ['d','x','mkh','t','kind','doc'];
const VDX_KIND = ['', 'вперше', 'раніше відомий'];
const vdxInput = () => document.getElementById('dx_vlist');
function vdxGet(){
  try{ const a = JSON.parse(vdxInput().value || '[]');
    return Array.isArray(a) ? a.filter(r=>r && typeof r === 'object').slice(0, VDX_MAX).map(r=>Object.fromEntries(VDX_KEYS.map(k=>[k, typeof r[k] === 'string' ? r[k].slice(0, k === 't' ? 500 : 80) : '']))) : [];
  }catch(e){ return []; }
}
function vdxSet(a){ const e = vdxInput(); if (!e) return; e.value = a.length ? JSON.stringify(a.slice(0, VDX_MAX)) : ''; autosave(); }
function vdxFromForm(){ return {d:todayISO(), x:'', mkh:F('dx.mkh').el.value.trim(), t:g(F('dx.osn').el.value).trim(), kind:'', doc:mv('doc') || ''}; }
function vdxTable(rows){
  const head = ['№', 'Встановлено', 'Знято', 'Код МКХ-10', 'Діагноз', 'Вперше чи раніше', 'Лікар'];
  const all = [...rows, ...Array.from({length:Math.max(0, 10 - rows.length)}, ()=>({}))];
  return h('table', {class:'vdx-print'},
    h('thead', {}, h('tr', {}, ...head.map(x=>h('th', {}, x)))),
    h('tbody', {}, ...all.map((r, i)=>h('tr', {}, ...[String(i + 1), r.d ? fmtD(r.d) : '', r.x ? fmtD(r.x) : '', r.mkh || '', r.t || '', r.kind || '', r.doc || ''].map(x=>h('td', {}, x))))));
}
function vdxOpen(){
  const old = document.getElementById('vdxDlg'); if (old) old.remove();
  const rows = vdxGet(), box = h('div', {class:'vdx-rows'});
  const save = () => vdxSet(rows);
  const draw = () => {
    box.innerHTML = '';
    if (!rows.length) box.append(h('p', {class:'chips-hint'}, 'Записів ще немає.'));
    rows.forEach((r, i)=>{
      const inp = (k, type, label) => { const e = h('input', {type, 'aria-label':label + ', запис ' + (i + 1), 'data-vdx':k}); e.value = r[k]; e.addEventListener('input', ()=>{ r[k] = e.value; save(); }); return h('label', {}, label, e); };
      const kind = h('select', {'aria-label':'Вперше чи раніше, запис ' + (i + 1), 'data-vdx':'kind'}, ...VDX_KIND.map(k=>h('option', {value:k}, k || '—')));
      kind.value = r.kind; kind.addEventListener('change', ()=>{ r.kind = kind.value; save(); });
      const del = h('button', {type:'button', class:'more', 'data-vdx':'del', onclick:()=>{ if (!del.dataset.arm){ del.dataset.arm = '1'; del.textContent = 'Точно видалити?'; setTimeout(()=>{ delete del.dataset.arm; del.textContent = 'Видалити запис'; }, 3000); return; } rows.splice(i, 1); save(); draw(); }}, 'Видалити запис');
      box.append(h('div', {class:'vdx-row'}, inp('d', 'date', 'Встановлено'), inp('x', 'date', 'Знято'), inp('mkh', 'text', 'МКХ-10'), h('label', {class:'vdx-wide'}, 'Діагноз', (()=>{ const e = h('textarea', {rows:'2', 'aria-label':'Діагноз, запис ' + (i + 1), 'data-vdx':'t'}); e.value = r.t; e.addEventListener('input', ()=>{ r.t = e.value; save(); }); return e; })()), h('label', {}, 'Вперше чи раніше', kind), inp('doc', 'text', 'Лікар'), del));
    });
  };
  const add = r => { if (rows.length >= VDX_MAX){ toast('У листі вже ' + VDX_MAX + ' записів'); return; } rows.push(r); save(); draw(); };
  const dlg = h('div', {id:'vdxDlg', class:'navsheet packsheet', role:'dialog', 'aria-modal':'true', 'aria-label':'Лист уточнених діагнозів'},
    h('div', {class:'nvbox'},
      h('div', {class:'nshead'}, h('b', {}, 'Лист уточнених діагнозів'), h('button', {type:'button', class:'btn', onclick:()=>dlg.remove()}, 'Закрити')),
      patientName() || PID ? null : h('p', {class:'chips-hint'}, 'Спершу впишіть ПІБ пацієнта — без нього лист не збережеться.'),
      box,
      h('div', {class:'acts2'},
        h('button', {type:'button', class:'btn primary', 'data-vdx':'cur', onclick:()=>{ const r = vdxFromForm(); if (!r.t && !r.mkh){ toast('Поточний діагноз порожній'); return; }
          if (rows.some(x=>!x.x && x.t === r.t && x.mkh === r.mkh)){ toast('Цей діагноз уже є в листі'); return; } add(r); }}, 'Додати поточний діагноз'),
        h('button', {type:'button', class:'btn', 'data-vdx':'blank', onclick:()=>add({d:todayISO(), x:'', mkh:'', t:'', kind:'', doc:mv('doc') || ''})}, 'Порожній запис'),
        h('button', {type:'button', class:'btn', 'data-vdx':'print', onclick:()=>{ dlg.remove(); printNode('Лист уточнених діагнозів', vdxTable(rows)); }}, 'Друкувати'))));
  dlg.addEventListener('keydown', e=>{ if (e.key === 'Escape') dlg.remove(); });
  document.body.append(dlg); draw();
}
{ const t = TABS.find(x=>x.id === 'dx');
  if (t && t.panel) t.panel.append(h('div', {class:'vdx-entry'}, h('input', {type:'hidden', id:'dx_vlist', value:''}), h('button', {type:'button', class:'btn', id:'vdxBtn', onclick:()=>vdxOpen()}, 'Лист уточнених діагнозів'))); }
{ const x0 = clearAll; clearAll = function(){ const e = vdxInput(); if (e) e.value = ''; return x0.apply(this, arguments); }; }
{ const x0 = searchItems; searchItems = function(){ const L = x0.apply(this, arguments);
  L.push({k:'Дія', t:'Лист уточнених діагнозів', s:'діагноз МКХ лист заключних уточнених', go:()=>vdxOpen()}); return L; }; }
