/* ===== 0.9.3.206 · «Лексичний конструктор»: власне дерево фраз лікаря з пропусками «#» =====
   Дерево спочатку порожнє: медичних фраз програма не вигадує. Сховище — localStorage, ключ po.lexicon.
   Клік по фразі вставляє її в поле, де стояв курсор. «#» — пропуск: Tab веде до наступного; незаповнений пропуск
   зупиняє перше натискання «Друк». Вузол: {t: текст, c: [підгілки]}. */
const LEX_KEY = 'po.lexicon', LEX_MAX = 5000, LEX_DEPTH = 6;
const LEX_AREA = '#panels, #cbDlg';   // де працюють пропуски, варіанти й дерево фраз
const LEX_CHOICE = /\[[^\[\]]*\/\/\/[^\[\]]*\]/;   // «[а /// б]» — варіанти на вибір (742-text-choices.js)
const LEX_GAP = new RegExp('#(?!\\d)|' + LEX_CHOICE.source);
let lexLast = null, lexSel = null, lexEdit = false, lexClip = null;
/* своє дерево поля: вузол верхнього рівня з f:'розділ.поле'. lexKey — чиє дерево відкрите (null — загальне) */
let lexKey = null, lexRedraw = null;
const lexOpenSet = new WeakSet();

function lexClean(list, depth, count){
  const out = [];
  if (!Array.isArray(list) || depth > LEX_DEPTH) return out;
  for (const x of list){
    if (!x || typeof x.t !== 'string' || count.n >= LEX_MAX) continue;
    const t = x.t.trim().slice(0, 1000); if (!t) continue;
    count.n++; const node = {t, c: lexClean(x.c, depth + 1, count)}; if (depth === 1 && typeof x.f === 'string') node.f = x.f.slice(0, 60); out.push(node);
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

/* --- поля та їхні дерева --- */
const lexKeyOf = el => (el && el.dataset && el.dataset.lexKey) || null;
const lexRootOf = key => lexTree.find(n=>n.f === key) || null;
function lexFieldTitle(key){
  const s = SECTIONS.find(x=>x.id === key.split('.')[0]), f = F(key);
  const a = s ? (s.title || s.short || s.id) : '', b = f && f.label ? f.label : '';
  return b && !b.startsWith(a) ? a + ' — ' + b : (b || a);
}
function lexRoot(key){
  let r = lexRootOf(key);
  if (!r){ r = {t: lexFieldTitle(key), f: key, c: []}; lexTree.push(r); }
  return r;
}
/* готові варіанти самого розділу (те, що є кнопками у формі): скарги — за групами, решта — за назвою пункту */
function lexOptionPhrases(sec){
  const s = SECTIONS.find(x=>x.id === sec), out = [];
  if (!s) return out;
  const put = (title, list) => {
    const seen = new Set(), c = [];
    list.forEach(raw=>{ const t = g(String(raw || '')).trim(); if (t && !t.includes('{') && t !== '—' && !seen.has(t)){ seen.add(t); c.push({t, c: []}); } });
    if (c.length) out.push({t: title, c});
  };
  s.fields.forEach(f=>{
    if (f.noOut || !f.opts || (f.type !== 'sel' && f.type !== 'multi')) return;
    if (f.type === 'multi' && f.chips){
      const groups = new Map();
      f.chips.forEach((c, i)=>{ const box = c.closest('.cg'), head = box && box.querySelector('.cgl, b, h4'), name = (head && head.textContent.trim()) || f.label || s.title;
        if (!groups.has(name)) groups.set(name, []); groups.get(name).push(O(f.opts[i]).t); });
      groups.forEach((list, name)=>put(name, list));
    } else put(f.label || s.title, f.opts.map(o=>O(o).t));
  });
  return out;
}
/* фрази, яких у дереві поля ще немає: гілки додаються, наявні доповнюються — свої фрази не чіпаються */
function lexMissing(key){
  const have = (lexRootOf(key) || {}).c || [];
  return lexFieldPhrases(key).map(n=>{ const same = have.find(x=>x.t === n.t); return {t: n.t, c: same ? n.c.filter(x=>!same.c.some(y=>y.t === x.t)) : n.c}; }).filter(n=>n.c.length);
}
function lexFill(key){
  const count = {n: lexTotal()}, root = lexRoot(key);
  lexClean(lexMissing(key), 2, count).forEach(n=>{ const same = root.c.find(x=>x.t === n.t); if (same) same.c.push(...n.c); else root.c.push(n); });
}
/* фрази для поля з наявних заготовок: скарги — зі списків скарг, огляд — з тексту того самого розділу; плюс варіанти розділу */
function lexFieldPhrases(key){
  const sec = key.split('.')[0], s = SECTIONS.find(x=>x.id === sec), out = [];
  PRESETS.forEach(p=>{
    let list = [];
    if (sec === 'skarhy') list = [].concat(p.skarhy || []);
    else if (s && s.objective) Object.keys(p.set || {}).filter(k=>k.split('.')[0] === sec).forEach(k=>list.push([].concat(p.set[k]).join(', ')));
    list = list.filter(x=>typeof x === 'string' && x.trim());
    if (list.length) out.push({t: p.name, c: list.map(t=>({t: g(t), c: []}))});
  });
  return [...lexOptionPhrases(sec), ...out];
}

/* --- вставка і пропуски --- */
function lexSelectGap(el, from){
  const v = el.value, re = new RegExp(LEX_GAP.source, 'g');
  re.lastIndex = from; let m = re.exec(v);
  if (!m){ re.lastIndex = 0; m = re.exec(v); }
  if (!m) return false;
  el.focus(); el.setSelectionRange(m.index, m.index + m[0].length); return true;
}
function lexInsert(text){
  if (lexLast && lexLast.readOnly){ toast('Запис заблоковано'); return false; }
  const el = lexLast;
  if (!el || !el.isConnected || el.closest('[hidden]')){ toast('Спершу поставте курсор у текстове поле форми'); return false; }
  let a = el.selectionStart, b = el.selectionEnd;
  if (a == null){ a = b = el.value.length; }
  const before = el.value.slice(0, a);
  if (/^[.,:;]/.test(text) || text === ')' || text === '-' || text === '/'){ a = before.replace(/\s+$/, '').length; }
  else if (before && !/[\s(\/\n-]$/.test(before) && text !== '\n') text = ' ' + text;
  /* лапки: непарна кількість перед курсором означає, що лапки відкриті — закривна стає впритул, і після відкривної пробіл не потрібен */
  const open = (before.match(/"/g) || []).length % 2 === 1;
  if (open && text.trim() === '"'){ a = before.replace(/\s+$/, '').length; text = '"'; }
  else if (open && /"$/.test(before)) text = text.replace(/^ /, '');
  el.setRangeText(text, a, b, 'end');
  el.dispatchEvent(new Event('input', {bubbles:true}));
  el.focus();
  if (LEX_GAP.test(text)) lexSelectGap(el, a);
  return true;
}
document.addEventListener('focusin', e=>{ const t = e.target; if (!t || !mpIsField(t) || !t.closest(LEX_AREA)) return; lexLast = t;
  const k = lexKeyOf(t); if (lexKey && k && k !== lexKey){ lexKey = k; lexSel = null; if (lexRedraw) lexRedraw(); } }, true);
/* попередній (-1) або наступний (1) пропуск у полі, де стояв курсор */
function lexGap(dir){
  const el = lexLast; if (!el || !el.isConnected){ toast('Спершу поставте курсор у текстове поле форми'); return false; }
  if (dir > 0){ if (lexSelectGap(el, el.selectionEnd || 0)) return true; }
  else {
    const at = [...el.value.matchAll(new RegExp(LEX_GAP.source, 'g'))];
    if (at.length){ const m = at.filter(x=>x.index < (el.selectionStart || 0)).pop() || at[at.length - 1]; el.focus(); el.setSelectionRange(m.index, m.index + m[0].length); return true; }
  }
  toast('Незаповнених пропусків «#» чи варіантів у полі немає'); return false;
}
document.addEventListener('keydown', e=>{
  const t = e.target;
  if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && t && mpIsField(t) && t.closest(LEX_AREA) && LEX_GAP.test(t.value)){
    // щойно обраний або наступний пропуск; якщо курсор уже за останнім — звичайний Tab
    const re = new RegExp(LEX_GAP.source, 'g'); re.lastIndex = t.selectionEnd;
    if (re.test(t.value)){ e.preventDefault(); lexSelectGap(t, t.selectionEnd); }
  }
  if (e.key === 'Tab' && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && t && mpIsField(t) && t.closest(LEX_AREA) && LEX_GAP.test(t.value.slice(0, t.selectionStart))){ e.preventDefault(); lexLast = t; lexGap(-1); }
  if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyL'){ e.preventDefault(); lexOpen(lexKeyOf(e.target) || lexKeyOf(lexLast)); }
}, true);
/* незаповнений пропуск: перше «Друк» (кнопка, Ctrl+P, меню) зупиняється з поясненням; копіювання лише попереджає */
let lexPrintArm = 0;
function lexPrintOk(){
  const gap = LEX_GAP.test(itext(document.getElementById('out'))) || [...document.querySelectorAll('#panels textarea')].some(e=>LEX_GAP.test(e.value));
  if (!gap || Date.now() < lexPrintArm) return true;
  lexPrintArm = Date.now() + 8000;
  toast('У тексті лишились незаповнені пропуски «#» або варіанти «[… /// …]». Заповніть їх або натисніть «Друк» ще раз.', 6000);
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
function lexClose(){ const p = document.getElementById('lexPanel'); if (p) p.remove(); document.body.classList.remove('lex-on'); lexRedraw = null; }
function lexOpen(key){
  if (document.getElementById('lexPanel')){ lexClose(); return; }
  lexKey = key || null; lexSel = null;
  const ae = document.activeElement; if (ae && mpIsField(ae) && ae.closest(LEX_AREA)) lexLast = ae;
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
    else target().push(node);
    inp.value = ''; if (!child) lexSel = node; changed();
  };
  const move = d => { const s = need(); if (!s) return; let j = s.i + d; while (s.list === lexTree && s.list[j] && s.list[j].f) j += d; if (j < 0 || j >= s.list.length) return; [s.list[s.i], s.list[j]] = [s.list[j], s.list[s.i]]; changed(); };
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
    tb('Вставити копію', ()=>{ if (!lexClip){ toast('Спершу скопіюйте гілку'); return; } if (lexTotal() + lexSize(lexClip) > LEX_MAX){ toast('Забагато фраз'); return; } const s = lexSel && lexPath(lexSel) ? need() : null; if (s) s.list.splice(s.i + 1, 0, lexCopy(lexClip)); else target().push(lexCopy(lexClip)); changed(); }),
    del,
    tb('Гілки за спеціальностями', ()=>{ const n = lexAddTemplates(); if (n){ toast('Додано спеціальностей: ' + n); draw(); } }),
    tb('Додати «Мої фрази»', ()=>{ const p = mpLoad(); if (!p.length){ toast('«Мої фрази» порожні'); return; } target().push({t:'Мої фрази', c: p.map(x=>({t:x.text, c:[]}))}); changed(); }),
    tb('Друк дерева', ()=>{ if (!view().length){ toast('Дерево порожнє'); return; }
      const ul = list => h('ul', {}, ...list.map(n=>h('li', {}, n.t, n.c.length ? ul(n.c) : null)));
      printNode(lexKey ? 'Фрази: ' + lexFieldTitle(lexKey) : 'Мій лексичний конструктор', ul(view()), true); }),
    tb('Експорт', ()=>downloadJSON({type:'po-lexicon', tree: lexTree}, 'moi-leksykon.json')),
    tb('Імпорт', ()=>file.click()), file);
  file.addEventListener('change', ()=>{ const f = file.files && file.files[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => { const n = lexImport(rd.result); if (n < 0) toast('Це не файл лексичного конструктора'); else { toast('Додано гілок і фраз: ' + n); draw(); } };
    rd.readAsText(f); file.value = ''; });
  const edit = h('button', {type:'button', class:'btn sm', 'data-lex':'edit', 'aria-pressed':'false', onclick:()=>{ lexEdit = !lexEdit; draw(); }}, 'Редагувати');
  const punct = h('div', {class:'lex-punct'}, ...[['.', '.'], [',', ','], [':', ':'], ['-', '-'], ['/', '/'], [';', ';'], ['"', '"'], ['(', '('], [')', ')'], ['і', 'і'], ['або', 'або'], ['¶', '\n']].map(([l, v])=>h('button', {type:'button', class:'btn sm', 'aria-label': v === '\n' ? 'Новий рядок' : 'Вставити ' + v, onmousedown:keep, onclick:()=>lexInsert(v)}, l)),
    h('button', {type:'button', class:'btn sm', 'data-lex':'prev', title:'Попередній пропуск (Shift+Tab)', onmousedown:keep, onclick:()=>lexGap(-1)}, '◀ #'),
    h('button', {type:'button', class:'btn sm', 'data-lex':'next', title:'Наступний пропуск (Tab)', onmousedown:keep, onclick:()=>lexGap(1)}, '# ▶'));
  const view = () => lexKey ? ((lexRootOf(lexKey) || {}).c || []) : lexTree.filter(n=>!n.f);
  const target = () => lexKey ? lexRoot(lexKey).c : lexTree;
  const where = h('div', {class:'lex-where'});
  function row(n){
    const kids = n.c.length > 0, open = lexOpenSet.has(n);
    const tw = h('button', {type:'button', class:'lex-tw', 'aria-label': open ? 'Згорнути' : 'Розгорнути', onmousedown:keep, onclick:()=>{ open ? lexOpenSet.delete(n) : lexOpenSet.add(n); draw(); }}, kids ? lexBox(open) : lexBox());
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
    const top = tree.scrollTop; tree.innerHTML = ''; where.innerHTML = '';
    const fieldKey = lexKey || lexKeyOf(lexLast);
    if (fieldKey) where.append(h('button', {type:'button', class:'btn sm', 'data-lex':'own', 'aria-pressed':!lexFull && lexKey ? 'true' : 'false', onmousedown:keep, onclick:()=>{ lexFull = false; lexKey = fieldKey; lexSel = null; draw(); }}, 'Дерево поля'));
    where.append(h('button', {type:'button', class:'btn sm', 'data-lex':'all', 'aria-pressed':!lexFull && !lexKey ? 'true' : 'false', onmousedown:keep, onclick:()=>{ lexFull = false; lexKey = null; lexSel = null; draw(); }}, 'Загальне'),
      h('button', {type:'button', class:'btn sm', 'data-lex':'full', 'aria-pressed':lexFull ? 'true' : 'false', title:'Увесь огляд деревом: етап → розділ → пункт → варіант', onmousedown:keep, onclick:()=>{ lexFull = true; lexEdit = false; lexSel = null; draw(); }}, 'Повне'));
    edit.hidden = punct.hidden = lexFull; if (lexFull){ tools.hidden = true; lexFullDraw(tree, draw, keep); tree.scrollTop = top; return; }
    if (lexKey){
      tree.append(h('div', {class:'lex-top'}, lexFieldTitle(lexKey)));
      if (!view().length){
        tree.append(h('p', {class:'chips-hint'}, 'Дерево цього поля порожнє. Додайте фрази з заготовок або натисніть «Редагувати» і складіть свої.'));
        if (lexFieldPhrases(lexKey).length) tree.append(h('button', {type:'button', class:'btn primary sm', 'data-lex':'fill', onclick:()=>{ lexFill(lexKey); changed(); }}, 'Готові фрази для цього поля'));
      } else {
        tree.append(...view().map(row));
        if (lexMissing(lexKey).length) tree.append(h('button', {type:'button', class:'btn sm', 'data-lex':'more', onclick:()=>{ lexFill(lexKey); changed(); }}, '+ Додати готові фрази'));
      }
      return;
    }
    if (!view().length) tree.append(h('p', {class:'chips-hint'}, 'Дерево порожнє. Додайте готові гілки за спеціальностями або натисніть «Редагувати» і складіть свої: «+ Гілка», далі «+ Підгілка» з фразами.'),
      h('button', {type:'button', class:'btn primary sm', 'data-lex':'spec', onclick:()=>{ if (lexAddTemplates()) draw(); }}, 'Гілки за спеціальностями'));
    else tree.append(...view().map(row));
  }
  const panel = h('aside', {id:'lexPanel', class:'lex', 'aria-label':'Лексичний конструктор'},
    h('div', {class:'lex-h'}, h('b', {}, 'Фрази'), edit, h('button', {type:'button', class:'btn sm', 'data-lex':'close', onclick:lexClose}, 'Закрити ✕')),
    where, tree, punct, tools);
  panel.append(lexResizer(panel));
  { let w = 0; try{ w = +localStorage.getItem('po.lexwidth'); }catch(e){} if (w) lexSetWidth(w); }
  panel.addEventListener('keydown', e=>{ if (e.key === 'Escape'){ lexClose(); if (lexLast) lexLast.focus(); } });
  document.body.append(panel);
  document.body.classList.add('lex-on');
  lexRedraw = draw;
  draw();
}
function lexImport(text){
  let o; try{ o = JSON.parse(text); }catch(e){ return -1; }
  if (!o || o.type !== 'po-lexicon' || !Array.isArray(o.tree)) return -1;
  const count = {n: lexTotal()}, start = count.n, add = lexClean(o.tree, 1, count);
  add.forEach(n=>{ const same = n.f ? lexRootOf(n.f) : null; if (same) same.c.push(...n.c); else lexTree.push(n); });
  lexSave(); return count.n - start;
}
/* кнопка «Фрази» під кожним великим текстовим полем */
SECTIONS.forEach(s=>s.fields.forEach(f=>{
  if (f.type !== 'text' || !f.wrapEl || !f.el) return;
  const key = s.id + '.' + f.id; f.el.dataset.lexKey = key;
  f.wrapEl.append(h('button', {type:'button', class:'btn sm lex-btn', title:'Фрази цього поля (Alt+Shift+L)', onclick:()=>{ lexLast = f.el; f.el.focus();
    if (!document.getElementById('lexPanel')) lexOpen(key); else { lexKey = key; lexSel = null; if (lexRedraw) lexRedraw(); } }}, '≡ Фрази'));
}));

/* 0.9.3.220: вхід на видноті — кнопка «Фрази» у шапці (біля «Текст» і «Друк») і пункт у пошуку Ctrl+K.
   Відкриває дерево поля, де стояв курсор; інакше — першого видимого текстового поля розділу; інакше загальне. */
const lexSeen = el => !!(el && el.isConnected && el.getClientRects().length && !el.closest('[hidden]'));
function lexOpenTop(){
  if (document.getElementById('lexPanel')){ lexClose(); return; }
  const el = lexSeen(lexLast) && lexKeyOf(lexLast) ? lexLast : [...document.querySelectorAll('#panels textarea[data-lex-key]')].find(lexSeen);
  if (el){ lexLast = el; try{ el.focus({preventScroll:true}); }catch(e){} }
  lexOpen(el ? lexKeyOf(el) : null);
}
{ const b = h('button', {type:'button', class:'btn lex-top-btn', id:'lexTopBtn', title:'Дерево ваших фраз: натисніть фразу — вона вставиться в поле (Alt+Shift+L)', onmousedown:e=>e.preventDefault(), onclick:()=>lexOpenTop()}, '≡ Фрази');
  const tb = document.getElementById('txtBtn'); if (tb && tb.parentElement) tb.before(b); }
{ const x0 = searchItems; searchItems = function(){ const L = x0.apply(this, arguments);
  L.push({k:'Дія', t:'Фрази: лексичний конструктор', s:'фрази дерево вставити текст шаблонні вирази', go:()=>lexOpenTop()}); return L; }; }
/* на телефоні шапка вузька — той самий вхід у меню дій */
{ const x0 = openActs; openActs = function(){ const r = x0.apply(this, arguments);
  try{ const sh = document.querySelector('.actsheet'), list = sh && sh.querySelectorAll('.as-list')[0];
    if (list && !list.querySelector('.as-lex')) list.prepend(h('button', {type:'button', class:'btn as-lex', onclick:()=>{ sh.remove(); document.body.style.overflow = ''; lexOpenTop(); }}, '≡ Фрази'));
  }catch(e){}
  return r; }; }
