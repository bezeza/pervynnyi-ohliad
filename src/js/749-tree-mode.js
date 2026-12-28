/* ===== 0.9.3.223 · «Пунктики | Дерево»: два способи заповнювати той самий огляд =====
   «Дерево» займає місце форми: ліворуч етап → розділ → пункт → варіант із пошуком, праворуч готовий текст.
   Варіант натискає ту саму кнопку, що й у формі. Цифри, власні слова й свої варіанти — теж у дереві. */
let tvOn = false, tvQuery = '', tvLastSec = '';
try{ tvOn = localStorage.getItem('po.view') === 'tree'; }catch(e){}
try{ if (typeof FS_SET_KEYS !== 'undefined' && !FS_SET_KEYS.includes('po.view')) FS_SET_KEYS.push('po.view'); }catch(e){}
const TV_SEG = h('div', {class:'tvseg vseg', id:'tvSeg', role:'group', 'aria-label':'Як заповнювати'});
const TV = h('div', {class:'tv', id:'treeView', hidden:''});
const tvList = h('div', {class:'tv-list lex-tree', role:'tree'});
const tvText = h('div', {class:'tv-text', 'aria-label':'Готовий текст'});
const tvFind = h('input', {type:'search', id:'tvFind', placeholder:'Пошук у дереві: хрип, набряк, задиш…', 'aria-label':'Пошук у дереві'});
const tvTool = (label, id, fn) => h('button', {type:'button', class:'btn sm', 'data-tv':id, onclick:fn}, label);
TV.append(h('div', {class:'tv-left'}, h('div', {class:'tv-bar'}, tvFind,
  tvTool('+ Розгорнути все', 'expand', ()=>{ tvAll(tvTree(), true); tvDraw(); }), tvTool('− Згорнути все', 'collapse', ()=>{ tvAll(tvTree(), false); tvDraw(); })), tvList),
  h('div', {class:'tv-right'}, h('b', {}, 'Готовий текст'), tvText));
$('#panels').before(TV_SEG, TV);
tvFind.addEventListener('input', ()=>{ tvQuery = tvFind.value; tvDraw(); });
const tvNorm = t => String(t).toLowerCase().replace(/[’ʼ']/g, '');
function tvAll(list, on){ list.forEach(n=>{ if (n.c){ on ? lfOpen.add(n.id) : lfOpen.delete(n.id); tvAll(n.c, on); } }); }
function tvFilter(list, words, path){
  return list.map(n=>{ const p = path + ' ' + tvNorm(n.t);
    if (words.every(w=>p.includes(w))) return n;
    if (n.typed){ const hit = n.typed.filter(f=>words.every(w=>tvNorm(p + ' ' + (f.label || '') + ' ' + tvCtrls(f).map(c=>c.getAttribute('aria-label') || '').join(' ')).includes(w)));
      return hit.length ? Object.assign({}, n, {typed:hit}) : null; }
    if (!n.c) return null;
    const c = tvFilter(n.c, words, p); return c.length ? Object.assign({}, n, {c}) : null; }).filter(Boolean);
}
/* дерево показуємо лише там, де є з чого будувати; пацієнт, шаблони, налаштування — як завжди */
const TV_TYPED = ['text', 'line', 'num', 'numsel', 'date', 'time', 'period'];
const tvSeen = f => f.wrapEl && !f.wrapEl.hidden && !f.noOut && !f.loc;
const tvCtrls = f => [...f.wrapEl.querySelectorAll('textarea, input:not([type=search]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden])')];
/* поле «своїми словами» розділу — туди лягають власні варіанти */
const tvWords = sec => { const L = sec.fields.filter(f=>f.type === 'text' && f.el && tvSeen(f)); return L.find(f=>f.id === 'dod') || L[0] || null; };
const tvRe = t => new RegExp('(^|[,.;\\n]\\s*)' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s*($|[,.;\\n]))');
/* зняти фразу разом із її розділовим знаком, не чіпаючи решти набраного лікарем */
function tvCut(v, m){
  const at = m.index + m[1].length, sep = v.slice(at + m[0].length - m[1].length).match(/^[ \t]*[,.;]?[ \t]*/)[0];
  let left = v.slice(0, at), rest = v.slice(at + m[0].length - m[1].length + sep.length);
  if (rest[0] === '\n' && (!left || left.endsWith('\n'))) rest = rest.slice(1);
  if (!rest || (!sep.trim() && rest[0] === '\n')) left = left.replace(rest ? /[ \t,;]+$/ : /[\s,;]+$/, '');
  return left + rest;
}
function tvToggle(f, t){
  const v = f.el.value, m = tvRe(t).exec(v);
  f.el.value = m ? tvCut(v, m)
    : v.trim() ? v.replace(/[\s,]+$/, '') + (/[.!?;:]\s*$/.test(v) ? ' ' : ', ') + t : t;
  f.el.dispatchEvent(new Event('input', {bubbles:true}));
}
let tvAdding = null, tvRename = null, tvDel = null;
function tvSaveOwn(key, text){
  const t = String(text || '').trim().slice(0, 1000); if (!t) return false;
  if (lexTotal() >= LEX_MAX){ toast('Забагато фраз — видаліть зайві'); return false; }
  const r = lexRoot(key); if (!r.c.some(x=>x.t === t)) r.c.push({t, c: []});
  lexSave(); return true;
}
/* поле введення власної фрази прямо в дереві: Enter — зберегти, Esc — передумати */
function tvInput(value, done){
  const i = h('input', {type:'text', class:'tv-own', value, maxlength:'1000', placeholder:'Ваша фраза — і Enter', 'aria-label':'Ваш варіант'});
  i.addEventListener('keydown', e=>{ e.stopPropagation(); if (e.key === 'Enter'){ e.preventDefault(); done(i.value); } else if (e.key === 'Escape'){ tvAdding = tvRename = null; tvDraw(); } });
  return h('span', {class:'tv-add'}, i, h('button', {type:'button', class:'btn sm', 'data-tv':'save', onclick:()=>done(i.value)}, 'Зберегти'));
}
/* власні варіанти гілки — та сама «Дерево поля» лексичного конструктора (po.lexicon, входить у резервну копію) */
function tvOwn(sec, node){
  const words = tvWords(sec), key = node.id; if (!words) return node;
  const mine = ((lexRootOf(key) || {}).c || []).filter(x=>!x.c.length);
  const leaves = mine.map(x=>({words:words.el.id, t:x.t, on:tvRe(x.t).test(words.el.value), act:()=>tvToggle(words, x.t), tools:()=>{
    const id = key + '|' + x.t;
    if (tvRename === id) return tvInput(x.t, v=>{ const t = v.trim(); if (t) x.t = t.slice(0, 1000); lexSave(); tvRename = null; tvDraw(); });
    return h('span', {class:'tv-mine'},
      h('button', {type:'button', class:'lex-ins', 'data-tv':'ren', title:'Переписати', 'aria-label':'Переписати: ' + x.t, onclick:()=>{ tvRename = id; tvDraw(); tvList.querySelector('.tv-own')?.focus(); }}, '✎'),
      h('button', {type:'button', class:'lex-ins', 'data-tv':'del', title:'Видалити свій варіант', 'aria-label':'Видалити: ' + x.t, onclick:()=>{
        if (tvDel !== id){ tvDel = id; tvDraw(); return; } tvDel = null; const r = lexRootOf(key); r.c.splice(r.c.indexOf(x), 1); lexSave(); tvDraw(); }}, tvDel === id ? 'Точно?' : '✕'));
  }}));
  return Object.assign({}, node, {own:sec, c:[...node.c, ...leaves]});
}
function tvTree(){
  return phtGroups().map(stage=>({id:'=' + stage.l, t:stage.l, c:stage.idx.map(i=>TABS[i]).filter(sec=>SECTIONS.includes(sec)).map(sec=>{
    const c = sec.fields.filter(f=>!f.noOut && f.opts && (f.type === 'sel' ? f.el : f.type === 'multi' && f.chips) && tvSeen(f)).map(f=>tvOwn(sec, lfField(sec, f))).filter(n=>n.c.length);
    const typed = sec.fields.filter(f=>TV_TYPED.includes(f.type) && tvSeen(f) && tvCtrls(f).length);
    if (typed.length) c.push({id:sec.id + '.#', t:'Цифри і свої слова', typed, c:[]});
    return {id:sec.id, t:sec.title, c};
  }).filter(n=>n.c.length)})).filter(n=>n.c.length);
}
/* поле форми в дереві: копія, що пише у справжнє поле */
function tvField(f){
  return h('div', {class:'tv-field'}, h('span', {class:'tv-lab'}, String(f.label || '').replace(/\s*\(.*?\)\s*$/, '')), ...tvCtrls(f).map((src, k)=>{
    const p = src.cloneNode(false); p.removeAttribute('id'); p.removeAttribute('style'); p.value = src.value;
    p.setAttribute('aria-label', src.getAttribute('aria-label') || f.label || ''); p.dataset.src = f.label + k; p.readOnly = !!lkAt(PID) || src.readOnly;
    ['input', 'change'].forEach(ev=>p.addEventListener(ev, ()=>{ if (lkStop()){ p.value = src.value; return; } src.value = p.value; src.dispatchEvent(new Event(ev, {bubbles:true})); if (ev === 'input') tvShowText(); }));
    return p; }));
}
function tvBranch(n){
  if (n.typed) return h('div', {class:'tv-fields'}, ...n.typed.map(tvField));
  if (!n.own) return null;
  if (tvAdding === n.id) return tvInput('', v=>{ if (tvSaveOwn(n.id, v)){ tvAdding = null; tvDraw(); } });
  return h('button', {type:'button', class:'more tv-typed', 'data-tv':'own', onclick:()=>{ tvAdding = n.id; tvDraw(); tvList.querySelector('.tv-own')?.focus(); }}, '+ свій варіант');
}
const tvHas = i => !!TABS[i] && SECTIONS.includes(TABS[i]) && tvTree().some(s=>s.c.some(n=>n.id === TABS[i].id));
/* --- готовий текст праворуч: його можна правити, як у вікні «Текст» --- */
const tvWarn = h('div', {class:'tv-warn', hidden:''}, h('span', {}, 'Текст правлено вручну: нові відмітки в нього не потраплять.'),
  h('button', {type:'button', class:'btn sm', 'data-tv':'regen', onclick:()=>{ document.getElementById('regen').click(); tvShowText(true); }}, 'Оновити з форми (правки зникнуть)'));
tvText.before(tvWarn);
function tvShowText(force){
  const locked = !!lkAt(PID);
  tvText.setAttribute('contenteditable', locked ? 'false' : 'true');
  const out = document.getElementById('out');
  if (force || document.activeElement !== tvText) tvText.innerHTML = out.innerHTML;
  tvText.classList.toggle('empty', !itext(out).trim());
  tvWarn.hidden = !dirty;
}
tvText.addEventListener('input', ()=>{ const out = document.getElementById('out'); out.innerHTML = tvText.innerHTML; out.dispatchEvent(new Event('input', {bubbles:true})); tvWarn.hidden = !dirty; });
tvText.addEventListener('paste', e=>{ e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
/* --- клавіатура: ↑↓ по рядках, → розкрити, ← згорнути, Enter — відмітити --- */
const tvRows = () => [...tvList.querySelectorAll('button.lex-t')];
tvList.addEventListener('keydown', e=>{
  const b = e.target.closest && e.target.closest('button.lex-t'); if (!b) return;
  const L = tvRows(), i = L.indexOf(b), go = j => { if (L[j]) L[j].focus(); else if (j < 0) tvFind.focus(); };
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); go(i + (e.key === 'ArrowDown' ? 1 : -1)); }
  else if (e.key === 'ArrowRight' && b.classList.contains('br')){ e.preventDefault(); if (b.closest('.lex-n').getAttribute('aria-expanded') === 'false') b.click(); else go(i + 1); }
  else if (e.key === 'ArrowLeft'){ e.preventDefault(); const node = b.closest('.lex-n');
    if (b.classList.contains('br') && node.getAttribute('aria-expanded') === 'true') b.click();
    else { const up = node.parentElement.closest('.lex-n'); if (up) up.querySelector('button.lex-t').focus(); } }
});
tvFind.addEventListener('keydown', e=>{
  if (e.key === 'ArrowDown'){ e.preventDefault(); tvRows()[0]?.focus(); }
  else if (e.key === 'Enter'){ e.preventDefault(); tvList.querySelector('.lf-v')?.click(); }
});
/* доповнення дерева: tree(вузли) → вузли; draw() — після перемальовування */
const TV_HOOKS = {tree:[], draw:[]};
function tvDraw(){
  const show_ = tvOn && tvHas(active);
  TV.hidden = !show_; document.body.classList.toggle('treeview', show_);
  TV_SEG.replaceChildren(...[[false, 'Пунктики'], [true, 'Дерево']].map(([on, l])=>h('button', {type:'button', 'aria-pressed':tvOn === on ? 'true' : 'false', onclick:()=>tvSet(on)}, l)));
  if (!show_) return;
  const words = tvNorm(tvQuery.trim()).split(/\s+/).filter(Boolean);
  let full = tvTree(); TV_HOOKS.tree.forEach(fn=>{ try{ full = fn(full); }catch(e){ poErr(e, 'дерево: доповнення'); } }); if (words.length) full = tvFilter(full, words, '');
  /* перемальовування не забирає курсор: повертаємо фокус на той самий рядок або поле */
  const top = tvList.scrollTop, ae = document.activeElement, SEL = 'button.lex-t, .tv-fields input, .tv-fields textarea';
  const at = ae && tvList.contains(ae) ? [...tvList.querySelectorAll(SEL)].indexOf(ae) : -1, pos = at >= 0 ? ae.selectionStart : null;
  tvList.replaceChildren(...full.map(n=>lfRow(n, tvDraw, undefined, words.length > 0, tvBranch)));
  if (!full.length) tvList.append(h('p', {class:'chips-hint'}, 'Нічого не знайдено'));
  tvList.scrollTop = top;
  if (at >= 0){ const el = tvList.querySelectorAll(SEL)[at]; if (el){ el.focus({preventScroll:true}); if (pos != null) try{ el.setSelectionRange(pos, pos); }catch(e){} } }
  tvShowText();
  TV_HOOKS.draw.forEach(fn=>{ try{ fn(); }catch(e){ poErr(e, 'дерево: доповнення'); } });
}
function tvReveal(){
  const sec = TABS[active]; if (!sec) return;
  if (tvQuery && tvLastSec !== sec.id){ tvQuery = ''; tvFind.value = ''; }   /* перейшли в інший розділ — старий пошук не ховає його */
  tvLastSec = sec.id;
  tvTree().forEach(s=>s.c.forEach(n=>{ if (n.id === sec.id){ lfOpen.add(s.id); lfOpen.add(n.id); } }));
  tvDraw();
  const b = [...tvList.querySelectorAll('.lex-t.br')].find(x=>x.textContent.replace(/ · \d+$/, '') === sec.title);
  if (b) tvList.scrollTop += b.getBoundingClientRect().top - tvList.getBoundingClientRect().top;   /* гортаємо лише дерево, не сторінку */
}
/* keep = false — тимчасово (перехід із пошуку чи перевірки), вибір не запамʼятовується */
function tvSet(on, keep){
  tvOn = !!on; if (keep !== false) try{ localStorage.setItem('po.view', on ? 'tree' : 'form'); }catch(e){}
  if (tvOn) tvReveal(); else tvDraw();
}
{ const x0 = show; show = function(){ const r = x0.apply(this, arguments); try{ if (tvOn) tvReveal(); else tvDraw(); }catch(e){ poErr(e, 'дерево: розділ'); } return r; }; }
{ let t = 0; const sync = e => { if (!tvOn || !(e.target && e.target.closest && e.target.closest('#panels, .docbar, #ptbar'))) return; clearTimeout(t); t = setTimeout(tvDraw, 60); };
  document.addEventListener('click', sync); document.addEventListener('change', sync); }
/* новий пацієнт, інший запис, шаблон, «Норма», скасування — усе закінчується update(): дерево йде слідом за формою */
{ let t = 0; onUpdate('749-tree', ()=>{
  if (!tvOn && !(lexFull && lexRedraw)) return;
  clearTimeout(t); t = setTimeout(()=>{ try{ if (tvOn && !tvList.querySelector('.tv-own')) tvDraw(); if (lexFull && lexRedraw) lexRedraw(); }catch(e){ poErr(e, 'дерево: оновлення'); } }, 60); }); }
/* свої варіанти видно й у «Повному» дереві бічної панелі */
{ const x0 = lexFullTree; lexFullTree = function(){
  return x0.apply(this, arguments).map(stage=>Object.assign({}, stage, {c:stage.c.map(n=>{ const sec = SECTIONS.find(s=>s.id === n.id);
    return Object.assign({}, n, {c:n.c.map(f=>{ const x = tvOwn(sec, f); return Object.assign({}, x, {c:x.c.map(l=>l.words ? Object.assign({}, l, {tools:null}) : l)}); })}); })})); }; }
/* перехід до конкретного поля (пошук Ctrl+K, «Перевірка») веде у форму */
{ const x0 = goTab; goTab = function(id, fld){ if (fld && tvOn) tvSet(false, false); return x0.apply(this, arguments); }; }
{ const x0 = searchItems; searchItems = function(){ return x0.apply(this, arguments).map(it=>it.k === 'Дія' || it.k === 'Розділ' || it.k === 'Хвороба' ? it : Object.assign({}, it, {go:()=>{ if (tvOn) tvSet(false, false); it.go(); }})); }; }
try{ tvDraw(); }catch(e){ poErr(e, 'дерево: запуск'); }
