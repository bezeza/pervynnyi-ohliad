/* ===== 0.9.3.214 · варіанти прямо в тексті: [2 тижнів /// 1 місяця] =====
   Подвійний клік у дужках (або Enter на вибраних дужках) відкриває список; один варіант — натиском, кілька — галочками.
   Незаповнені варіанти рахуються як пропуски: Tab переходить між ними, перед друком є попередження. */
function chAt(el, pos){
  for (const m of el.value.matchAll(new RegExp(LEX_CHOICE.source, 'g'))){
    if (pos >= m.index && pos <= m.index + m[0].length){
      const opts = m[0].slice(1, -1).split('///').map(x=>x.replace(/\s+/g, ' ').trim()).filter(Boolean);
      return opts.length ? {start:m.index, end:m.index + m[0].length, raw:m[0], opts} : null;
    }
  }
  return null;
}
function chOpen(el, c){
  const old = document.getElementById('chDlg'); if (old) old.remove();
  const close = () => { dlg.remove(); el.focus(); };
  const put = list => {
    if (el.value.slice(c.start, c.end) !== c.raw){ toast('Текст уже змінився — оберіть варіант ще раз'); close(); return; }
    const v = list.join(', ');
    el.value = el.value.slice(0, c.start) + v + el.value.slice(c.end);
    close(); el.setSelectionRange(c.start + v.length, c.start + v.length);
    el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true}));
  };
  const marks = c.opts.map(o=>h('input', {type:'checkbox', 'aria-label':'Кілька: ' + o}));
  const dlg = h('div', {id:'chDlg', class:'navsheet packsheet', role:'dialog', 'aria-modal':'true', 'aria-label':'Оберіть варіант'},
    h('div', {class:'nvbox'},
      h('div', {class:'nshead'}, h('b', {}, 'Оберіть варіант'), h('button', {type:'button', class:'btn', onclick:close}, 'Скасувати')),
      h('div', {class:'ch-list'}, ...c.opts.map((o, i)=>h('div', {class:'ch-row'}, marks[i], h('button', {type:'button', class:'btn ch-opt', onclick:e=>{ if (e.shiftKey){ marks[i].checked = !marks[i].checked; return; } put([o]); }}, o)))),
      h('p', {class:'chips-hint'}, 'Натисніть варіант. Щоб узяти кілька — позначте їх галочками (або Shift+клік).'),
      h('div', {class:'acts2'}, h('button', {type:'button', class:'btn primary', 'data-ch':'many', onclick:()=>{ const sel = c.opts.filter((o, i)=>marks[i].checked); if (!sel.length){ toast('Позначте хоча б один варіант'); return; } put(sel); }}, 'Вставити позначені'))));
  dlg.addEventListener('keydown', e=>{ if (e.key === 'Escape') close(); });
  document.body.append(dlg);
  const f = dlg.querySelector('.ch-opt'); if (f) f.focus();
}
function chTry(el, e){
  if (!el || !mpIsField(el) || el.readOnly || !el.closest(LEX_AREA)) return;
  const c = chAt(el, el.selectionStart); if (!c) return;
  e.preventDefault(); lexLast = el; chOpen(el, c);
}
document.addEventListener('dblclick', e=>chTry(e.target, e), true);
document.addEventListener('keydown', e=>{
  const t = e.target;
  if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !t || !mpIsField(t)) return;
  const c = chAt(t, t.selectionStart);
  if (c && t.selectionStart === c.start && t.selectionEnd === c.end) chTry(t, e);
}, true);
