/* ===== 0.9.3.225 · «Часті» вгорі дерева =====
   Лічимо лише назви пунктів, які лікар відмічає в дереві (без пацієнтів і дат); від двох разів — у «Часті». */
const TF_KEY = 'po.freq';
function tfLoad(){ try{ const o = JSON.parse(localStorage.getItem(TF_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }catch(e){ return {}; } }
function tfCount(id){ const o = tfLoad(); o[id] = (+o[id] || 0) + 1;
  const top = Object.entries(o).sort((a,b)=>b[1] - a[1]).slice(0, 300);
  try{ localStorage.setItem(TF_KEY, JSON.stringify(Object.fromEntries(top))); }catch(e){} }
TV_HOOKS.tree.push(full=>{
  const freq = tfLoad(), found = [];
  const walk = (n, sec, field) => {
    if (n.c) return Object.assign({}, n, {c:n.c.map(x=>walk(x, sec, field || n.id))});
    const id = field + '|' + n.t, leaf = Object.assign({}, n, {act:()=>{ const was = n.on; n.act(); if (!was) tfCount(id); }});
    if (freq[id] >= 2) found.push({n:freq[id], leaf:Object.assign({}, leaf, {t:sec + ': ' + n.t, tools:null})});
    return leaf;
  };
  const out = full.map(stage=>Object.assign({}, stage, {c:stage.c.map(sec=>Object.assign({}, sec, {c:sec.c.map(f=>f.typed ? f : walk(f, sec.t, ''))}))}));
  if (found.length) out.unshift({id:'~freq', t:'Часті', c:found.sort((a,b)=>b.n - a.n).slice(0, 12).map(x=>x.leaf)});
  return out;
});
