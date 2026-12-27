/* ===== 0.9.3.223 · «Пунктики | Дерево»: два способи заповнювати той самий огляд =====
   «Дерево» займає місце форми: ліворуч етап → розділ → пункт → варіант із пошуком, праворуч готовий текст.
   Варіант натискає ту саму кнопку, що й у формі. Цифри й власні слова вписують у «Пунктиках». */
let tvOn = false, tvQuery = '';
try{ tvOn = localStorage.getItem('po.view') === 'tree'; }catch(e){}
try{ if (typeof FS_SET_KEYS !== 'undefined' && !FS_SET_KEYS.includes('po.view')) FS_SET_KEYS.push('po.view'); }catch(e){}
const TV_SEG = h('div', {class:'tvseg vseg', id:'tvSeg', role:'group', 'aria-label':'Як заповнювати'});
const TV = h('div', {class:'tv', id:'treeView', hidden:''});
const tvList = h('div', {class:'tv-list lex-tree', role:'tree'});
const tvText = h('div', {class:'tv-text', 'aria-label':'Готовий текст'});
const tvFind = h('input', {type:'search', id:'tvFind', placeholder:'Пошук у дереві: хрип, набряк, задиш…', 'aria-label':'Пошук у дереві'});
const tvTool = (label, id, fn) => h('button', {type:'button', class:'btn sm', 'data-tv':id, onclick:fn}, label);
TV.append(h('div', {class:'tv-left'}, h('div', {class:'tv-bar'}, tvFind,
  tvTool('+ Розгорнути все', 'expand', ()=>{ tvAll(lexFullTree(), true); tvDraw(); }), tvTool('− Згорнути все', 'collapse', ()=>{ tvAll(lexFullTree(), false); tvDraw(); })), tvList),
  h('div', {class:'tv-right'}, h('b', {}, 'Готовий текст'), tvText));
$('#panels').before(TV_SEG, TV);
tvFind.addEventListener('input', ()=>{ tvQuery = tvFind.value; tvDraw(); });
const tvNorm = t => String(t).toLowerCase().replace(/[’ʼ']/g, '');
function tvAll(list, on){ list.forEach(n=>{ if (n.c){ on ? lfOpen.add(n.id) : lfOpen.delete(n.id); tvAll(n.c, on); } }); }
function tvFilter(list, words, path){
  return list.map(n=>{ const p = path + ' ' + tvNorm(n.t);
    if (words.every(w=>p.includes(w))) return n;
    if (!n.c) return null;
    const c = tvFilter(n.c, words, p); return c.length ? Object.assign({}, n, {c}) : null; }).filter(Boolean);
}
/* дерево показуємо лише там, де є з чого будувати; пацієнт, шаблони, налаштування — як завжди */
const tvHas = i => !!TABS[i] && SECTIONS.includes(TABS[i]) && lexFullTree().some(s=>s.c.some(n=>n.id === TABS[i].id));
function tvDraw(){
  const show_ = tvOn && tvHas(active);
  TV.hidden = !show_; document.body.classList.toggle('treeview', show_);
  TV_SEG.replaceChildren(...[[false, 'Пунктики'], [true, 'Дерево']].map(([on, l])=>h('button', {type:'button', 'aria-pressed':tvOn === on ? 'true' : 'false', onclick:()=>tvSet(on)}, l)));
  if (!show_) return;
  const words = tvNorm(tvQuery.trim()).split(/\s+/).filter(Boolean);
  let full = lexFullTree(); if (words.length) full = tvFilter(full, words, '');
  const top = tvList.scrollTop;
  const typed = n => { const sec = SECTIONS.find(s=>s.id === n.id); return sec ? h('button', {type:'button', class:'more tv-typed', 'data-tv':'typed', onclick:()=>{ tvSet(false); show(TABS.indexOf(sec)); }}, '✎ Цифри і свої слова — у «Пунктиках»') : null; };
  tvList.replaceChildren(...full.map(n=>lfRow(n, tvDraw, undefined, words.length > 0, typed)));
  if (!full.length) tvList.append(h('p', {class:'chips-hint'}, 'Нічого не знайдено'));
  tvList.scrollTop = top;
  tvText.textContent = itext(document.getElementById('out')).trim() || 'Відмітьте що-небудь у дереві — тут зʼявиться текст.';
}
function tvReveal(){
  const sec = TABS[active]; if (!sec) return;
  lexFullTree().forEach(s=>s.c.forEach(n=>{ if (n.id === sec.id){ lfOpen.add(s.id); lfOpen.add(n.id); } }));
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
/* перехід до конкретного поля (пошук Ctrl+K, «Перевірка») веде у форму */
{ const x0 = goTab; goTab = function(id, fld){ if (fld && tvOn) tvSet(false, false); return x0.apply(this, arguments); }; }
{ const x0 = searchItems; searchItems = function(){ return x0.apply(this, arguments).map(it=>it.k === 'Дія' || it.k === 'Розділ' || it.k === 'Хвороба' ? it : Object.assign({}, it, {go:()=>{ if (tvOn) tvSet(false, false); it.go(); }})); }; }
try{ tvDraw(); }catch(e){ poErr(e, 'дерево: запуск'); }
