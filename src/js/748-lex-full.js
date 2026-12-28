/* ===== 0.9.3.222 · дерево з «+ / −» і повне дерево огляду =====
   Повне дерево будується з самої форми: етап → розділ → пункт → (група скарг) → варіант. Клік по варіанту натискає
   ту саму кнопку, що й у формі, тож речення складає програма, а позначки в дереві й формі завжди однакові.
   Власні фрази лікаря лишаються в «Дерево поля» і «Загальне». */
let lexFull = false, lfSeen = false;
const lfOpen = new Set();
const lexBox = open => h('span', {class:'lex-box' + (open === undefined ? ' leaf' : ''), 'aria-hidden':'true'}, open === undefined ? '' : open ? '−' : '+');
function lfField(sec, f){
  const lab = String(f.label || sec.title).replace(/\s*\(.*?\)\s*$/, ''), opt = i => O(f.opts[i]);
  if (f.type === 'sel') return {id:sec.id + '.' + f.id, t:lab, c:f.opts.map((o, i)=>({t:g(String(opt(i).l || opt(i).t || '')), on:f.el.value === String(i), fixed:!!f.headOnly, act:()=>{
    f.el.value = f.el.value === String(i) && !f.headOnly ? '' : String(i);
    f.el.dispatchEvent(new Event('input', {bubbles:true})); f.el.dispatchEvent(new Event('change', {bubbles:true})); }}))};
  const leaf = i => ({t:g(String(opt(i).t || '')), on:f.chips[i].getAttribute('aria-pressed') === 'true', act:()=>f.chips[i].click()});
  const groups = new Map();
  f.chips.forEach((c, i)=>{ const box = c.closest('.cg'), head = box && box.querySelector('.cgl, b, h4'), name = (head && head.textContent.trim()) || '';
    if (!groups.has(name)) groups.set(name, []); groups.get(name).push(leaf(i)); });
  const kids = groups.size > 1 ? [...groups].map(([name, c])=>({id:sec.id + '.' + f.id + '.' + name, t:name || 'Інші', c})) : [...groups.values()][0] || [];
  return {id:sec.id + '.' + f.id, t:lab, c:kids};
}
function lexFullTree(){
  return phtGroups().map(stage=>({id:'=' + stage.l, t:stage.l, c:stage.idx.map(i=>TABS[i]).filter(sec=>SECTIONS.includes(sec)).map(sec=>({id:sec.id, t:sec.title,
    c:sec.fields.filter(f=>!f.noOut && f.opts && (f.type === 'sel' ? f.el : f.type === 'multi' && f.chips) && f.wrapEl && !f.wrapEl.hidden).map(f=>lfField(sec, f)).filter(n=>n.c.length)})).filter(n=>n.c.length)})).filter(n=>n.c.length);
}
const lfCount = n => n.c ? n.c.reduce((a, x)=>a + lfCount(x), 0) : n.on && !n.fixed ? 1 : 0;
function lexFullDraw(tree, redraw, keep){
  const full = lexFullTree(), cur = TABS[active];
  if (!lfSeen){ lfSeen = true; full.forEach(s=>s.c.forEach(n=>{ if (cur && n.id === cur.id){ lfOpen.add(s.id); lfOpen.add(n.id); } })); }
  const all = (list, on) => list.forEach(n=>{ if (n.c){ on ? lfOpen.add(n.id) : lfOpen.delete(n.id); all(n.c, on); } });
  tree.append(h('div', {class:'lex-all'},
    h('button', {type:'button', class:'btn sm', 'data-lex':'expand', onmousedown:keep, onclick:()=>{ all(full, true); redraw(); }}, '+ Розгорнути все'),
    h('button', {type:'button', class:'btn sm', 'data-lex':'collapse', onmousedown:keep, onclick:()=>{ all(full, false); redraw(); }}, '− Згорнути все')));
  tree.append(...full.map(n=>lfRow(n, redraw, keep)));
}
/* один вузол дерева; force — пошук: усе знайдене розкрите; extra(n) — додатковий вміст гілки */
function lfRow(n, redraw, keep, force, extra){

    if (!n.c) return h('div', {class:'lex-n', role:'treeitem', 'aria-selected':n.on ? 'true' : 'false'}, h('div', {class:'lex-r'},
      h('span', {class:'lex-tw'}, lexBox()), h('button', {type:'button', class:'lex-t lf-v' + (n.on ? ' on' : '') + (n.cls ? ' ' + n.cls : ''), 'aria-pressed':n.on ? 'true' : 'false', onmousedown:keep, onclick:()=>{ if (lkStop()) return; n.act(); redraw(); }}, h('span', {class:'lf-mark', 'aria-hidden':'true'}, n.on ? '☑ ' : '☐ '), n.t, n.tag ? h('span', {class:'lf-tag'}, n.tag) : ''), n.tools ? n.tools() : null));
    const open = force || lfOpen.has(n.id), count = lfCount(n), flip = ()=>{ open ? lfOpen.delete(n.id) : lfOpen.add(n.id); redraw(); };
    return h('div', {class:'lex-n', role:'treeitem', 'aria-expanded':open ? 'true' : 'false'}, h('div', {class:'lex-r'},
      h('button', {type:'button', class:'lex-tw', 'aria-label':(open ? 'Згорнути ' : 'Розгорнути ') + n.t, onmousedown:keep, onclick:flip}, lexBox(open)),
      h('button', {type:'button', class:'lex-t br', onmousedown:keep, onclick:flip}, n.t, count ? h('span', {class:'lf-n'}, h('span', {class:'lf-dot'}, ' · '), String(count)) : '')),
      open ? h('div', {class:'lex-c', role:'group'}, ...n.c.map(x=>lfRow(x, redraw, keep, force, extra)), extra ? extra(n) : null) : null);
}
/* позначки в дереві — за формою: змінили у формі — дерево оновлюється */
{ let t = 0; const sync = e => { if (!lexFull || !lexRedraw || !(e.target && e.target.closest && e.target.closest('#panels, #tabs, #gtabs'))) return; clearTimeout(t); t = setTimeout(()=>{ if (lexRedraw) lexRedraw(); }, 60); };
  document.addEventListener('click', sync); document.addEventListener('change', sync); }
