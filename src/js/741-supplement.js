/* ===== 0.9.3.214 · «Доповнити шаблоном»: заповнює лише порожні поля =====
   Увімкнено — шаблон хвороби нічого не замінює: заповнене (вами чи попереднім шаблоном) лишається, тож огляд можна
   скласти з кількох шаблонів. Діагноз, ускладнення й код МКХ тримаються разом. Не запам'ятовується: типово вимкнено. */
let TPL_ADD = false;
function supSave(){
  const out = [], dxKeep = ['osn','mkh','uskl'].some(k=>{ const f = F('dx.' + k); return f && f.el.value.trim(); });
  SECTIONS.forEach(s=>s.fields.forEach(f=>{
    if (f.type === 'sel'){ if (f.el.value !== '' && !f.autoSet && !(f.def !== undefined && String(f.el.value) === String(f.def))){ const v = f.el.value; out.push(()=>{ f.el.value = v; mark(f.el, f); }); } }
    else if (f.type === 'multi'){
      if (!f.chips.some(c=>c.getAttribute('aria-pressed') === 'true')) return;
      const all = [...f.chips, ...Object.values(f.detMap || {})];
      const st = all.map(c=>[c, c.getAttribute('aria-pressed'), Object.assign({}, c.dataset)]);
      out.push(()=>{ st.forEach(([c, p, d])=>{ c.setAttribute('aria-pressed', p); ['ord','auto','off','tpl'].forEach(k=>{ if (d[k] === undefined) delete c.dataset[k]; else c.dataset[k] = d[k]; }); }); refreshChips(f); refreshDet(f); });
    }
    else if (f.type === 'text' || f.type === 'line'){
      const dx = s.id === 'dx' && ['osn','mkh','uskl'].includes(f.id);
      if (f.el && (dx ? dxKeep : f.el.value.trim())){ const v = f.el.value; out.push(()=>{ f.el.value = v; }); }
    }
  }));
  return () => out.forEach(put=>put());
}
{ const x0 = applyPreset;
  applyPreset = function(p0){
    if (!TPL_ADD || RESTORING || DOC !== 'ohl') return x0.apply(this, arguments);
    const put = supSave(), rx0 = JSON.parse(JSON.stringify(RX)), rxa0 = RX_AUTO, rxv0 = RX_VAR, key0 = curKey;
    const ag = AGATE, busy = ST_BUSY; AGATE = false; ST_BUSY = true;   // без вікна «Що взяти»: тут нічого не замінюється
    let r;
    try{ r = x0.apply(this, arguments); } finally { AGATE = ag; ST_BUSY = busy; }
    put(); guardNeuro(p0); put();
    if (rx0.length){ RX.length = 0; rx0.forEach(x=>RX.push(x)); RX_AUTO = rxa0; RX_VAR = rxv0; try{ rxVarRedraw(); renderRx(); }catch(e){} }
    if (key0){ curKey = key0; if (HV.cards) HV.cards.forEach((c, k)=>c.setAttribute('aria-pressed', PRESETS[k].key === key0 ? 'true' : 'false')); }
    try{ drawAuto(); }catch(e){} update();
    toast('Доповнено з «' + p0.name + '»: заповнено лише порожні поля.', 3500);
    return r;
  };
}
{ const box = h('input', {type:'checkbox', id:'tplAdd'});
  box.addEventListener('change', ()=>{ TPL_ADD = box.checked; });
  const row = h('label', {class:'tpl-add', for:'tplAdd'}, box, ' Доповнити: заповнити лише порожні поля (можна скласти огляд із кількох шаблонів)');
  const at = HV.panel && HV.panel.querySelector('.hvsearch');
  if (at) at.after(row); else if (HV.panel) HV.panel.prepend(row);
}
