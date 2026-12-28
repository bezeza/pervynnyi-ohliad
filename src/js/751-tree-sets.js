/* ===== 0.9.3.226 · свої шаблони прямо з дерева =====
   Самі шаблони — наявні «Мої шаблони»: тут лише швидке застосування (з тим самим вікном «Що взяти з шаблону»). */
TV_HOOKS.tree.push(full=>{
  const mine = PRESETS.map((p, k)=>({p, k})).filter(x=>x.p.custom);
  if (mine.length) full.unshift({id:'~sets', t:'Мої шаблони', c:mine.map(({p, k})=>({t:p.name, on:curKey === p.key, act:()=>presetGate(p, HV.cards[k])}))});
  return full;
});
$('#treeView .tv-bar').append(h('button', {type:'button', class:'btn sm', 'data-tv':'tpl', onclick:()=>show(TABS.indexOf(TPL))}, 'Зберегти як мій шаблон…'));
