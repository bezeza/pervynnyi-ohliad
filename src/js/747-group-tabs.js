/* ===== 0.9.3.221 · чотири вкладки: Пацієнт · Анамнез · Огляд · Висновок =====
   Замість переходів по одному розділу: вкладка показує всі свої розділи на одній сторінці, а зміст ліворуч —
   лише їх. Вмикається натисканням на вкладку; повернути — «Вигляд» → «Розділи» → «По одному». */
try{ OPG.grp = localStorage.getItem('po.grptabs') === '1'; if (OPG.grp) OPG.on = true; }catch(e){ OPG.grp = false; }
try{ if (typeof FS_SET_KEYS !== 'undefined' && !FS_SET_KEYS.includes('po.grptabs')) FS_SET_KEYS.push('po.grptabs'); }catch(e){}
const GT_BAR = h('div', {class:'gtabs', id:'gtabs', role:'group', 'aria-label':'Вкладки: етапи огляду'});
$('#panels').before(GT_BAR);
function gtRender(){
  const G = phtGroups(), cur = phtGroupOf(active);
  GT_BAR.hidden = G.length < 2;
  GT_BAR.replaceChildren(...G.map(g=>h('button', {type:'button', class:'gt-b', 'aria-pressed':OPG.grp && g.l === cur ? 'true' : 'false',
    title:'Усі розділи «' + g.l + '» на одній сторінці', onclick:()=>gtOpen(g.l)}, g.l)));
  document.body.classList.toggle('grpview', !!OPG.grp && !!cur);
  document.querySelectorAll('#tabs .tgrp').forEach(box=>{ const l = box.querySelector('.tgl'), name = l ? l.textContent : '';
    box.classList.toggle('gt-off', !!OPG.grp && !!cur && G.some(g=>g.l === name) && name !== cur); });
}
function gtOpen(label){
  const g = phtGroups().find(x=>x.l === label); if (!g) return;
  OPG.grp = true; try{ localStorage.setItem('po.grptabs', '1'); }catch(e){}
  show(g.idx[0]); OPG.on = true; try{ localStorage.setItem('po.onepage', '1'); }catch(e){}
  show(g.idx[0]); try{ renderViewCtl(); }catch(e){}
  window.scrollTo({top:0});
}
/* вибір у «Вигляді» вимикає вкладки */
{ const x0 = oneSecSet; oneSecSet = function(on){ OPG.grp = false; try{ localStorage.removeItem('po.grptabs'); }catch(e){} const r = x0.apply(this, arguments); try{ gtRender(); }catch(e){} return r; }; }
{ const x0 = renderTabNav; renderTabNav = function(){ const r = x0.apply(this, arguments); try{ gtRender(); }catch(e){ poErr(e, 'вкладки'); } return r; }; }
{ const x0 = show; show = function(){ const r = x0.apply(this, arguments); try{ gtRender(); }catch(e){ poErr(e, 'вкладки'); } return r; }; }
try{ gtRender(); if (OPG.grp) opApply(); }catch(e){ poErr(e, 'вкладки: запуск'); }

/* ===== пошук: кнопки-варіанти полів і дії, яких у Ctrl+K не було ===== */
{ const x0 = searchItems; searchItems = function(){
  const L = x0.apply(this, arguments);
  const act = (t, s, go) => L.push({k:'Дія', t, s, go});
  act('Резервна копія: зберегти у файл', 'копія бекап зберегти дані', ()=>exportAll());
  act('Журнал обстежень', 'ЕКГ аналізи рентген УЗД ЕхоКГ лабораторія', ()=>labsOpen());
  act('Лист обстежень із галочками', 'направлення ЕКГ аналізи друк для пацієнта', ()=>rfOpen());
  if (!tabOrder().some(i=>TABS[i].id === 'eln')) act('Лікарняний (листок непрацездатності)', 'є в режимі «Амбулаторія»', ()=>toast('Листок непрацездатності є в режимі «Амбулаторія» — перемкніть «Профіль» угорі.'));
  SECTIONS.forEach(sc=>{ const i = TABS.indexOf(sc); if (i < 0 || !sc.tab || sc.tab.hidden) return;
    sc.fields.forEach(f=>{ if (!f.opts || (f.type !== 'sel' && f.type !== 'multi')) return;
      f.opts.forEach((o, k)=>{ const t = String(O(o).t || ''); if (t.length < 3 || t.includes('{')) return;
        L.push({k:sc.short || sc.title, t, s:f.label || '', go:()=>{ show(i); setTimeout(()=>{ const el = (f.chips && f.chips[k]) || f.el || f.wrapEl; if (!el) return;
          for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
          if (f.wrapEl && !el.getClientRects().length && f.wrapEl.querySelector('.cg')){ f.wrapEl.classList.add('si-open'); try{ siTglText(); }catch(e){} }
          el.scrollIntoView({block:'center'}); try{ el.focus({preventScroll:true}); }catch(e){} }, 60); }}); }); }); });
  return L; }; }
