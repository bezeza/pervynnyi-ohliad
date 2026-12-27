/* ===== 0.9.3.206 · «Лексичний конструктор»: власне дерево фраз лікаря з пропусками «#» =====
   Дерево спочатку порожнє: медичних фраз програма не вигадує. Сховище — localStorage, ключ po.lexicon.
   Клік по фразі вставляє її в поле, де стояв курсор. «#» — пропуск: Tab веде до наступного; незаповнений пропуск
   зупиняє перше натискання «Друк». Вузол: {t: текст, c: [підгілки]}. */
const LEX_KEY = 'po.lexicon', LEX_MAX = 5000, LEX_DEPTH = 6;
const LEX_GAP = /#(?!\d)/;
let lexLast = null, lexSel = null, lexEdit = false, lexClip = null;
const lexOpenSet = new WeakSet();

function lexClean(list, depth, count){
  const out = [];
  if (!Array.isArray(list) || depth > LEX_DEPTH) return out;
  for (const x of list){
    if (!x || typeof x.t !== 'string' || count.n >= LEX_MAX) continue;
    const t = x.t.trim().slice(0, 1000); if (!t) continue;
    count.n++; out.push({t, c: lexClean(x.c, depth + 1, count)});
  }
  return out;
}
let lexTree = (()=>{ try{ return lexClean(JSON.parse(localStorage.getItem(LEX_KEY) || '[]'), 1, {n:0}); }catch(e){ return []; } })();
function lexSave(){
  try{ localStorage.setItem(LEX_KEY, JSON.stringify(lexTree)); return true; }
  catch(e){ toast('Не вдалося зберегти фрази: сховище браузера переповнене або заборонене', 4000); return false; }
}
function lexPath(node, list = lexTree, path = []){
  for (let i = 0; i < list.length; i++){
    const n = list[i];
    if (n === node) return [...path, {list, i, n}];
    const r = lexPath(node, n.c, [...path, {list, i, n}]); if (r) return r;
  }
  return null;
}
const lexSize = n => 1 + n.c.reduce((a, x)=>a + lexSize(x), 0);
const lexTotal = () => lexTree.reduce((a, x)=>a + lexSize(x), 0);
const lexCopy = n => ({t: n.t, c: n.c.map(lexCopy)});

/* --- вставка і пропуски --- */
function lexSelectGap(el, from){
  const v = el.value, re = new RegExp(LEX_GAP.source, 'g');
  re.lastIndex = from; let m = re.exec(v);
  if (!m){ re.lastIndex = 0; m = re.exec(v); }
  if (!m) return false;
  el.focus(); el.setSelectionRange(m.index, m.index + 1); return true;
}
function lexInsert(text){
  const el = lexLast;
  if (!el || !el.isConnected || el.closest('[hidden]')){ toast('Спершу поставте курсор у текстове поле форми'); return false; }
  let a = el.selectionStart, b = el.selectionEnd;
  if (a == null){ a = b = el.value.length; }
  const before = el.value.slice(0, a);
  if (/^[.,:;]/.test(text)){ a = before.replace(/\s+$/, '').length; }
  else if (before && !/[\s(\/\n]$/.test(before)) text = ' ' + text;
  el.setRangeText(text, a, b, 'end');
  el.dispatchEvent(new Event('input', {bubbles:true}));
  el.focus();
  if (LEX_GAP.test(text)) lexSelectGap(el, a);
  return true;
}
document.addEventListener('focusin', e=>{ const t = e.target; if (t && mpIsField(t) && t.closest('#panels')) lexLast = t; }, true);
document.addEventListener('keydown', e=>{
  const t = e.target;
  if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && t && mpIsField(t) && t.closest('#panels') && LEX_GAP.test(t.value)){
    // щойно обраний або наступний пропуск; якщо курсор уже за останнім — звичайний Tab
    const re = new RegExp(LEX_GAP.source, 'g'); re.lastIndex = t.selectionEnd;
    if (re.test(t.value)){ e.preventDefault(); lexSelectGap(t, t.selectionEnd); }
  }
  if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyL'){ e.preventDefault(); lexOpen(); }
}, true);
/* незаповнений пропуск: перше «Друк» (кнопка, Ctrl+P, меню) зупиняється з поясненням; копіювання лише попереджає */
let lexPrintArm = 0;
function lexPrintOk(){
  const gap = LEX_GAP.test(itext(document.getElementById('out'))) || [...document.querySelectorAll('#panels textarea')].some(e=>LEX_GAP.test(e.value));
  if (!gap || Date.now() < lexPrintArm) return true;
  lexPrintArm = Date.now() + 8000;
  toast('У тексті лишились незаповнені пропуски «#». Заповніть їх або натисніть «Друк» ще раз.', 6000);
  return false;
}
document.addEventListener('click', e=>{
  const b = e.target && e.target.closest && e.target.closest('#printBtn, #v2printBtn');
  if (b && !lexPrintOk()){ e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
{ const p0 = doPrint; doPrint = function(){ if (!lexPrintOk()) return; return p0.apply(this, arguments); }; }
{ const m0 = printDocs; printDocs = function(){ if (!lexPrintOk()) return; return m0.apply(this, arguments); }; }
{ const c0 = copy; copy = function(){ const r = c0.apply(this, arguments); if (LEX_GAP.test(itext(document.getElementById('out')))) setTimeout(()=>toast('У тексті лишились незаповнені пропуски «#»', 5000), 400); return r; }; }

/* --- гілки за спеціальностями: лише тексти з наявних заготовок програми, нових фраз тут не пишуть --- */
const LEX_SPEC = {ter:'Терапія', nevr:'Неврологія', hir:'Хірургія', inf:'Інфекційні хвороби', tr:'Травматологія', fam:'Сімейна медицина'};
function lexFromTemplates(){
  const str = v => (Array.isArray(v) ? v.join(', ') : typeof v === 'string' ? v : '').trim();
  const leaf = t => ({t, c:[]});
  return Object.keys(LEX_SPEC).map(gr => ({t: LEX_SPEC[gr], c: PRESETS.filter(p=>p.group === gr).map(p=>{
    const kids = [];
    const sk = [].concat(p.skarhy || []).filter(x=>typeof x === 'string');
    if (sk.length) kids.push({t:'Скарги', c:[leaf(sk.join(', ') + '.'), ...sk.map(leaf)]});
    const secs = new Map();
    for (const k in (p.set || {})){
      const s = SECTIONS.find(x=>x.id === k.split('.')[0]), t = str(p.set[k]);
      if (!s || !s.objective || !t) continue;
      const title = s.short || s.title; if (!secs.has(title)) secs.set(title, []);
      secs.get(title).push(leaf(t));
    }
    secs.forEach((c, t)=>kids.push({t, c}));
    if (str(p.plan)) kids.push({t:'План обстеження', c:[leaf(str(p.plan))]});
    return {t: p.name, c: kids};
  })})).filter(x=>x.c.length);
}
function lexAddTemplates(){
  const add = lexFromTemplates().filter(b=>!lexTree.some(x=>x.t === b.t));
  if (!add.length){ toast('Ці гілки вже є в дереві'); return 0; }
  const count = {n: lexTotal()}; lexTree.push(...lexClean(add, 1, count)); lexSave(); return add.length;
}

/* --- ширина панелі: тягнути за правий край або стрілками --- */
const lexWidthOk = w => Math.round(Math.max(220, Math.min(w, Math.max(220, Math.min(720, innerWidth - 420)))));
function lexSetWidth(w, keep){
  w = lexWidthOk(w); document.documentElement.style.setProperty('--lex-w', w + 'px');
  if (keep) try{ localStorage.setItem('po.lexwidth', String(w)); }catch(e){}
  return w;
}
function lexResizer(panel){
  const grip = h('div', {class:'lex-grip', role:'separator', tabindex:'0', 'aria-orientation':'vertical', 'aria-label':'Ширина панелі фраз (стрілки вліво і вправо)', title:'Потягніть, щоб змінити ширину'});
  grip.addEventListener('pointerdown', e=>{ e.preventDefault();
    const move = ev => lexSetWidth(ev.clientX);
    const up = ev => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); lexSetWidth(ev.clientX, true); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  });
  grip.addEventListener('keydown', e=>{ const d = e.key === 'ArrowRight' ? 20 : e.key === 'ArrowLeft' ? -20 : 0; if (!d) return; e.preventDefault(); lexSetWidth(panel.getBoundingClientRect().width + d || 320 + d, true); });
  return grip;
}

/* --- панель --- */
function lexClose(){ const p = document.getElementById('lexPanel'); if (p) p.remove(); document.body.classList.remove('lex-on'); }
function lexOpen(){
  if (document.getElementById('lexPanel')){ lexClose(); return; }
  const ae = document.activeElement; if (ae && mpIsField(ae) && ae.closest('#panels')) lexLast = ae;
  const keep = e => e.preventDefault();   // клік по кнопці панелі не забирає курсор із поля
  const tree = h('div', {class:'lex-tree', role:'tree'});
  const inp = h('textarea', {rows:2, class:'lex-new', 'aria-label':'Текст фрази', placeholder:'Текст гілки або фрази; # — пропуск', maxlength:'1000'});
  const tools = h('div', {class:'lex-tools', hidden:''});
  const file = h('input', {type:'file', accept:'application/json,.json', hidden:''});
  const need = () => { if (!lexSel || !lexPath(lexSel)){ toast('Спершу виберіть гілку'); return null; } return lexPath(lexSel).pop(); };
  const changed = () => { lexSave(); draw(); };
  const add = (child) => {
    const t = inp.value.trim(); if (!t){ toast('Впишіть текст фрази'); inp.focus(); return; }
    if (lexTotal() >= LEX_MAX){ toast('Забагато фраз — видаліть зайві'); return; }
    const node = {t: t.slice(0, 1000), c: []};
    if (child){ const s = need(); if (!s) return; if (lexPath(lexSel).length >= LEX_DEPTH){ toast('Глибше гілку не вкласти'); return; } s.n.c.push(node); lexOpenSet.add(s.n); }
    else lexTree.push(node);
    inp.value = ''; if (!child) lexSel = node; changed();
  };
  const move = d => { const s = need(); if (!s) return; const j = s.i + d; if (j < 0 || j >= s.list.length) return; [s.list[s.i], s.list[j]] = [s.list[j], s.list[s.i]]; changed(); };
  const tb = (label, fn, extra) => h('button', Object.assign({type:'button', class:'btn sm', onclick:fn}, extra || {}), label);
  const del = tb('Видалити', ()=>{
    const s = need(); if (!s) return;
    if (del.dataset.arm !== '1'){ del.dataset.arm = '1'; del.textContent = lexSize(s.n) > 1 ? 'Видалити з підгілками (' + lexSize(s.n) + ')?' : 'Точно видалити?'; setTimeout(()=>{ delete del.dataset.arm; del.textContent = 'Видалити'; }, 4000); return; }
    delete del.dataset.arm; del.textContent = 'Видалити'; s.list.splice(s.i, 1); lexSel = null; changed();
  });
  tools.append(inp,
    tb('+ Гілка', ()=>add(false), {'data-lex':'add'}), tb('+ Підгілка', ()=>add(true), {'data-lex':'child'}),
    tb('Замінити текст', ()=>{ const s = need(); if (!s) return; const t = inp.value.trim(); if (!t){ toast('Впишіть новий текст'); return; } s.n.t = t.slice(0, 1000); inp.value = ''; changed(); }),
    tb('↑', ()=>move(-1), {'aria-label':'Вище'}), tb('↓', ()=>move(1), {'aria-label':'Нижче'}),
    tb('Копіювати', ()=>{ const s = need(); if (!s) return; lexClip = lexCopy(s.n); toast('Гілку скопійовано'); }),
    tb('Вирізати', ()=>{ const s = need(); if (!s) return; lexClip = lexCopy(s.n); s.list.splice(s.i, 1); lexSel = null; changed(); toast('Гілку вирізано — «Вставити копію» поставить її на нове місце'); }),
    tb('Вставити копію', ()=>{ if (!lexClip){ toast('Спершу скопіюйте гілку'); return; } if (lexTotal() + lexSize(lexClip) > LEX_MAX){ toast('Забагато фраз'); return; } const s = lexSel && lexPath(lexSel) ? need() : null; if (s) s.list.splice(s.i + 1, 0, lexCopy(lexClip)); else lexTree.push(lexCopy(lexClip)); changed(); }),
    del,
    tb('Гілки за спеціальностями', ()=>{ const n = lexAddTemplates(); if (n){ toast('Додано спеціальностей: ' + n); draw(); } }),
    tb('Додати «Мої фрази»', ()=>{ const p = mpLoad(); if (!p.length){ toast('«Мої фрази» порожні'); return; } lexTree.push({t:'Мої фрази', c: p.map(x=>({t:x.text, c:[]}))}); changed(); }),
    tb('Друк дерева', ()=>{ if (!lexTree.length){ toast('Дерево порожнє'); return; }
      const ul = list => h('ul', {}, ...list.map(n=>h('li', {}, n.t, n.c.length ? ul(n.c) : null)));
      printNode('Мій лексичний конструктор', ul(lexTree), true); }),
    tb('Експорт', ()=>downloadJSON({type:'po-lexicon', tree: lexTree}, 'moi-leksykon.json')),
    tb('Імпорт', ()=>file.click()), file);
  file.addEventListener('change', ()=>{ const f = file.files && file.files[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => { const n = lexImport(rd.result); if (n < 0) toast('Це не файл лексичного конструктора'); else { toast('Додано гілок і фраз: ' + n); draw(); } };
    rd.readAsText(f); file.value = ''; });
  const edit = h('button', {type:'button', class:'btn sm', 'data-lex':'edit', 'aria-pressed':'false', onclick:()=>{ lexEdit = !lexEdit; draw(); }}, 'Редагувати');
  const punct = h('div', {class:'lex-punct'}, ...[['.', '.'], [',', ','], [':', ':'], [';', ';'], ['¶', '\n']].map(([l, v])=>h('button', {type:'button', class:'btn sm', 'aria-label': v === '\n' ? 'Новий рядок' : 'Знак ' + v, onmousedown:keep, onclick:()=>lexInsert(v)}, l)));
  function row(n){
    const kids = n.c.length > 0, open = lexOpenSet.has(n);
    const tw = h('button', {type:'button', class:'lex-tw', 'aria-label': open ? 'Згорнути' : 'Розгорнути', onmousedown:keep, onclick:()=>{ open ? lexOpenSet.delete(n) : lexOpenSet.add(n); draw(); }}, kids ? (open ? '▾' : '▸') : '·');
    const name = h('button', {type:'button', class:'lex-t' + (kids ? ' br' : '') + (lexSel === n && lexEdit ? ' sel' : ''), onmousedown:keep, onclick:()=>{
      if (lexEdit){ lexSel = n; inp.value = n.t; draw(); return; }
      if (kids){ open ? lexOpenSet.delete(n) : lexOpenSet.add(n); draw(); } else lexInsert(g(n.t));
    }}, g(n.t));
    const ins = kids && !lexEdit ? h('button', {type:'button', class:'lex-ins', title:'Вставити назву гілки як текст', onmousedown:keep, onclick:()=>lexInsert(g(n.t))}, '⤶') : null;
    return h('div', {class:'lex-n', role:'treeitem'}, h('div', {class:'lex-r'}, tw, name, ins), kids && open ? h('div', {class:'lex-c', role:'group'}, ...n.c.map(row)) : null);
  }
  function draw(){
    edit.setAttribute('aria-pressed', lexEdit ? 'true' : 'false');
    tools.hidden = !lexEdit;
    tree.innerHTML = '';
    if (!lexTree.length) tree.append(h('p', {class:'chips-hint'}, 'Дерево порожнє. Додайте готові гілки за спеціальностями або натисніть «Редагувати» і складіть свої: «+ Гілка», далі «+ Підгілка» з фразами.'),
      h('button', {type:'button', class:'btn primary sm', 'data-lex':'spec', onclick:()=>{ if (lexAddTemplates()) draw(); }}, 'Гілки за спеціальностями'));
    else tree.append(...lexTree.map(row));
  }
  const panel = h('aside', {id:'lexPanel', class:'lex', 'aria-label':'Лексичний конструктор'},
    h('div', {class:'lex-h'}, h('b', {}, 'Фрази'), edit, h('button', {type:'button', class:'btn sm', 'data-lex':'close', onclick:lexClose}, 'Закрити ✕')),
    tree, punct, tools);
  panel.append(lexResizer(panel));
  { let w = 0; try{ w = +localStorage.getItem('po.lexwidth'); }catch(e){} if (w) lexSetWidth(w); }
  panel.addEventListener('keydown', e=>{ if (e.key === 'Escape'){ lexClose(); if (lexLast) lexLast.focus(); } });
  document.body.append(panel);
  document.body.classList.add('lex-on');
  draw();
}
function lexImport(text){
  let o; try{ o = JSON.parse(text); }catch(e){ return -1; }
  if (!o || o.type !== 'po-lexicon' || !Array.isArray(o.tree)) return -1;
  const count = {n: lexTotal()}, start = count.n, add = lexClean(o.tree, 1, count);
  lexTree.push(...add); lexSave(); return count.n - start;
}
/* кнопка «Фрази» під кожним великим текстовим полем */
SECTIONS.forEach(s=>s.fields.forEach(f=>{
  if (f.type !== 'text' || !f.wrapEl || !f.el) return;
  f.wrapEl.append(h('button', {type:'button', class:'more lex-btn', title:'Лексичний конструктор (Alt+Shift+L)', onclick:()=>{ lexLast = f.el; f.el.focus(); if (!document.getElementById('lexPanel')) lexOpen(); }}, '≡ Фрази'));
}));
